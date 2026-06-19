package com.wxl.backend.service;

import cn.dev33.satoken.stp.StpUtil;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.wxl.backend.annotation.AuditLog;
import com.wxl.backend.constants.RedisConstant;
import com.wxl.backend.enums.GlobalErrorCode;
import com.wxl.backend.enums.TeacherStudentStatusEnum;
import com.wxl.backend.enums.TopicApplyStatusEnum;
import com.wxl.backend.enums.TopicStatusEnum;
import com.wxl.backend.exception.BusinessException;
import com.wxl.backend.exception.ThrowUtils;
import com.wxl.backend.mapper.RoleMapper;
import com.wxl.backend.mapper.TeacherStudentMapper;
import com.wxl.backend.mapper.TopicApplyMapper;
import com.wxl.backend.mapper.TopicMapper;
import com.wxl.backend.mapper.UserMapper;
import com.wxl.backend.model.dto.TopicApplyBatchReviewRequest;
import com.wxl.backend.model.dto.TopicApplyRequest;
import com.wxl.backend.model.dto.TopicApplyReviewRequest;
import com.wxl.backend.model.dto.TopicCancelApplyRequest;
import com.wxl.backend.model.entity.TeacherStudent;
import com.wxl.backend.model.entity.Topic;
import com.wxl.backend.model.entity.TopicApply;
import com.wxl.backend.model.entity.User;
import com.wxl.backend.model.vo.TopicApplyPageQuery;
import com.wxl.backend.model.vo.TopicApplyPageVO;
import com.wxl.backend.statemachine.TopicApplyStateProcessor;
import com.wxl.backend.utils.RedisUtils;
import jakarta.annotation.Resource;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * 选题申请服务
 * <p>
 * 提供选题申请、撤回、审核、批量审核、查询等功能。
 * 严格遵循四层并发控制：Redis 分布式锁 + 数据库行锁 + 乐观锁 + 状态校验。
 * </p>
 */
@Slf4j
@Service
public class TopicApplyService {

    /** 角色编码常量 */
    private static final String ROLE_STUDENT = "STUDENT";
    private static final String ROLE_ADVISOR = "ADVISOR";
    private static final String ROLE_DEPT_HEAD = "DEPT_HEAD";
    private static final String ROLE_SECRETARY = "SECRETARY";
    private static final String ROLE_ADMIN = "ADMIN";

    /** Redis 分布式锁超时时间（秒） */
    private static final long LOCK_TIMEOUT_SECONDS = 30L;

    /** 超时自动驳回阈值（小时） */
    private static final int TIMEOUT_HOURS = 48;

    @Resource
    private TopicApplyMapper topicApplyMapper;

    @Resource
    private TopicMapper topicMapper;

    @Resource
    private TeacherStudentMapper teacherStudentMapper;

    @Resource
    private UserMapper userMapper;

    @Resource
    private RoleMapper roleMapper;

    @Resource
    private TopicApplyStateProcessor topicApplyStateProcessor;

    @Resource
    private MessageService messageService;

    @Resource
    private RedisUtils redisUtils;

