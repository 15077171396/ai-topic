package com.wxl.backend.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 撤回文档提交请求
 */
@Data
@Schema(description = "撤回文档提交请求")
public class DocumentCancelRequest {

    @Schema(description = "文档ID")
    @NotNull(message = "文档ID不能为空")
    private Long documentId;

    @Schema(description = "撤回原因")
    private String reason;
}
