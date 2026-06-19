package com.wxl.backend.statemachine;

import com.wxl.backend.enums.GlobalErrorCode;
import com.wxl.backend.enums.TopicStatusEnum;
import com.wxl.backend.exception.BusinessException;
import org.springframework.stereotype.Component;

import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

/**
 * 课题状态机处理器
 * 封装课题合法状态流转校验，禁止非法跳跃
 */
@Component
public class TopicStateProcessor {

    /**
     * 状态流转映射表：key=当前状态，value=允许的下一状态集合
     */
    private final Map<TopicStatusEnum, Set<TopicStatusEnum>> transitions = new EnumMap<>(TopicStatusEnum.class);

    public TopicStateProcessor() {
        // DRAFT → PENDING_REVIEW
        transitions.put(TopicStatusEnum.DRAFT, EnumSet.of(TopicStatusEnum.PENDING_REVIEW));
        // REJECTED → PENDING_REVIEW (重新提交)
        transitions.put(TopicStatusEnum.REJECTED, EnumSet.of(TopicStatusEnum.PENDING_REVIEW));
        // PENDING_REVIEW → APPROVED / REJECTED
        transitions.put(TopicStatusEnum.PENDING_REVIEW, EnumSet.of(TopicStatusEnum.APPROVED, TopicStatusEnum.REJECTED));
        // APPROVED → FULL (名额满时自动流转)
        transitions.put(TopicStatusEnum.APPROVED, EnumSet.of(TopicStatusEnum.FULL));
        // FULL 和其他终态无后续流转
    }

    /**
     * 校验状态流转是否合法
     * @param currentStatus 当前状态
     * @param targetStatus 目标状态
     * @throws BusinessException 如果状态流转非法
     */
    public void validateTransition(String currentStatus, String targetStatus) {
        TopicStatusEnum current = TopicStatusEnum.of(currentStatus);
        TopicStatusEnum target = TopicStatusEnum.of(targetStatus);

        if (current == null || target == null) {
            throw new BusinessException(GlobalErrorCode.PARAM_ERROR, "无效的状态值");
        }

        Set<TopicStatusEnum> allowedTargets = transitions.get(current);
        if (allowedTargets == null || !allowedTargets.contains(target)) {
            throw new BusinessException(GlobalErrorCode.BUSINESS_ERROR,
                    String.format("非法的状态流转：%s → %s", current.getDesc(), target.getDesc()));
        }
    }

    /**
     * 校验课题是否可编辑（仅 DRAFT 或 REJECTED 状态可编辑）
     */
    public void validateEditable(String status) {
        TopicStatusEnum current = TopicStatusEnum.of(status);
        if (current != TopicStatusEnum.DRAFT && current != TopicStatusEnum.REJECTED) {
            throw new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "当前状态不可编辑");
        }
    }

    /**
     * 校验课题是否可删除（仅 DRAFT 状态可删除）
     */
    public void validateDeletable(String status) {
        TopicStatusEnum current = TopicStatusEnum.of(status);
        if (current != TopicStatusEnum.DRAFT) {
            throw new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "课题已进入流程，不可删除");
        }
    }
}
