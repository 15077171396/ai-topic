package com.wxl.backend.service;

import cn.dev33.satoken.stp.StpUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.wxl.backend.annotation.AuditLog;
import com.wxl.backend.converter.TopicConverter;
import com.wxl.backend.enums.GlobalErrorCode;
import com.wxl.backend.enums.TopicSourceEnum;
import com.wxl.backend.enums.TopicStatusEnum;
import com.wxl.backend.exception.BusinessException;
import com.wxl.backend.exception.ThrowUtils;
import com.wxl.backend.mapper.RoleMapper;
import com.wxl.backend.mapper.TopicApplyMapper;
import com.wxl.backend.mapper.TopicMapper;
import com.wxl.backend.mapper.UserMapper;
import com.wxl.backend.model.dto.TopicDeclareRequest;
import com.wxl.backend.model.dto.TopicReviewRequest;
import com.wxl.backend.model.dto.TopicUpdateRequest;
import com.wxl.backend.model.entity.Topic;
import com.wxl.backend.model.entity.TopicApply;
import com.wxl.backend.model.entity.User;
import com.wxl.backend.model.vo.TopicPageQuery;
import com.wxl.backend.model.vo.TopicPageVO;
import com.wxl.backend.model.vo.TopicVO;
import com.wxl.backend.statemachine.TopicStateProcessor;
import jakarta.annotation.Resource;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/**
 * 课题服务
 * 提供课题申报、编辑、删除、提交审核、审核、查询等功能
 * 严格遵循状态机驱动与乐观锁机制
 */
@Slf4j
@Service
public class TopicService {

    /** 默认相似度阈值（%） */
    private static final BigDecimal DEFAULT_SIMILARITY_THRESHOLD = BigDecimal.valueOf(30);

    /** 角色编码常量 */
    private static final String ROLE_STUDENT = "STUDENT";
    private static final String ROLE_ADVISOR = "ADVISOR";
    private static final String ROLE_DEPT_HEAD = "DEPT_HEAD";
    private static final String ROLE_SECRETARY = "SECRETARY";
    private static final String ROLE_ADMIN = "ADMIN";

    @Resource
    private TopicMapper topicMapper;

    @Resource
    private TopicApplyMapper topicApplyMapper;

    @Resource
    private UserMapper userMapper;

    @Resource
    private RoleMapper roleMapper;

    @Resource
    private TopicConverter topicConverter;

    @Resource
    private TopicStateProcessor topicStateProcessor;

    @Resource
    private SimilarityService similarityService;

    @Resource
    private AiService aiService;

    @Resource
    private MessageService messageService;

    /**
     * 课题申报
     * <p>
     * 流程：获取当前教师 → 转换实体并填充初始字段 → 相似度检测 → 入库
     *
     * @param request 申报请求
     * @return 课题ID
     */
    @AuditLog(module = "课题管理", action = "申报课题")
    @Transactional(rollbackFor = Exception.class)
    public Long declareTopic(TopicDeclareRequest request) {
        // 1. 获取当前登录用户（教师）信息
        long teacherId = StpUtil.getLoginIdAsLong();
        User teacher = userMapper.selectById(teacherId);
        ThrowUtils.throwIf(teacher == null, GlobalErrorCode.NOT_FOUND_ERROR, "用户不存在");

        // 1.1 校验当前用户具有 ADVISOR 或 ADMIN 角色
        List<String> roleCodes = roleMapper.selectRoleCodesByUserId(teacherId);
        boolean isAdvisor = roleCodes.contains(ROLE_ADVISOR);
        boolean isAdmin = roleCodes.contains(ROLE_ADMIN);
        ThrowUtils.throwIf(!isAdvisor && !isAdmin,
                GlobalErrorCode.FORBIDDEN_ERROR, "仅指导教师可申报课题");

        // 2. 转换为实体并填充初始字段
        Topic topic = topicConverter.toEntity(request);
        topic.setTeacherId(teacherId);
        // 若未指定院系/专业，使用当前用户的院系/专业
        if (topic.getDeptId() == null) {
            topic.setDeptId(teacher.getDeptId());
        }
        if (topic.getMajorId() == null) {
            topic.setMajorId(teacher.getMajorId());
        }
        topic.setQuotaUsed(0);
        topic.setQuotaLocked(0);
        topic.setStatus(TopicStatusEnum.DRAFT.getCode());
        topic.setSource(TopicSourceEnum.TEACHER.getCode());

        // 3. 相似度检测：超过阈值则标记预警
        BigDecimal threshold = request.getSimilarityThreshold() != null
                ? request.getSimilarityThreshold()
                : DEFAULT_SIMILARITY_THRESHOLD;
        boolean exceeded = similarityService.isSimilarityExceeded(
                topic.getTitle(), topic.getDescription(), threshold);
        topic.setSimilarityWarning(exceeded ? 1 : 0);

        // 4. 插入数据库
        topicMapper.insert(topic);
        log.info("[课题申报] 教师={}, 课题ID={}, 标题={}", teacherId, topic.getId(), topic.getTitle());
        return topic.getId();
    }

