package com.wxl.backend.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 解锁定稿申请请求
 */
@Data
@Schema(description = "解锁定稿申请请求")
public class UnlockApplyRequest {

    @Schema(description = "文档ID")
    @NotNull(message = "文档ID不能为空")
    private Long documentId;

    @Schema(description = "修改理由")
    @NotBlank(message = "修改理由不能为空")
    private String reason;
}
