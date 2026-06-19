package com.wxl.backend.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 确认任务书请求
 */
@Data
@Schema(description = "确认任务书请求")
public class TaskBookConfirmRequest {

    @Schema(description = "文档ID")
    @NotNull(message = "文档ID不能为空")
    private Long documentId;
}