    /**
     * 编辑课题
     * <p>
     * 仅课题发布者可编辑，且仅 DRAFT / REJECTED 状态可编辑，使用乐观锁防止并发覆盖
     *
     * @param request 编辑请求
     */
    @AuditLog(module = "课题管理", action = "编辑课题")
    @Transactional(rollbackFor = Exception.class)
    public void updateTopic(TopicUpdateRequest request) {
        // 1. 查询课题
        Topic topic = topicMapper.selectById(request.getId());
        ThrowUtils.throwIf(topic == null, GlobalErrorCode.NOT_FOUND_ERROR, "课题不存在");

        // 2. 校验当前用户为课题教师
        long currentUserId = StpUtil.getLoginIdAsLong();
        ThrowUtils.throwIf(!topic.getTeacherId().equals(currentUserId),
                GlobalErrorCode.NO_AUTH_ERROR, "仅课题发布者可编辑");

        // 3. 校验状态可编辑（仅 DRAFT / REJECTED 可编辑）
        topicStateProcessor.validateEditable(topic.getStatus());

        // 4. 更新字段（version 由 Converter 从 request 映射，用于乐观锁条件）
        topicConverter.updateEntity(request, topic);

        // 5. 乐观锁更新：updateById 会校验 version 并自增
        int rows = topicMapper.updateById(topic);
        ThrowUtils.throwIf(rows == 0,
                new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "数据已变更，请刷新后重试"));
    }

    /**
     * 删除课题
     * <p>
     * 仅课题发布者可删除，且仅 DRAFT 状态、无选题申请记录时可删除
     *
     * @param id 课题ID
     */
    @AuditLog(module = "课题管理", action = "删除课题")
    @Transactional(rollbackFor = Exception.class)
    public void deleteTopic(Long id) {
        // 1. 查询课题
        Topic topic = topicMapper.selectById(id);
        ThrowUtils.throwIf(topic == null, GlobalErrorCode.NOT_FOUND_ERROR, "课题不存在");

        // 2. 校验当前用户为课题教师
        long currentUserId = StpUtil.getLoginIdAsLong();
        ThrowUtils.throwIf(!topic.getTeacherId().equals(currentUserId),
                GlobalErrorCode.NO_AUTH_ERROR, "仅课题发布者可删除");

        // 3. 校验状态可删除（仅 DRAFT 可删除）
        topicStateProcessor.validateDeletable(topic.getStatus());

        // 4. 校验无选题申请记录
        Long applyCount = topicApplyMapper.selectCount(new LambdaQueryWrapper<TopicApply>()
                .eq(TopicApply::getTopicId, id));
        ThrowUtils.throwIf(applyCount > 0, GlobalErrorCode.BUSINESS_ERROR, "课题已有选题申请，不可删除");

        // 5. 删除
        topicMapper.deleteById(id);
        log.info("[课题删除] 教师={}, 课题ID={}", currentUserId, id);
    }

    /**
     * 提交审核
     * <p>
     * 仅课题发布者可提交，状态流转 DRAFT/REJECTED → PENDING_REVIEW，使用乐观锁更新
     *
     * @param id      课题ID
     * @param version 版本号（乐观锁）
     */
    @AuditLog(module = "课题管理", action = "提交审核")
    @Transactional(rollbackFor = Exception.class)
    public void submitForReview(Long id, Integer version) {
        // 1. 查询课题
        Topic topic = topicMapper.selectById(id);
        ThrowUtils.throwIf(topic == null, GlobalErrorCode.NOT_FOUND_ERROR, "课题不存在");

        // 2. 校验当前用户为课题教师
        long currentUserId = StpUtil.getLoginIdAsLong();
        ThrowUtils.throwIf(!topic.getTeacherId().equals(currentUserId),
                GlobalErrorCode.NO_AUTH_ERROR, "仅课题发布者可提交审核");

        // 3. 校验状态流转合法性（DRAFT/REJECTED → PENDING_REVIEW）
        topicStateProcessor.validateTransition(topic.getStatus(), TopicStatusEnum.PENDING_REVIEW.getCode());

        // 4. 乐观锁更新状态
        Topic update = new Topic();
        update.setId(id);
        update.setStatus(TopicStatusEnum.PENDING_REVIEW.getCode());
        update.setVersion(version);
        int rows = topicMapper.updateById(update);
        ThrowUtils.throwIf(rows == 0,
                new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "数据已变更，请刷新后重试"));

        // 5. 通知专业负责人（简化：广播，接收者ID=0 由 MessageService 内部处理）
        User teacher = userMapper.selectById(currentUserId);
        String teacherName = teacher != null ? teacher.getRealName() : "";
        messageService.notifyDeptHeadTopicSubmit(0L, teacherName, topic.getTitle());
        log.info("[课题提交审核] 教师={}, 课题ID={}", currentUserId, id);
    }

    /**
     * 审核课题
     * <p>
     * 仅 DEPT_HEAD 或 ADMIN 可审核；DEPT_HEAD 仅能审核本专业课题；通过时调用 AI 评估质量分
     *
     * @param request 审核请求
     */
    @AuditLog(module = "课题管理", action = "审核课题")
    @Transactional(rollbackFor = Exception.class)
    public void reviewTopic(TopicReviewRequest request) {
        // 1. 查询课题
        Topic topic = topicMapper.selectById(request.getId());
        ThrowUtils.throwIf(topic == null, GlobalErrorCode.NOT_FOUND_ERROR, "课题不存在");

        // 2. 校验当前用户具有 DEPT_HEAD 或 ADMIN 角色
        long currentUserId = StpUtil.getLoginIdAsLong();
        List<String> roleCodes = roleMapper.selectRoleCodesByUserId(currentUserId);
        boolean isDeptHead = roleCodes.contains(ROLE_DEPT_HEAD);
        boolean isAdmin = roleCodes.contains(ROLE_ADMIN);
        ThrowUtils.throwIf(!isDeptHead && !isAdmin,
                GlobalErrorCode.FORBIDDEN_ERROR, "无权限审核课题");

        // 3. 数据范围校验（DEPT_HEAD 仅能审核本专业课题，ADMIN 不受限）
        if (isDeptHead && !isAdmin) {
            User reviewer = userMapper.selectById(currentUserId);
            // 课题面向全校（majorId 为空）时不限制；否则要求专业一致
            if (topic.getMajorId() != null && reviewer != null && reviewer.getMajorId() != null) {
                ThrowUtils.throwIf(!topic.getMajorId().equals(reviewer.getMajorId()),
                        GlobalErrorCode.FORBIDDEN_ERROR, "仅可审核本专业课题");
            }
        }

        // 4. 校验状态流转合法性（PENDING_REVIEW → APPROVED / REJECTED）
        boolean approved = Boolean.TRUE.equals(request.getApproved());
        String targetStatus = approved
                ? TopicStatusEnum.APPROVED.getCode()
                : TopicStatusEnum.REJECTED.getCode();
        topicStateProcessor.validateTransition(topic.getStatus(), targetStatus);

        // 5. 乐观锁更新课题状态
        Topic update = new Topic();
        update.setId(topic.getId());
        update.setStatus(targetStatus);
        update.setVersion(request.getVersion());
        if (approved) {
            // 审核通过：调用 AI 评估课题质量分
            BigDecimal qualityScore = aiService.assessTopicQuality(topic);
            update.setAiQualityScore(qualityScore);
        }
        int rows = topicMapper.updateById(update);
        ThrowUtils.throwIf(rows == 0,
                new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "数据已变更，请刷新后重试"));

        // 6. 通知教师审核结果（驳回原因通过消息通知传达）
        messageService.notifyTeacherTopicReview(topic.getTeacherId(), topic.getTitle(),
                approved, request.getRejectReason());
        log.info("[课题审核] 审核人={}, 课题ID={}, 通过={}", currentUserId, topic.getId(), approved);
    }

    /**
     * 分页查询课题（根据当前用户角色自动过滤数据范围）
     * <p>
     * 数据范围规则：
     * <ul>
     *   <li>STUDENT：仅能查看课题库（已入库课题）</li>
     *   <li>ADVISOR：默认查看自己的课题</li>
     *   <li>DEPT_HEAD / SECRETARY：查看本院系课题</li>
     *   <li>ADMIN：不加限制</li>
     * </ul>
     *
     * @param query 查询参数
     * @return 分页结果
     */
    public IPage<TopicPageVO> getTopicPage(TopicPageQuery query) {
        long currentUserId = StpUtil.getLoginIdAsLong();
        List<String> roleCodes = roleMapper.selectRoleCodesByUserId(currentUserId);

        boolean isStudent = roleCodes.contains(ROLE_STUDENT);
        boolean isAdvisor = roleCodes.contains(ROLE_ADVISOR);
        boolean isDeptHead = roleCodes.contains(ROLE_DEPT_HEAD);
        boolean isSecretary = roleCodes.contains(ROLE_SECRETARY);
        boolean isAdmin = roleCodes.contains(ROLE_ADMIN);

        if (isStudent) {
            // 学生仅能查看课题库（已入库课题）
            query.setStatus(TopicStatusEnum.APPROVED.getCode());
        } else if (isAdvisor) {
            // 教师默认查看自己的课题
            if (query.getTeacherId() == null) {
                query.setTeacherId(currentUserId);
            }
        } else if (isDeptHead || isSecretary) {
            // 专业负责人 / 教学秘书查看本院系课题
            User user = userMapper.selectById(currentUserId);
            if (user != null && user.getDeptId() != null) {
                query.setDeptId(user.getDeptId());
            }
        }
        // ADMIN 不加限制

        Page<TopicPageVO> page = new Page<>(query.getCurrent(), query.getSize());
        return topicMapper.selectTopicPage(page, query);
    }

    /**
     * 查询课题详情
     *
     * @param id 课题ID
     * @return 课题详情
     */
    public TopicVO getTopicDetail(Long id) {
        TopicVO vo = topicMapper.selectTopicDetail(id);
        ThrowUtils.throwIf(vo == null, GlobalErrorCode.NOT_FOUND_ERROR, "课题不存在");
        return vo;
    }

    /**
     * 课题库查询（仅返回已入库课题）
     *
     * @param query 查询参数
     * @return 分页结果
     */
    public IPage<TopicPageVO> getTopicLibrary(TopicPageQuery query) {
        query.setStatus(TopicStatusEnum.APPROVED.getCode());
        Page<TopicPageVO> page = new Page<>(query.getCurrent(), query.getSize());
        return topicMapper.selectTopicPage(page, query);
    }
}
