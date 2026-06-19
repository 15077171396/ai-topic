package com.wxl.backend.model.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 撤回选题申请请求
 */
@Data
public class TopicCancelApplyRequest {

    @NotNull(message = "申请ID不能为空")
    private Long applyId;

    private String reason;
}
