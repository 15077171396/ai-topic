package com.wxl.backend.statemachine;

import com.wxl.backend.enums.DocumentStatusEnum;
import com.wxl.backend.enums.GlobalErrorCode;
import com.wxl.backend.exception.BusinessException;
import org.springframework.stereotype.Component;

import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

/**
 * 文档状态机处理器
 * <p>
 * 封装文档合法状态流转校验，禁止非法跳跃。
 * 统一支持所有文档类型（任务书/开题报告/中期报告/最终论文）的流程：
 * 导师下发模板 → 学生编写上传 → 导师审核 → 不通过则学生继续修改上传 → 循环直到通过。
 * </p>
 */
@Component
public class DocumentStateProcessor {

    /** 最后修改人角色：导师 */
    public static final String MODIFIED_BY_TEACHER = "TEACHER";
    /** 最后修改人角色：学生 */
    public static final String MODIFIED_BY_STUDENT = "STUDENT";

    /**
     * 状态流转映射表：key=当前状态，value=允许的下一状态集合
     */
    private final Map<DocumentStatusEnum, Set<DocumentStatusEnum>> transitions = new EnumMap<>(DocumentStatusEnum.class);

    public DocumentStateProcessor() {
        // DRAFT → SUBMITTED（导师下发模板/任务书）
        transitions.put(DocumentStatusEnum.DRAFT, EnumSet.of(
                DocumentStatusEnum.SUBMITTED
        ));
        // SUBMITTED → DRAFT（导师/学生撤回）/ APPROVED（导师通过 或 任务书学生确认）/ RETURNED（导师退回）/ FINALIZED（导师定稿，仅最终论文）
        transitions.put(DocumentStatusEnum.SUBMITTED, EnumSet.of(
                DocumentStatusEnum.DRAFT,
                DocumentStatusEnum.APPROVED,
                DocumentStatusEnum.RETURNED,
                DocumentStatusEnum.FINALIZED
        ));
        // RETURNED → SUBMITTED（学生重新上传修改版）
        transitions.put(DocumentStatusEnum.RETURNED, EnumSet.of(
                DocumentStatusEnum.SUBMITTED
        ));
        // FINALIZED → UNLOCKED（学生申请解锁）
        transitions.put(DocumentStatusEnum.FINALIZED, EnumSet.of(
                DocumentStatusEnum.UNLOCKED
        ));
        // UNLOCKED → DRAFT（导师同意解锁/强制解锁）/ FINALIZED（导师驳回解锁）
        transitions.put(DocumentStatusEnum.UNLOCKED, EnumSet.of(
                DocumentStatusEnum.DRAFT,
                DocumentStatusEnum.FINALIZED
        ));
        // APPROVED 为终态，无后续流转
    }

    /**
     * 校验状态流转是否合法
     */
    public void validateTransition(String currentStatus, String targetStatus) {
        DocumentStatusEnum current = DocumentStatusEnum.of(currentStatus);
        DocumentStatusEnum target = DocumentStatusEnum.of(targetStatus);

        if (current == null || target == null) {
            throw new BusinessException(GlobalErrorCode.PARAM_ERROR, "无效的状态值");
        }

        Set<DocumentStatusEnum> allowedTargets = transitions.get(current);
        if (allowedTargets == null || !allowedTargets.contains(target)) {
            throw new BusinessException(GlobalErrorCode.BUSINESS_ERROR,
                    String.format("非法的状态流转：%s → %s", current.getDesc(), target.getDesc()));
        }
    }

