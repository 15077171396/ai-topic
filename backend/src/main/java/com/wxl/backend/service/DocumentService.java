package com.wxl.backend.service;

import cn.dev33.satoken.stp.StpUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.wxl.backend.annotation.AuditLog;
import com.wxl.backend.constants.RedisConstant;
import com.wxl.backend.converter.DocumentConverter;
import com.wxl.backend.enums.DocumentStatusEnum;
import com.wxl.backend.enums.DocumentTypeEnum;
import com.wxl.backend.enums.GlobalErrorCode;
import com.wxl.backend.enums.GuidanceActionEnum;
import com.wxl.backend.enums.TeacherStudentStatusEnum;
import com.wxl.backend.exception.BusinessException;
import com.wxl.backend.exception.ThrowUtils;
import com.wxl.backend.mapper.DocumentHistoryMapper;
import com.wxl.backend.mapper.DocumentMapper;
import com.wxl.backend.mapper.RoleMapper;
import com.wxl.backend.mapper.TeacherStudentMapper;
import com.wxl.backend.mapper.TopicMapper;
import com.wxl.backend.mapper.UserMapper;
import com.wxl.backend.model.dto.DocumentCancelRequest;
import com.wxl.backend.model.dto.DocumentIssueRequest;
import com.wxl.backend.model.dto.DocumentReviewRequest;
import com.wxl.backend.model.dto.DocumentUploadRequest;
import com.wxl.backend.model.dto.ForceUnlockRequest;
import com.wxl.backend.model.dto.TaskBookConfirmRequest;
import com.wxl.backend.model.dto.UnlockApplyRequest;
import com.wxl.backend.model.dto.UnlockApproveRequest;
import com.wxl.backend.model.dto.UrgeRequest;
import com.wxl.backend.model.entity.Document;
import com.wxl.backend.model.entity.DocumentHistory;
import com.wxl.backend.model.entity.TeacherStudent;
import com.wxl.backend.model.entity.Topic;
import com.wxl.backend.model.entity.User;
import com.wxl.backend.model.vo.DocumentPageQuery;
import com.wxl.backend.model.vo.DocumentPageVO;
import com.wxl.backend.model.vo.DocumentVO;
import com.wxl.backend.statemachine.DocumentStateProcessor;
import com.wxl.backend.utils.RedisUtils;
import jakarta.annotation.Resource;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * 文档管理服务
 * <p>
 * 统一流程（适用所有文档类型：任务书/开题报告/中期报告/最终论文）：
 * <ol>
 *   <li>导师下发模板/任务书 → SUBMITTED[TEACHER]</li>
 *   <li>学生编写上传 → SUBMITTED[STUDENT]（任务书也可由学生直接确认签收 → APPROVED）</li>
 *   <li>导师审核：通过 → APPROVED；退回 → RETURNED；定稿(仅终稿) → FINALIZED</li>
 *   <li>退回后学生可再次上传修改版，循环直到通过</li>
 * </ol>
 * 严格遵循并发控制：Redis 分布式锁 + 乐观锁 + 状态校验。
 * </p>
 */
@Slf4j
@Service
public class DocumentService {

    /** 角色编码常量 */
    private static final String ROLE_STUDENT = "STUDENT";
    private static final String ROLE_ADVISOR = "ADVISOR";
    private static final String ROLE_SECRETARY = "SECRETARY";

    /** Redis 分布式锁超时时间（秒） */
    private static final long LOCK_TIMEOUT_SECONDS = 30L;

    @Resource
    private DocumentMapper documentMapper;

    @Resource
    private DocumentHistoryMapper documentHistoryMapper;

    @Resource
    private TeacherStudentMapper teacherStudentMapper;

    @Resource
    private UserMapper userMapper;

    @Resource
    private RoleMapper roleMapper;

    @Resource
    private TopicMapper topicMapper;

    @Resource
    private DocumentStateProcessor documentStateProcessor;

    @Resource
    private DocumentConverter documentConverter;

    @Resource
    private FileStorageService fileStorageService;

    @Resource
    private MessageService messageService;

    @Resource
    private GuidanceLogService guidanceLogService;

    @Resource
    private RedisUtils redisUtils;

