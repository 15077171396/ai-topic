package com.wxl.backend.model.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 选题审核请求
 */
@Data
public class TopicApplyReviewRequest {

    @NotNull(message = "申请ID不能为空")
    private Long applyId;

    @NotNull(message = "审核结果不能为空")
    private Boolean approved;

    private String rejectReason;
}
