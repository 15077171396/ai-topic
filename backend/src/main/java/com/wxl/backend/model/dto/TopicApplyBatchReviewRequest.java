package com.wxl.backend.model.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

/**
 * 选题批量审核请求
 */
@Data
public class TopicApplyBatchReviewRequest {

    @NotEmpty(message = "申请ID列表不能为空")
    private List<Long> applyIds;

    @NotNull(message = "审核结果不能为空")
    private Boolean approved;

    private String rejectReason;
}