    /**
     * 导师下发文档（通用，支持所有文档类型）
     * <p>
     * 导师下发模板/任务书后，状态为 SUBMITTED[lastModifiedBy=TEACHER]，
     * 等待学生编写上传或（任务书）确认签收。
     * </p>
     * 实现并发控制：
     * <ol>
     *   <li>第一层：Redis 分布式锁，防止用户重复提交</li>
     *   <li>第二层：业务校验，检查角色、师生绑定、文档状态</li>
     *   <li>第三层：乐观锁更新（WHERE version = ?），防止并发修改</li>
     * </ol>
     *
     * @param request 下发请求
     * @param file    模板/任务书文件（可选，与 content 二选一或同时提供）
     * @return 文档ID
     */
    @AuditLog(module = "文档管理", action = "导师下发文档")
    @Transactional(rollbackFor = Exception.class)
    public Long issueDocument(DocumentIssueRequest request, MultipartFile file) {
        // 1. 获取当前登录用户
        long teacherId = StpUtil.getLoginIdAsLong();

        // 2. 第一层：Redis 分布式锁（防重复提交）
        String lockKey = RedisConstant.REDIS_KEY_PREFIX + "lock:document:issue:" + teacherId + ":" + request.getStudentId() + ":" + request.getType();
        Boolean locked = redisUtils.setIfAbsent(lockKey, "1", LOCK_TIMEOUT_SECONDS, TimeUnit.SECONDS);
        ThrowUtils.throwIf(Boolean.FALSE.equals(locked),
                GlobalErrorCode.REPEAT_SUBMIT_ERROR, "正在处理，请勿重复点击");

        try {
            // 3. 第二层：业务校验
            // 3.1 校验当前用户是 ADVISOR 角色
            List<String> roleCodes = roleMapper.selectRoleCodesByUserId(teacherId);
            ThrowUtils.throwIf(!roleCodes.contains(ROLE_ADVISOR),
                    GlobalErrorCode.FORBIDDEN_ERROR, "仅导师可下发文档");

            // 3.2 校验文档类型合法
            DocumentTypeEnum docTypeEnum = DocumentTypeEnum.of(request.getType());
            ThrowUtils.throwIf(docTypeEnum == null,
                    GlobalErrorCode.PARAM_ERROR, "无效的文档类型");

            // 3.3 校验师生绑定关系存在且当前导师匹配
            TeacherStudent teacherStudent = teacherStudentMapper.selectByStudentId(request.getStudentId());
            ThrowUtils.throwIf(teacherStudent == null
                            || !TeacherStudentStatusEnum.ACTIVE.getCode().equals(teacherStudent.getStatus())
                            || !teacherStudent.getTeacherId().equals(teacherId),
                    GlobalErrorCode.BUSINESS_ERROR, "未绑定该学生或绑定关系无效");

            // 3.4 校验文件或内容至少提供一个
            boolean hasFile = file != null && !file.isEmpty();
            boolean hasContent = StringUtils.hasText(request.getContent());
            ThrowUtils.throwIf(!hasFile && !hasContent,
                    GlobalErrorCode.PARAM_ERROR, "文件和内容至少提供一个");

            // 4. 上传文件（如提供）
            String filePath = null;
            String fileName = null;
            Long fileSize = null;
            if (hasFile) {
                fileStorageService.validateFile(file);
                filePath = fileStorageService.uploadFile(file, "document");
                fileName = file.getOriginalFilename();
                fileSize = file.getSize();
            }

            // 5. 查询已有文档（每种类型每个学生只有一条记录）
            Document existDoc = documentMapper.selectByStudentAndType(
                    request.getStudentId(), request.getType());

            String docTypeDesc = docTypeEnum.getDesc();

            if (existDoc == null) {
                // 6.1 新建文档
                Document document = new Document();
                document.setStudentId(request.getStudentId());
                document.setTeacherId(teacherId);
                document.setType(request.getType());
                document.setDocVersion(1);
                document.setFileUrl(filePath);
                document.setFileName(fileName);
                document.setFileSize(fileSize);
                document.setStatus(DocumentStatusEnum.SUBMITTED.getCode());
                document.setIsLocked(0);
                document.setLastModifiedBy(DocumentStateProcessor.MODIFIED_BY_TEACHER);
                document.setSubmitTime(LocalDateTime.now());
                if (!hasFile && hasContent) {
                    document.setComment(request.getContent());
                }
                documentMapper.insert(document);

                // 通知学生
                User teacher = userMapper.selectById(teacherId);
                String teacherName = teacher != null ? teacher.getRealName() : "";
                messageService.sendSystemMessage(request.getStudentId(),
                        "导师下发了" + docTypeDesc,
                        String.format("导师 %s 下发了%s，请及时查收并编写上传。", teacherName, docTypeDesc));

                log.info("[导师下发文档] 新建, 导师={}, 学生={}, 类型={}, 文档ID={}",
                        teacherId, request.getStudentId(), request.getType(), document.getId());

                // 记录指导日志
                guidanceLogService.recordLog(
                        document.getId(), request.getStudentId(), teacherId,
                        request.getType(), document.getDocVersion(),
                        teacherId, ROLE_ADVISOR, GuidanceActionEnum.DOCUMENT_ISSUE,
                        hasContent ? request.getContent() : null, filePath, fileName);

                return document.getId();
            } else {
                // 6.2 已有文档：校验状态为 DRAFT（撤回后可重新下发）
                documentStateProcessor.validateIssuable(existDoc.getStatus());

                // 第三层：乐观锁更新
                Document update = new Document();
                update.setId(existDoc.getId());
                update.setDocVersion(existDoc.getDocVersion() + 1);
                if (hasFile) {
                    update.setFileUrl(filePath);
                    update.setFileName(fileName);
                    update.setFileSize(fileSize);
                }
                if (!hasFile && hasContent) {
                    update.setComment(request.getContent());
                }
                update.setStatus(DocumentStatusEnum.SUBMITTED.getCode());
                update.setLastModifiedBy(DocumentStateProcessor.MODIFIED_BY_TEACHER);
                update.setSubmitTime(LocalDateTime.now());
                update.setVersion(existDoc.getVersion());
                int rows = documentMapper.updateById(update);
                ThrowUtils.throwIf(rows == 0,
                        new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "数据已变更，请刷新后重试"));

                // 通知学生
                User teacher = userMapper.selectById(teacherId);
                String teacherName = teacher != null ? teacher.getRealName() : "";
                messageService.sendSystemMessage(request.getStudentId(),
                        "导师重新下发了" + docTypeDesc,
                        String.format("导师 %s 重新下发了%s，请及时查收并编写上传。", teacherName, docTypeDesc));

                log.info("[导师下发文档] 重新下发, 导师={}, 学生={}, 类型={}, 文档ID={}",
                        teacherId, request.getStudentId(), request.getType(), existDoc.getId());

                // 记录指导日志
                guidanceLogService.recordLog(
                        existDoc.getId(), request.getStudentId(), teacherId,
                        request.getType(), existDoc.getDocVersion() + 1,
                        teacherId, ROLE_ADVISOR, GuidanceActionEnum.DOCUMENT_ISSUE,
                        hasContent ? request.getContent() : null, filePath, fileName);

                return existDoc.getId();
            }
        } finally {
            // 释放 Redis 锁
            redisUtils.delete(lockKey);
        }
    }

    /**
     * 导师撤回下发的文档（学生上传/确认前）
     * <p>
     * 仅 SUBMITTED[lastModifiedBy=TEACHER] 状态可撤回，撤回后状态回退至 DRAFT，
     * 导师可修改后重新下发。
     * </p>
     *
     * @param documentId 文档ID
     */
    @AuditLog(module = "文档管理", action = "撤回下发文档")
    @Transactional(rollbackFor = Exception.class)
    public void withdrawDocument(Long documentId) {
        // 1. 查询文档
        Document document = documentMapper.selectById(documentId);
        ThrowUtils.throwIf(document == null, GlobalErrorCode.NOT_FOUND_ERROR, "文档不存在");

        // 2. 校验当前用户是文档负责导师
        long currentUserId = StpUtil.getLoginIdAsLong();
        ThrowUtils.throwIf(!document.getTeacherId().equals(currentUserId),
                GlobalErrorCode.NO_AUTH_ERROR, "仅文档负责导师可撤回");

        // 3. 校验状态为 SUBMITTED 且 lastModifiedBy=TEACHER（导师下发后学生未操作前可撤回）
        ThrowUtils.throwIf(!DocumentStatusEnum.SUBMITTED.getCode().equals(document.getStatus()),
                GlobalErrorCode.BUSINESS_ERROR, "文档当前状态不可撤回");
        ThrowUtils.throwIf(!DocumentStateProcessor.MODIFIED_BY_TEACHER.equals(document.getLastModifiedBy()),
                GlobalErrorCode.BUSINESS_ERROR, "学生已上传或确认，无法撤回");

        // 4. 乐观锁更新状态为 DRAFT
        Document update = new Document();
        update.setId(document.getId());
        update.setStatus(DocumentStatusEnum.DRAFT.getCode());
        update.setVersion(document.getVersion());
        int rows = documentMapper.updateById(update);
        ThrowUtils.throwIf(rows == 0,
                new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "数据已变更，请刷新后重试"));

        log.info("[撤回下发文档] 导师={}, 文档ID={}", currentUserId, documentId);

        // 记录指导日志
        guidanceLogService.recordLog(
                document.getId(), document.getStudentId(), document.getTeacherId(),
                document.getType(), document.getDocVersion(),
                currentUserId, ROLE_ADVISOR, GuidanceActionEnum.DOCUMENT_WITHDRAW,
                null, null, null);
    }

    /**
     * 学生上传文档（基于导师下发的模板编写后上传）
     * <p>
     * 学生上传后状态为 SUBMITTED[lastModifiedBy=STUDENT]，等待导师审核。
     * 导师退回后（RETURNED）学生可再次上传修改版，循环直到通过。
     * </p>
     * 实现并发控制：
     * <ol>
     *   <li>第一层：Redis 分布式锁，防止用户重复提交</li>
     *   <li>第二层：业务校验，检查角色、文档归属、状态</li>
     *   <li>第三层：乐观锁更新（WHERE version = ?），防止并发修改</li>
     * </ol>
     *
     * @param request 上传请求
     * @param file    文件
     */
    @AuditLog(module = "文档管理", action = "学生上传文档")
    @Transactional(rollbackFor = Exception.class)
    public void studentUploadDocument(DocumentUploadRequest request, MultipartFile file) {
        // 1. 获取当前登录用户
        long studentId = StpUtil.getLoginIdAsLong();

        // 2. 第一层：Redis 分布式锁（防重复提交）
        String lockKey = RedisConstant.REDIS_KEY_PREFIX + "lock:document:upload:" + studentId + ":" + request.getDocumentId();
        Boolean locked = redisUtils.setIfAbsent(lockKey, "1", LOCK_TIMEOUT_SECONDS, TimeUnit.SECONDS);
        ThrowUtils.throwIf(Boolean.FALSE.equals(locked),
                GlobalErrorCode.REPEAT_SUBMIT_ERROR, "正在处理，请勿重复点击");

        try {
            // 3. 第二层：业务校验
            // 3.1 校验当前用户是 STUDENT 角色
            List<String> roleCodes = roleMapper.selectRoleCodesByUserId(studentId);
            ThrowUtils.throwIf(!roleCodes.contains(ROLE_STUDENT),
                    GlobalErrorCode.FORBIDDEN_ERROR, "仅学生可上传文档");

            // 3.2 查询文档
            Document document = documentMapper.selectById(request.getDocumentId());
            ThrowUtils.throwIf(document == null, GlobalErrorCode.NOT_FOUND_ERROR, "文档不存在");

            // 3.3 校验文档归属
            ThrowUtils.throwIf(!document.getStudentId().equals(studentId),
                    GlobalErrorCode.NO_AUTH_ERROR, "仅文档所属学生可上传");

            // 3.4 校验状态可上传（SUBMITTED[TEACHER] 或 RETURNED）
            documentStateProcessor.validateStudentUploadable(
                    document.getStatus(), document.getLastModifiedBy());

            // 3.5 校验文件
            ThrowUtils.throwIf(file == null || file.isEmpty(),
                    GlobalErrorCode.PARAM_ERROR, "文件不能为空");
            fileStorageService.validateFile(file);

            // 4. 归档旧版本到历史表
            DocumentHistory history = new DocumentHistory();
            history.setDocId(document.getId());
            history.setDocVersion(document.getDocVersion());
            history.setFileUrl(document.getFileUrl());
            history.setFileName(document.getFileName());
            history.setFileSize(document.getFileSize());
            history.setStatus(document.getStatus());
            history.setSubmitTime(document.getSubmitTime());
            documentHistoryMapper.insert(history);

            // 5. 上传新文件
            String filePath = fileStorageService.uploadFile(file, "document");
            String fileName = file.getOriginalFilename();
            Long fileSize = file.getSize();

            // 6. 第三层：乐观锁更新文档
            Document update = new Document();
            update.setId(document.getId());
            update.setDocVersion(document.getDocVersion() + 1);
            update.setFileUrl(filePath);
            update.setFileName(fileName);
            update.setFileSize(fileSize);
            update.setStatus(DocumentStatusEnum.SUBMITTED.getCode());
            update.setLastModifiedBy(DocumentStateProcessor.MODIFIED_BY_STUDENT);
            update.setSubmitTime(LocalDateTime.now());
            update.setComment(request.getRemark());
            update.setVersion(document.getVersion());
            int rows = documentMapper.updateById(update);
            ThrowUtils.throwIf(rows == 0,
                    new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "数据已变更，请刷新后重试"));

            // 7. 通知导师审核
            User student = userMapper.selectById(studentId);
            String studentName = student != null ? student.getRealName() : "";
            DocumentTypeEnum docTypeEnum = DocumentTypeEnum.of(document.getType());
            String docTypeDesc = docTypeEnum != null ? docTypeEnum.getDesc() : document.getType();
            messageService.notifyAdvisorDocumentSubmit(document.getTeacherId(),
                    studentName, docTypeDesc, String.valueOf(studentId));

            log.info("[学生上传文档] 学生={}, 文档ID={}, 版本={}", studentId, document.getId(), document.getDocVersion() + 1);

            // 记录指导日志
            guidanceLogService.recordLog(
                    document.getId(), document.getStudentId(), document.getTeacherId(),
                    document.getType(), document.getDocVersion() + 1,
                    studentId, ROLE_STUDENT, GuidanceActionEnum.STUDENT_UPLOAD,
                    request.getRemark(), filePath, fileName);
        } finally {
            // 释放 Redis 锁
            redisUtils.delete(lockKey);
        }
    }

    /**
     * 学生撤回上传（导师审核前）
     * <p>
     * 仅 SUBMITTED[lastModifiedBy=STUDENT] 状态可撤回，撤回后 lastModifiedBy 回退为 TEACHER，
     * 学生可重新上传。状态保持 SUBMITTED 不变（导师下发的模板仍在）。
     * </p>
     *
     * @param request 撤回请求
     */
    @AuditLog(module = "文档管理", action = "撤回上传文档")
    @Transactional(rollbackFor = Exception.class)
    public void cancelUpload(DocumentCancelRequest request) {
        // 1. 查询文档
        Document document = documentMapper.selectById(request.getDocumentId());
        ThrowUtils.throwIf(document == null, GlobalErrorCode.NOT_FOUND_ERROR, "文档不存在");

        // 2. 校验当前用户是文档所属学生
        long currentUserId = StpUtil.getLoginIdAsLong();
        ThrowUtils.throwIf(!document.getStudentId().equals(currentUserId),
                GlobalErrorCode.NO_AUTH_ERROR, "仅可撤回本人上传的文档");

        // 3. 校验状态为 SUBMITTED 且 lastModifiedBy=STUDENT（学生上传后导师未审核前可撤回）
        ThrowUtils.throwIf(!DocumentStatusEnum.SUBMITTED.getCode().equals(document.getStatus()),
                GlobalErrorCode.BUSINESS_ERROR, "文档当前状态不可撤回");
        ThrowUtils.throwIf(!DocumentStateProcessor.MODIFIED_BY_STUDENT.equals(document.getLastModifiedBy()),
                GlobalErrorCode.BUSINESS_ERROR, "导师已审核，无法撤回");

        // 4. 乐观锁更新：lastModifiedBy 回退为 TEACHER（状态保持 SUBMITTED）
        Document update = new Document();
        update.setId(document.getId());
        update.setLastModifiedBy(DocumentStateProcessor.MODIFIED_BY_TEACHER);
        update.setComment(request.getReason());
        update.setVersion(document.getVersion());
        int rows = documentMapper.updateById(update);
        ThrowUtils.throwIf(rows == 0,
                new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "数据已变更，请刷新后重试"));

        log.info("[撤回上传文档] 学生={}, 文档ID={}", currentUserId, request.getDocumentId());

        // 记录指导日志
        guidanceLogService.recordLog(
                document.getId(), document.getStudentId(), document.getTeacherId(),
                document.getType(), document.getDocVersion(),
                currentUserId, ROLE_STUDENT, GuidanceActionEnum.CANCEL,
                request.getReason(), null, null);
    }

    /**
     * 导师审核文档（统一，支持所有文档类型）
     * <p>
     * 通过：状态 → APPROVED；退回：状态 → RETURNED（学生可再次上传修改版）。
     * </p>
     *
     * @param request 审核请求
     */
    @AuditLog(module = "文档管理", action = "导师审核文档")
    @Transactional(rollbackFor = Exception.class)
    public void reviewDocument(DocumentReviewRequest request) {
        // 1. 查询文档
        Document document = documentMapper.selectById(request.getDocumentId());
        ThrowUtils.throwIf(document == null, GlobalErrorCode.NOT_FOUND_ERROR, "文档不存在");

        // 2. 校验当前用户是文档负责导师
        long currentUserId = StpUtil.getLoginIdAsLong();
        ThrowUtils.throwIf(!document.getTeacherId().equals(currentUserId),
                GlobalErrorCode.NO_AUTH_ERROR, "仅文档负责导师可审核");

        // 3. 校验状态可审核（SUBMITTED 且 lastModifiedBy=STUDENT）
        documentStateProcessor.validateReviewable(
                document.getStatus(), document.getLastModifiedBy());

        boolean approved = Boolean.TRUE.equals(request.getApproved());
        DocumentStatusEnum targetStatus;
        GuidanceActionEnum action;
        if (approved) {
            // 4.1 审核通过
            targetStatus = DocumentStatusEnum.APPROVED;
            action = GuidanceActionEnum.DOCUMENT_REVIEW_PASS;
        } else {
            // 4.2 退回修改：校验审核意见不为空
            ThrowUtils.throwIf(!StringUtils.hasText(request.getComment()),
                    GlobalErrorCode.PARAM_ERROR, "退回时审核意见不能为空");
            targetStatus = DocumentStatusEnum.RETURNED;
            action = GuidanceActionEnum.DOCUMENT_REVIEW_RETURN;
        }

        // 5. 乐观锁更新
        Document update = new Document();
        update.setId(document.getId());
        update.setStatus(targetStatus.getCode());
        update.setComment(request.getComment());
        update.setApprovalTime(LocalDateTime.now());
        update.setVersion(document.getVersion());
        int rows = documentMapper.updateById(update);
        ThrowUtils.throwIf(rows == 0,
                new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "数据已变更，请刷新后重试"));

        // 6. 通知学生审核结果
        DocumentTypeEnum docTypeEnum = DocumentTypeEnum.of(document.getType());
        String docTypeDesc = docTypeEnum != null ? docTypeEnum.getDesc() : document.getType();
        messageService.notifyStudentDocumentReview(document.getStudentId(),
                docTypeDesc, approved, request.getComment());

        log.info("[导师审核文档] 导师={}, 文档ID={}, 结果={}", currentUserId, request.getDocumentId(),
                approved ? "通过" : "退回");

        // 记录指导日志
        guidanceLogService.recordLog(
                document.getId(), document.getStudentId(), document.getTeacherId(),
                document.getType(), document.getDocVersion(),
                currentUserId, ROLE_ADVISOR, action,
                request.getComment(), null, null);
    }

    /**
     * 学生确认任务书签收
     * <p>
     * 任务书特殊操作：学生确认后状态 → APPROVED，阶段推进至"开题报告待提交"。
     * 仅 SUBMITTED[lastModifiedBy=TEACHER] 状态可确认（导师刚下达，学生无需修改可直接确认）。
     * </p>
     *
     * @param request 确认请求
     */
    @AuditLog(module = "文档管理", action = "确认任务书")
    @Transactional(rollbackFor = Exception.class)
    public void confirmTaskBook(TaskBookConfirmRequest request) {
        // 1. 查询文档
        Document document = documentMapper.selectById(request.getDocumentId());
        ThrowUtils.throwIf(document == null, GlobalErrorCode.NOT_FOUND_ERROR, "任务书不存在");

        // 2. 校验当前用户是任务书所属学生
        long currentUserId = StpUtil.getLoginIdAsLong();
        ThrowUtils.throwIf(!document.getStudentId().equals(currentUserId),
                GlobalErrorCode.NO_AUTH_ERROR, "仅任务书所属学生可确认");

        // 3. 校验文档类型为 TASK_BOOK 且状态可确认（SUBMITTED[TEACHER]）
        ThrowUtils.throwIf(!DocumentTypeEnum.TASK_BOOK.getCode().equals(document.getType()),
                GlobalErrorCode.BUSINESS_ERROR, "仅任务书可确认");
        documentStateProcessor.validateTaskBookConfirmable(
                document.getStatus(), document.getLastModifiedBy());

        // 4. 乐观锁更新状态为 APPROVED
        Document update = new Document();
        update.setId(document.getId());
        update.setStatus(DocumentStatusEnum.APPROVED.getCode());
        update.setApprovalTime(LocalDateTime.now());
        update.setVersion(document.getVersion());
        int rows = documentMapper.updateById(update);
        ThrowUtils.throwIf(rows == 0,
                new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "数据已变更，请刷新后重试"));

        log.info("[确认任务书] 学生={}, 文档ID={}", currentUserId, request.getDocumentId());

        // 记录指导日志
        guidanceLogService.recordLog(
                document.getId(), document.getStudentId(), document.getTeacherId(),
                document.getType(), document.getDocVersion(),
                currentUserId, ROLE_STUDENT, GuidanceActionEnum.TASK_BOOK_CONFIRM,
                null, null, null);
    }

    /**
     * 导师定稿确认（仅最终论文可定稿）
     * <p>
     * 定稿后锁定编辑权限，学生需申请解锁方可修改。
     * 仅 SUBMITTED[lastModifiedBy=STUDENT] 状态可定稿（学生上传的终稿版本）。
     * </p>
     *
     * @param documentId 文档ID
     */
    @AuditLog(module = "文档管理", action = "定稿确认")
    @Transactional(rollbackFor = Exception.class)
    public void finalizeDocument(Long documentId) {
        // 1. 查询文档
        Document document = documentMapper.selectById(documentId);
        ThrowUtils.throwIf(document == null, GlobalErrorCode.NOT_FOUND_ERROR, "文档不存在");

        // 2. 校验当前用户是文档负责导师
        long currentUserId = StpUtil.getLoginIdAsLong();
        ThrowUtils.throwIf(!document.getTeacherId().equals(currentUserId),
                GlobalErrorCode.NO_AUTH_ERROR, "仅文档负责导师可定稿");

        // 3. 校验文档类型为 FINAL 且状态可定稿（SUBMITTED[STUDENT]）
        ThrowUtils.throwIf(!DocumentTypeEnum.FINAL.getCode().equals(document.getType()),
                GlobalErrorCode.BUSINESS_ERROR, "仅最终论文可定稿");
        documentStateProcessor.validateFinalizable(
                document.getStatus(), document.getLastModifiedBy());

        // 4. 乐观锁更新：状态 → FINALIZED, 锁定编辑权限
        Document update = new Document();
        update.setId(document.getId());
        update.setStatus(DocumentStatusEnum.FINALIZED.getCode());
        update.setIsLocked(1);
        update.setApprovalTime(LocalDateTime.now());
        update.setVersion(document.getVersion());
        int rows = documentMapper.updateById(update);
        ThrowUtils.throwIf(rows == 0,
                new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "数据已变更，请刷新后重试"));

        // 5. 通知学生文档已定稿
        DocumentTypeEnum docTypeEnum = DocumentTypeEnum.of(document.getType());
        String docTypeDesc = docTypeEnum != null ? docTypeEnum.getDesc() : document.getType();
        messageService.notifyStudentFinalized(document.getStudentId(), docTypeDesc);

        log.info("[定稿确认] 导师={}, 文档ID={}, 学生={}", currentUserId, documentId, document.getStudentId());

        // 记录指导日志
        guidanceLogService.recordLog(
                document.getId(), document.getStudentId(), document.getTeacherId(),
                document.getType(), document.getDocVersion(),
                currentUserId, ROLE_ADVISOR, GuidanceActionEnum.FINALIZE,
                null, null, null);
    }

    /**
     * 学生申请解锁定稿文档
     *
     * @param request 解锁申请请求
     */
    @AuditLog(module = "文档管理", action = "申请解锁定稿")
    @Transactional(rollbackFor = Exception.class)
    public void applyUnlock(UnlockApplyRequest request) {
        // 1. 查询文档
        Document document = documentMapper.selectById(request.getDocumentId());
        ThrowUtils.throwIf(document == null, GlobalErrorCode.NOT_FOUND_ERROR, "文档不存在");

        // 2. 校验当前用户是文档所属学生
        long currentUserId = StpUtil.getLoginIdAsLong();
        ThrowUtils.throwIf(!document.getStudentId().equals(currentUserId),
                GlobalErrorCode.NO_AUTH_ERROR, "仅文档所属学生可申请解锁");

        // 3. 校验文档类型为 FINAL 且状态可申请解锁（仅 FINALIZED 可申请解锁）
        ThrowUtils.throwIf(!DocumentTypeEnum.FINAL.getCode().equals(document.getType()),
                GlobalErrorCode.BUSINESS_ERROR, "仅最终论文可申请解锁");
        documentStateProcessor.validateUnlockable(document.getStatus());

        // 4. 乐观锁更新：状态 → UNLOCKED, 记录申请理由
        Document update = new Document();
        update.setId(document.getId());
        update.setStatus(DocumentStatusEnum.UNLOCKED.getCode());
        update.setComment(request.getReason());
        update.setVersion(document.getVersion());
        int rows = documentMapper.updateById(update);
        ThrowUtils.throwIf(rows == 0,
                new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "数据已变更，请刷新后重试"));

        // 5. 通知导师有新的解锁申请
        messageService.sendSystemMessage(document.getTeacherId(),
                "新的解锁申请",
                String.format("学生申请解锁定稿文档，修改理由：%s", request.getReason()));

        log.info("[申请解锁定稿] 学生={}, 文档ID={}", currentUserId, request.getDocumentId());
    }

    /**
     * 导师审批解锁申请
     * <p>
     * 通过：解锁文档，状态 → DRAFT；驳回：状态回退至 FINALIZED。
     * </p>
     *
     * @param request 审批请求
     */
    @AuditLog(module = "文档管理", action = "审批解锁申请")
    @Transactional(rollbackFor = Exception.class)
    public void approveUnlock(UnlockApproveRequest request) {
        // 1. 查询文档
        Document document = documentMapper.selectById(request.getDocumentId());
        ThrowUtils.throwIf(document == null, GlobalErrorCode.NOT_FOUND_ERROR, "文档不存在");

        // 2. 校验当前用户是文档负责导师
        long currentUserId = StpUtil.getLoginIdAsLong();
        ThrowUtils.throwIf(!document.getTeacherId().equals(currentUserId),
                GlobalErrorCode.NO_AUTH_ERROR, "仅文档负责导师可审批解锁申请");

        // 3. 校验状态可审批解锁（仅 UNLOCKED 可审批）
        documentStateProcessor.validateUnlockApprovable(document.getStatus());

        boolean approved = Boolean.TRUE.equals(request.getApproved());
        Document update = new Document();
        update.setId(document.getId());
        update.setVersion(document.getVersion());

        if (approved) {
            // 4.1 通过：解锁文档，状态 → DRAFT
            update.setStatus(DocumentStatusEnum.DRAFT.getCode());
            update.setIsLocked(0);
            update.setComment(request.getOpinion());
        } else {
            // 4.2 驳回：校验审批意见不为空，状态回退至 FINALIZED
            ThrowUtils.throwIf(!StringUtils.hasText(request.getOpinion()),
                    GlobalErrorCode.PARAM_ERROR, "驳回时审批意见不能为空");
            update.setStatus(DocumentStatusEnum.FINALIZED.getCode());
            update.setComment(request.getOpinion());
        }

        int rows = documentMapper.updateById(update);
        ThrowUtils.throwIf(rows == 0,
                new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "数据已变更，请刷新后重试"));

        // 5. 通知学生审批结果
        messageService.notifyStudentUnlockResult(document.getStudentId(),
                approved, request.getOpinion());

        log.info("[审批解锁申请] 导师={}, 文档ID={}, 结果={}", currentUserId, request.getDocumentId(),
                approved ? "通过" : "驳回");
    }

    /**
     * 教学秘书强制解锁（需上传特批附件）
     *
     * @param request    强制解锁请求
     * @param attachment 特批附件
     */
    @AuditLog(module = "文档管理", action = "强制解锁")
    @Transactional(rollbackFor = Exception.class)
    public void forceUnlock(ForceUnlockRequest request, MultipartFile attachment) {
        // 1. 查询文档
        Document document = documentMapper.selectById(request.getDocumentId());
        ThrowUtils.throwIf(document == null, GlobalErrorCode.NOT_FOUND_ERROR, "文档不存在");

        // 2. 校验当前用户具有 SECRETARY 角色
        long currentUserId = StpUtil.getLoginIdAsLong();
        List<String> roleCodes = roleMapper.selectRoleCodesByUserId(currentUserId);
        ThrowUtils.throwIf(!roleCodes.contains(ROLE_SECRETARY),
                GlobalErrorCode.FORBIDDEN_ERROR, "仅教学秘书可强制解锁");

        // 3. 校验状态为 UNLOCKED（待处理解锁申请方可强制解锁）
        ThrowUtils.throwIf(!DocumentStatusEnum.UNLOCKED.getCode().equals(document.getStatus()),
                GlobalErrorCode.BUSINESS_ERROR, "文档当前状态不可强制解锁");

        // 4. 上传特批附件（如提供）
        String attachmentUrl = null;
        if (attachment != null && !attachment.isEmpty()) {
            fileStorageService.validateFile(attachment);
            attachmentUrl = fileStorageService.uploadFile(attachment, "force_unlock");
        }

        // 5. 乐观锁更新：解锁文档，状态 → DRAFT
        String comment = request.getReason();
        if (StringUtils.hasText(attachmentUrl)) {
            comment = comment + "；特批附件：" + attachmentUrl;
        }
        Document update = new Document();
        update.setId(document.getId());
        update.setStatus(DocumentStatusEnum.DRAFT.getCode());
        update.setIsLocked(0);
        update.setComment(comment);
        update.setVersion(document.getVersion());
        int rows = documentMapper.updateById(update);
        ThrowUtils.throwIf(rows == 0,
                new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "数据已变更，请刷新后重试"));

        // 6. 通知学生文档已被强制解锁
        messageService.sendSystemMessage(document.getStudentId(),
                "文档已强制解锁",
                String.format("您的定稿文档已被教学秘书强制解锁，事由：%s", request.getReason()));

        log.info("[强制解锁] 教学秘书={}, 文档ID={}, 学生={}", currentUserId, request.getDocumentId(), document.getStudentId());

        // 记录指导日志
        guidanceLogService.recordLog(
                document.getId(), document.getStudentId(), document.getTeacherId(),
                document.getType(), document.getDocVersion(),
                currentUserId, ROLE_SECRETARY, GuidanceActionEnum.FORCE_UNLOCK,
                comment, null, null);
    }

    /**
     * 导师一键催交文档
     * <p>
     * 遍历学生列表，对处于 DRAFT 或 RETURNED 状态的文档发送催交通知。
     * </p>
     *
     * @param request 催交请求
     */
    @AuditLog(module = "文档管理", action = "一键催交")
    public void urgeSubmit(UrgeRequest request) {
        // 1. 获取当前登录用户
        long teacherId = StpUtil.getLoginIdAsLong();

        // 2. 校验角色
        List<String> roleCodes = roleMapper.selectRoleCodesByUserId(teacherId);
        ThrowUtils.throwIf(!roleCodes.contains(ROLE_ADVISOR),
                GlobalErrorCode.FORBIDDEN_ERROR, "仅导师可催交文档");

        // 3. 获取导师姓名和文档类型描述
        User teacher = userMapper.selectById(teacherId);
        String teacherName = teacher != null ? teacher.getRealName() : "";
        DocumentTypeEnum docTypeEnum = DocumentTypeEnum.of(request.getType());
        String docTypeDesc = docTypeEnum != null ? docTypeEnum.getDesc() : request.getType();

        // 4. 遍历学生列表，发送催交通知
        for (Long studentId : request.getStudentIds()) {
            Document document = documentMapper.selectByStudentAndType(studentId, request.getType());
            if (document == null) {
                continue;
            }
            // 仅 DRAFT 或 RETURNED 状态可催交
            if (!DocumentStatusEnum.DRAFT.getCode().equals(document.getStatus())
                    && !DocumentStatusEnum.RETURNED.getCode().equals(document.getStatus())) {
                continue;
            }
            // 发送催交通知
            messageService.notifyStudentUrge(studentId, teacherName, docTypeDesc);
            log.info("[一键催交] 导师={}, 学生={}, 文档类型={}", teacherId, studentId, request.getType());
        }
    }

    /**
     * 分页查询文档（根据当前用户角色自动过滤数据范围）
     * <p>
     * 数据范围规则：
     * <ul>
     *   <li>STUDENT：仅查看本人的文档</li>
     *   <li>ADVISOR：仅查看本人名下学生的文档</li>
     *   <li>DEPT_HEAD / SECRETARY / ADMIN：由前端传参过滤</li>
     * </ul>
     *
     * @param query 查询参数
     * @return 分页结果
     */
    public IPage<DocumentPageVO> getDocumentPage(DocumentPageQuery query) {
        long currentUserId = StpUtil.getLoginIdAsLong();
        List<String> roleCodes = roleMapper.selectRoleCodesByUserId(currentUserId);

        boolean isStudent = roleCodes.contains(ROLE_STUDENT);
        boolean isAdvisor = roleCodes.contains(ROLE_ADVISOR);

        if (isStudent) {
            // 学生仅查看本人的文档
            query.setStudentId(currentUserId);
        } else if (isAdvisor) {
            // 导师仅查看本人名下学生的文档
            query.setTeacherId(currentUserId);
        }
        // DEPT_HEAD / SECRETARY / ADMIN：由前端传参过滤

        Page<DocumentPageVO> page = new Page<>(query.getCurrent(), query.getSize());
        return documentMapper.selectDocumentPage(page, query);
    }

    /**
     * 查询文档详情
     *
     * @param documentId 文档ID
     * @return 文档详情 VO
     */
    public DocumentVO getDocumentDetail(Long documentId) {
        // 1. 查询文档
        Document document = documentMapper.selectById(documentId);
        ThrowUtils.throwIf(document == null, GlobalErrorCode.NOT_FOUND_ERROR, "文档不存在");

        // 2. 转换 VO 并填充关联信息
        DocumentVO vo = documentConverter.toVO(document);
        populateDocumentVO(vo, document);

        return vo;
    }

    /**
     * 查询文档历史版本列表
     *
     * @param documentId 文档ID
     * @return 历史版本列表（按版本号倒序）
     */
    public List<DocumentHistory> getDocumentHistory(Long documentId) {
        return documentHistoryMapper.selectList(
                new LambdaQueryWrapper<DocumentHistory>()
                        .eq(DocumentHistory::getDocId, documentId)
                        .orderByDesc(DocumentHistory::getDocVersion)
        );
    }

    /**
     * 查询当前学生的指定类型文档
     *
     * @param type 文档类型
     * @return 文档详情 VO（不存在则返回 null）
     */
    public DocumentVO getMyDocument(String type) {
        long studentId = StpUtil.getLoginIdAsLong();
        Document document = documentMapper.selectByStudentAndType(studentId, type);
        if (document == null) {
            return null;
        }

        DocumentVO vo = documentConverter.toVO(document);
        populateDocumentVO(vo, document);

        return vo;
    }

    /**
     * 填充文档 VO 的关联信息（学生姓名、导师姓名、课题标题）
     *
     * @param vo       文档 VO
     * @param document 文档实体
     */
    private void populateDocumentVO(DocumentVO vo, Document document) {
        // 查询学生姓名
        User student = userMapper.selectById(document.getStudentId());
        if (student != null) {
            vo.setStudentName(student.getRealName());
        }

        // 查询导师姓名
        User teacher = userMapper.selectById(document.getTeacherId());
        if (teacher != null) {
            vo.setTeacherName(teacher.getRealName());
        }

        // 查询课题标题（通过师生绑定关系获取课题ID）
        TeacherStudent teacherStudent = teacherStudentMapper.selectByStudentId(document.getStudentId());
        if (teacherStudent != null && teacherStudent.getTopicId() != null) {
            Topic topic = topicMapper.selectById(teacherStudent.getTopicId());
            if (topic != null) {
                vo.setTopicId(topic.getId());
                vo.setTopicTitle(topic.getTitle());
            }
        }
    }
}