    /**
     * 学生申请选题
     * <p>
     * 实现四层并发控制：
     * <ol>
     *   <li>第一层：Redis 分布式锁，防止用户重复提交</li>
     *   <li>第二层：业务校验，检查角色、已有申请、已绑定导师</li>
     *   <li>第三层：数据库行锁（SELECT ... FOR UPDATE），防止超卖</li>
     *   <li>第四层：乐观锁更新（WHERE version = ?），防止并发修改</li>
     * </ol>
     *
     * @param request 选题申请请求
     * @return 申请ID
     */
    @AuditLog(module = "选题管理", action = "学生申请选题")
    @Transactional(rollbackFor = Exception.class)
    public Long applyTopic(TopicApplyRequest request) {
        // 1. 获取当前登录用户
        long studentId = StpUtil.getLoginIdAsLong();

        // 2. 第一层：Redis 分布式锁（防重复提交）
        String lockKey = RedisConstant.REDIS_KEY_PREFIX + "lock:apply:" + studentId;
        Boolean locked = redisUtils.setIfAbsent(lockKey, "1", LOCK_TIMEOUT_SECONDS, TimeUnit.SECONDS);
        ThrowUtils.throwIf(Boolean.FALSE.equals(locked),
                GlobalErrorCode.REPEAT_SUBMIT_ERROR, "正在处理，请勿重复点击");

        try {
            // 3. 第二层：业务校验
            // 3.1 校验当前用户是 STUDENT 角色
            List<String> roleCodes = roleMapper.selectRoleCodesByUserId(studentId);
            ThrowUtils.throwIf(!roleCodes.contains(ROLE_STUDENT),
                    GlobalErrorCode.FORBIDDEN_ERROR, "仅学生可申请选题");

            // 3.2 校验是否已有进行中的选题申请（PENDING 或 APPROVED）
            TopicApply activeApply = topicApplyMapper.selectActiveApplyByStudentId(studentId);
            ThrowUtils.throwIf(activeApply != null,
                    GlobalErrorCode.BUSINESS_ERROR, "已有进行中的选题申请");

            // 3.3 校验是否已绑定导师
            TeacherStudent teacherStudent = teacherStudentMapper.selectByStudentId(studentId);
            ThrowUtils.throwIf(teacherStudent != null,
                    GlobalErrorCode.BUSINESS_ERROR, "已绑定导师，不可重复选题");

            // 4. 第三层：数据库行锁（防超卖）
            Topic topic = topicMapper.selectForUpdate(request.getTopicId());
            ThrowUtils.throwIf(topic == null, GlobalErrorCode.NOT_FOUND_ERROR, "课题不存在");
            ThrowUtils.throwIf(!TopicStatusEnum.APPROVED.getCode().equals(topic.getStatus()),
                    GlobalErrorCode.BUSINESS_ERROR, "课题当前状态不可申请");

            // 4.1 校验剩余名额 = 总名额 - 物理占用 - 逻辑锁定
            int remaining = topic.getQuotaTotal() - topic.getQuotaUsed() - topic.getQuotaLocked();
            ThrowUtils.throwIf(remaining <= 0, GlobalErrorCode.BUSINESS_ERROR, "课题名额已满");

            // 5. 第四层：乐观锁更新（防并发修改）
            // 使用 LambdaUpdateWrapper 实现 SQL 级别原子操作：quota_locked + 1, version + 1
            // WHERE id = ? AND version = ?
            int rows = topicMapper.update(null, new LambdaUpdateWrapper<Topic>()
                    .eq(Topic::getId, topic.getId())
                    .eq(Topic::getVersion, topic.getVersion())
                    .setSql("quota_locked = quota_locked + 1, version = version + 1"));
            ThrowUtils.throwIf(rows == 0,
                    new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "并发冲突，请重试"));

            // 6. 创建选题申请记录
            TopicApply apply = new TopicApply();
            apply.setStudentId(studentId);
            apply.setTopicId(request.getTopicId());
            apply.setStatus(TopicApplyStatusEnum.PENDING.getCode());
            apply.setApplyTime(LocalDateTime.now());
            topicApplyMapper.insert(apply);

            // 7. 通知导师有新的选题申请
            User student = userMapper.selectById(studentId);
            String studentName = student != null ? student.getRealName() : "";
            messageService.notifyAdvisorTopicApply(topic.getTeacherId(), studentName, topic.getTitle());

            log.info("[选题申请] 学生={}, 课题ID={}, 申请ID={}", studentId, request.getTopicId(), apply.getId());
            return apply.getId();
        } finally {
            // 释放 Redis 锁
            redisUtils.delete(lockKey);
        }
    }

    /**
     * 撤回选题申请
     * <p>
     * 仅 PENDING 状态可撤回，撤回后释放逻辑锁定名额（quota_locked - 1）。
     *
     * @param request 撤回请求
     */
    @AuditLog(module = "选题管理", action = "撤回选题申请")
    @Transactional(rollbackFor = Exception.class)
    public void cancelApply(TopicCancelApplyRequest request) {
        // 1. 查询申请记录
        TopicApply apply = topicApplyMapper.selectById(request.getApplyId());
        ThrowUtils.throwIf(apply == null, GlobalErrorCode.NOT_FOUND_ERROR, "选题申请不存在");

        // 2. 校验当前用户是申请的学生本人
        long currentUserId = StpUtil.getLoginIdAsLong();
        ThrowUtils.throwIf(!apply.getStudentId().equals(currentUserId),
                GlobalErrorCode.NO_AUTH_ERROR, "仅可撤回本人的选题申请");

        // 3. 校验申请状态可撤回（仅 PENDING 可撤回）
        topicApplyStateProcessor.validateCancellable(apply.getStatus());

        // 4. 行锁锁定课题
        Topic topic = topicMapper.selectForUpdate(apply.getTopicId());
        ThrowUtils.throwIf(topic == null, GlobalErrorCode.NOT_FOUND_ERROR, "课题不存在");

        // 5. 乐观锁更新：quota_locked - 1
        int rows = topicMapper.update(null, new LambdaUpdateWrapper<Topic>()
                .eq(Topic::getId, topic.getId())
                .eq(Topic::getVersion, topic.getVersion())
                .setSql("quota_locked = quota_locked - 1, version = version + 1"));
        ThrowUtils.throwIf(rows == 0,
                new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "并发冲突，请重试"));

        // 6. 更新申请状态为 CANCELLED
        TopicApply update = new TopicApply();
        update.setId(apply.getId());
        update.setStatus(TopicApplyStatusEnum.CANCELLED.getCode());
        update.setRejectReason(request.getReason());
        update.setVersion(apply.getVersion());
        int applyRows = topicApplyMapper.updateById(update);
        ThrowUtils.throwIf(applyRows == 0,
                new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "数据已变更，请刷新后重试"));

        log.info("[撤回选题申请] 学生={}, 申请ID={}", currentUserId, request.getApplyId());
    }

    /**
     * 导师审核选题申请
     * <p>
     * 通过：quota_used + 1, quota_locked - 1，创建师生绑定关系；
     * 驳回：quota_locked - 1。
     *
     * @param request 审核请求
     */
    @AuditLog(module = "选题管理", action = "导师审核选题")
    @Transactional(rollbackFor = Exception.class)
    public void reviewApply(TopicApplyReviewRequest request) {
        // 1. 查询申请记录
        TopicApply apply = topicApplyMapper.selectById(request.getApplyId());
        ThrowUtils.throwIf(apply == null, GlobalErrorCode.NOT_FOUND_ERROR, "选题申请不存在");

        // 2. 行锁锁定课题
        Topic topic = topicMapper.selectForUpdate(apply.getTopicId());
        ThrowUtils.throwIf(topic == null, GlobalErrorCode.NOT_FOUND_ERROR, "课题不存在");

        // 3. 校验当前用户是课题的导师
        long currentUserId = StpUtil.getLoginIdAsLong();
        ThrowUtils.throwIf(!topic.getTeacherId().equals(currentUserId),
                GlobalErrorCode.NO_AUTH_ERROR, "仅课题导师可审核");

        // 4. 校验申请状态可审核（仅 PENDING 可审核）
        topicApplyStateProcessor.validateReviewable(apply.getStatus());

        boolean approved = Boolean.TRUE.equals(request.getApproved());

        if (approved) {
            // 5. 审核通过
            // 5.1 校验名额：审核通过是将一个 locked 名额转为 used（quota_used+1, quota_locked-1），
            //     总占用量不变。当前申请已持有 locked，只需确保 used+1 不超过 total。
            ThrowUtils.throwIf(topic.getQuotaUsed() + 1 > topic.getQuotaTotal(),
                    GlobalErrorCode.BUSINESS_ERROR, "课题名额已满");

            // 5.2 乐观锁更新课题：quota_used + 1, quota_locked - 1
            int rows = topicMapper.update(null, new LambdaUpdateWrapper<Topic>()
                    .eq(Topic::getId, topic.getId())
                    .eq(Topic::getVersion, topic.getVersion())
                    .setSql("quota_used = quota_used + 1, quota_locked = quota_locked - 1, version = version + 1"));
            ThrowUtils.throwIf(rows == 0,
                    new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "并发冲突，请重试"));

            // 5.3 创建师生绑定关系
            TeacherStudent teacherStudent = new TeacherStudent();
            teacherStudent.setTeacherId(topic.getTeacherId());
            teacherStudent.setStudentId(apply.getStudentId());
            teacherStudent.setTopicId(apply.getTopicId());
            teacherStudent.setBindTime(LocalDateTime.now());
            teacherStudent.setStatus(TeacherStudentStatusEnum.ACTIVE.getCode());
            teacherStudentMapper.insert(teacherStudent);

            // 5.4 更新申请状态为 APPROVED
            TopicApply update = new TopicApply();
            update.setId(apply.getId());
            update.setStatus(TopicApplyStatusEnum.APPROVED.getCode());
            update.setVersion(apply.getVersion());
            int applyRows = topicApplyMapper.updateById(update);
            ThrowUtils.throwIf(applyRows == 0,
                    new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "数据已变更，请刷新后重试"));

            // 5.5 通知学生审核通过
            messageService.notifyStudentApplyResult(apply.getStudentId(), topic.getTitle(), true, null);

            log.info("[选题审核通过] 导师={}, 申请ID={}, 学生={}",
                    currentUserId, request.getApplyId(), apply.getStudentId());
        } else {
            // 6. 审核驳回
            // 6.1 乐观锁更新课题：quota_locked - 1
            int rows = topicMapper.update(null, new LambdaUpdateWrapper<Topic>()
                    .eq(Topic::getId, topic.getId())
                    .eq(Topic::getVersion, topic.getVersion())
                    .setSql("quota_locked = quota_locked - 1, version = version + 1"));
            ThrowUtils.throwIf(rows == 0,
                    new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "并发冲突，请重试"));

            // 6.2 更新申请状态为 REJECTED
            TopicApply update = new TopicApply();
            update.setId(apply.getId());
            update.setStatus(TopicApplyStatusEnum.REJECTED.getCode());
            update.setRejectReason(request.getRejectReason());
            update.setVersion(apply.getVersion());
            int applyRows = topicApplyMapper.updateById(update);
            ThrowUtils.throwIf(applyRows == 0,
                    new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "数据已变更，请刷新后重试"));

            // 6.3 通知学生审核驳回
            messageService.notifyStudentApplyResult(apply.getStudentId(), topic.getTitle(),
                    false, request.getRejectReason());

            log.info("[选题审核驳回] 导师={}, 申请ID={}, 学生={}, 原因={}",
                    currentUserId, request.getApplyId(), apply.getStudentId(), request.getRejectReason());
        }
    }

    /**
     * 批量审核选题申请
     * <p>
     * 遍历申请ID列表，逐个调用 {@link #reviewApply}，收集失败的申请ID。
     * 简化实现：直接循环调用，依赖单个 reviewApply 自身的事务管理。
     *
     * @param request 批量审核请求
     * @return 失败的申请ID列表
     */
    public List<Long> batchReviewApply(TopicApplyBatchReviewRequest request) {
        List<Long> failedIds = new ArrayList<>();
        for (Long applyId : request.getApplyIds()) {
            try {
                TopicApplyReviewRequest reviewRequest = new TopicApplyReviewRequest();
                reviewRequest.setApplyId(applyId);
                reviewRequest.setApproved(request.getApproved());
                reviewRequest.setRejectReason(request.getRejectReason());
                reviewApply(reviewRequest);
            } catch (BusinessException e) {
                log.warn("[批量审核选题] 失败, 申请ID={}, 错误={}", applyId, e.getMessage());
                failedIds.add(applyId);
            }
        }
        return failedIds;
    }

    /**
     * 分页查询选题申请（根据当前用户角色自动过滤数据范围）
     * <p>
     * 数据范围规则：
     * <ul>
     *   <li>STUDENT：仅查看本人的申请</li>
     *   <li>ADVISOR：仅查看本人课题的申请</li>
     *   <li>DEPT_HEAD / SECRETARY：查询本院系（简化：由前端传参过滤）</li>
     *   <li>ADMIN：不加限制</li>
     * </ul>
     *
     * @param query 查询参数
     * @return 分页结果
     */
    public IPage<TopicApplyPageVO> getApplyPage(TopicApplyPageQuery query) {
        long currentUserId = StpUtil.getLoginIdAsLong();
        List<String> roleCodes = roleMapper.selectRoleCodesByUserId(currentUserId);

        boolean isStudent = roleCodes.contains(ROLE_STUDENT);
        boolean isAdvisor = roleCodes.contains(ROLE_ADVISOR);
        boolean isAdmin = roleCodes.contains(ROLE_ADMIN);

        if (isStudent) {
            // 学生仅查看本人的申请
            query.setStudentId(currentUserId);
        } else if (isAdvisor) {
            // 教师仅查看本人课题的申请
            query.setTeacherId(currentUserId);
        }
        // DEPT_HEAD / SECRETARY：由前端传参过滤；ADMIN：不加限制

        Page<TopicApplyPageVO> page = new Page<>(query.getCurrent(), query.getSize());
        return topicApplyMapper.selectApplyPage(page, query);
    }

    /**
     * 查询当前学生的选题申请列表
     *
     * @return 分页结果
     */
    public IPage<TopicApplyPageVO> getMyApplies() {
        long studentId = StpUtil.getLoginIdAsLong();
        TopicApplyPageQuery query = new TopicApplyPageQuery();
        query.setStudentId(studentId);
        Page<TopicApplyPageVO> page = new Page<>(query.getCurrent(), query.getSize());
        return topicApplyMapper.selectApplyPage(page, query);
    }

    /**
     * 自动驳回超时的 PENDING 申请（供定时任务调用）
     * <p>
     * 查询超过 48 小时未处理的 PENDING 申请，逐个驳回并释放逻辑锁定名额。
     *
     * @return 处理数量
     */
    @Transactional(rollbackFor = Exception.class)
    public int autoRejectTimeoutApply() {
        List<TopicApply> timeoutApplies = topicApplyMapper.selectTimeoutPendingApplies(TIMEOUT_HOURS);
        if (timeoutApplies == null || timeoutApplies.isEmpty()) {
            return 0;
        }

        int count = 0;
        for (TopicApply apply : timeoutApplies) {
            // 1. 行锁锁定课题
            Topic topic = topicMapper.selectForUpdate(apply.getTopicId());
            if (topic == null) {
                log.warn("[超时驳回] 课题不存在, 申请ID={}, 课题ID={}", apply.getId(), apply.getTopicId());
                continue;
            }

            // 2. 乐观锁更新：quota_locked - 1
            int rows = topicMapper.update(null, new LambdaUpdateWrapper<Topic>()
                    .eq(Topic::getId, topic.getId())
                    .eq(Topic::getVersion, topic.getVersion())
                    .setSql("quota_locked = quota_locked - 1, version = version + 1"));
            if (rows == 0) {
                log.warn("[超时驳回] 并发冲突, 申请ID={}", apply.getId());
                continue;
            }

            // 3. 更新申请状态为 TIMEOUT_REJECTED
            TopicApply update = new TopicApply();
            update.setId(apply.getId());
            update.setStatus(TopicApplyStatusEnum.TIMEOUT_REJECTED.getCode());
            update.setVersion(apply.getVersion());
            int applyRows = topicApplyMapper.updateById(update);
            if (applyRows == 0) {
                log.warn("[超时驳回] 申请状态已变更, 申请ID={}", apply.getId());
                continue;
            }

            // 4. 通知学生申请已超时驳回
            messageService.notifyStudentTimeoutReject(apply.getStudentId(), topic.getTitle());

            log.info("[超时驳回] 申请ID={}, 学生={}, 课题={}",
                    apply.getId(), apply.getStudentId(), topic.getTitle());
            count++;
        }
        return count;
    }
}
