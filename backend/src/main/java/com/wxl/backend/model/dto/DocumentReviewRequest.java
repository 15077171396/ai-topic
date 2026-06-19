package com.wxl.backend.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 文档批阅请求
 */
@Data
@Schema(description = "文档批阅请求")
public class DocumentReviewRequest {

    @Schema(description = "文档ID")
    @NotNull(message = "文档ID不能为空")
    private Long documentId;

    @Schema(description = "批阅结果：true通过 false退回")
    @NotNull(message = "批阅结果不能为空")
    private Boolean approved;

    @Schema(description = "批阅意见/退回理由（退回时必填）")
    private String comment;
}
