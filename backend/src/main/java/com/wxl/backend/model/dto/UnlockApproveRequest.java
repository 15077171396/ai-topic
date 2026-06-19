package com.wxl.backend.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 解锁审批请求
 */
@Data
@Schema(description = "解锁审批请求")
public class UnlockApproveRequest {

    @Schema(description = "文档ID")
    @NotNull(message = "文档ID不能为空")
    private Long documentId;

    @Schema(description = "审批结果：true通过 false驳回")
    @NotNull(message = "审批结果不能为空")
    private Boolean approved;

    @Schema(description = "审批意见（驳回时必填）")
    private String opinion;
}
