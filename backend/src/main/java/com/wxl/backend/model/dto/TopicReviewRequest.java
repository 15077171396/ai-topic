package com.wxl.backend.model.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 课题审核请求
 */
@Data
public class TopicReviewRequest {

    @NotNull(message = "课题ID不能为空")
    private Long id;

    @NotNull(message = "审核结果不能为空")
    private Boolean approved;

    private String rejectReason;

    @NotNull(message = "版本号不能为空")
    private Integer version;
}