    /**
     * 校验是否可下发（仅 DRAFT 状态可重新下发，新建文档无需校验）
     */
    public void validateIssuable(String status) {
        if (status == null) {
            return;
        }
        DocumentStatusEnum current = DocumentStatusEnum.of(status);
        if (current != DocumentStatusEnum.DRAFT) {
            throw new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "当前状态不可重新下发，请先撤回");
        }
    }

    /**
     * 校验是否可撤回（仅 SUBMITTED 状态可撤回）
     */
    public void validateCancelable(String status) {
        DocumentStatusEnum current = DocumentStatusEnum.of(status);
        if (current != DocumentStatusEnum.SUBMITTED) {
            throw new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "文档已被处理，无法撤回");
        }
    }

    /**
     * 校验是否可批阅/审核（仅 SUBMITTED 且 lastModifiedBy=STUDENT 可审核）
     * <p>
     * 导师审核的前提是学生已上传修改版（lastModifiedBy=STUDENT）。
     * 若 lastModifiedBy=TEACHER，说明导师刚下发，学生尚未上传，不可审核。
     * </p>
     *
     * @param status         当前文档状态
     * @param lastModifiedBy 最后修改人角色
     */
    public void validateReviewable(String status, String lastModifiedBy) {
        DocumentStatusEnum current = DocumentStatusEnum.of(status);
        if (current != DocumentStatusEnum.SUBMITTED || !MODIFIED_BY_STUDENT.equals(lastModifiedBy)) {
            throw new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "无待审核的学生上传版本");
        }
    }

    /**
     * 校验是否可定稿（仅 SUBMITTED 且 lastModifiedBy=STUDENT 可定稿）
     *
     * @param status         当前文档状态
     * @param lastModifiedBy 最后修改人角色
     */
    public void validateFinalizable(String status, String lastModifiedBy) {
        DocumentStatusEnum current = DocumentStatusEnum.of(status);
        if (current != DocumentStatusEnum.SUBMITTED || !MODIFIED_BY_STUDENT.equals(lastModifiedBy)) {
            throw new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "当前状态不可定稿");
        }
    }

    /**
     * 校验是否可申请解锁（仅 FINALIZED 状态可申请解锁）
     */
    public void validateUnlockable(String status) {
        DocumentStatusEnum current = DocumentStatusEnum.of(status);
        if (current != DocumentStatusEnum.FINALIZED) {
            throw new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "当前状态不可申请解锁");
        }
    }

    /**
     * 校验是否可审批解锁申请（仅 UNLOCKED 状态可审批/驳回）
     */
    public void validateUnlockApprovable(String status) {
        DocumentStatusEnum current = DocumentStatusEnum.of(status);
        if (current != DocumentStatusEnum.UNLOCKED) {
            throw new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "无待处理的解锁申请");
        }
    }

    /**
     * 校验学生是否可上传修改版
     * <p>
     * 统一适用所有文档类型（任务书/开题/中期/终稿）。
     * 允许场景：
     * <ul>
     *   <li>SUBMITTED 且 lastModifiedBy=TEACHER：导师下发模板后，学生首次编写上传</li>
     *   <li>RETURNED：导师退回后，学生再次修改上传</li>
     * </ul>
     *
     * @param status         当前文档状态
     * @param lastModifiedBy 最后修改人角色
     */
    public void validateStudentUploadable(String status, String lastModifiedBy) {
        DocumentStatusEnum current = DocumentStatusEnum.of(status);
        if (current == DocumentStatusEnum.SUBMITTED && MODIFIED_BY_TEACHER.equals(lastModifiedBy)) {
            return;
        }
        if (current == DocumentStatusEnum.RETURNED) {
            return;
        }
        throw new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "当前状态不可上传，请等待导师下发模板或处理退回");
    }

    /**
     * 校验任务书学生是否可确认签收
     * <p>
     * 仅 SUBMITTED 且 lastModifiedBy=TEACHER（导师刚下达，学生可直接确认）。
     * </p>
     *
     * @param status         当前文档状态
     * @param lastModifiedBy 最后修改人角色
     */
    public void validateTaskBookConfirmable(String status, String lastModifiedBy) {
        DocumentStatusEnum current = DocumentStatusEnum.of(status);
        if (current != DocumentStatusEnum.SUBMITTED || !MODIFIED_BY_TEACHER.equals(lastModifiedBy)) {
            throw new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "任务书当前状态不可确认");
        }
    }
}
