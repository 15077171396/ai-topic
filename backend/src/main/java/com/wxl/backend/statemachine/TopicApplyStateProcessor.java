package com.wxl.backend.statemachine;

import com.wxl.backend.enums.GlobalErrorCode;
import com.wxl.backend.enums.TopicApplyStatusEnum;
import com.wxl.backend.exception.BusinessException;
import org.springframework.stereotype.Component;

import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

/**
 * 选题申请状态机处理器
 * 封装选题申请合法状态流转校验，禁止非法跳跃
 */
@Component
public class TopicApplyStateProcessor {

    /**
     * 状态流转映射表：key=当前状态，value=允许的下一状态集合
     */
    private final Map<TopicApplyStatusEnum, Set<TopicApplyStatusEnum>> transitions = new EnumMap<>(TopicApplyStatusEnum.class);

    public TopicApplyStateProcessor() {
        // PENDING → APPROVED / REJECTED / CANCELLED / TIMEOUT_REJECTED
        transitions.put(TopicApplyStatusEnum.PENDING, EnumSet.of(
                TopicApplyStatusEnum.APPROVED,
                TopicApplyStatusEnum.REJECTED,
                TopicApplyStatusEnum.CANCELLED,
                TopicApplyStatusEnum.TIMEOUT_REJECTED
        ));
        // APPROVED/REJECTED/CANCELLED/TIMEOUT_REJECTED 为终态，无后续流转
    }

    /**
     * 校验状态流转是否合法
     */
    public void validateTransition(String currentStatus, String targetStatus) {
        TopicApplyStatusEnum current = TopicApplyStatusEnum.of(currentStatus);
        TopicApplyStatusEnum target = TopicApplyStatusEnum.of(targetStatus);

        if (current == null || target == null) {
            throw new BusinessException(GlobalErrorCode.PARAM_ERROR, "无效的状态值");
        }

        Set<TopicApplyStatusEnum> allowedTargets = transitions.get(current);
        if (allowedTargets == null || !allowedTargets.contains(target)) {
            throw new BusinessException(GlobalErrorCode.BUSINESS_ERROR,
                    String.format("非法的状态流转：%s → %s", current.getDesc(), target.getDesc()));
        }
    }

    /**
     * 校验申请是否可撤回（仅 PENDING 状态可撤回）
     */
    public void validateCancellable(String status) {
        TopicApplyStatusEnum current = TopicApplyStatusEnum.of(status);
        if (current != TopicApplyStatusEnum.PENDING) {
            throw new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "导师已处理，不可撤回");
        }
    }

    /**
     * 校验申请是否可审核（仅 PENDING 状态可审核）
     */
    public void validateReviewable(String status) {
        TopicApplyStatusEnum current = TopicApplyStatusEnum.of(status);
        if (current != TopicApplyStatusEnum.PENDING) {
            throw new BusinessException(GlobalErrorCode.BUSINESS_ERROR, "该申请已处理，不可重复审核");
        }
    }
}
