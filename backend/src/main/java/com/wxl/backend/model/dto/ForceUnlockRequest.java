package com.wxl.backend.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 强制解锁请求
 */
@Data
@Schema(description = "强制解锁请求")
public class ForceUnlockRequest {

    @Schema(description = "文档ID")
    @NotNull(message = "文档ID不能为空")
    private Long documentId;

    @Schema(description = "特批事由")
    @NotBlank(message = "特批事由不能为空")
    private String reason;
}
