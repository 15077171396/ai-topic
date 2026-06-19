package com.wxl.backend.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 学生上传文档请求
 * <p>
 * 学生基于导师下发的模板编写后上传，状态为 SUBMITTED[lastModifiedBy=STUDENT]，
 * 等待导师审核。导师退回后（RETURNED）学生可再次上传修改版，循环直到通过。
 * </p>
 */
@Data
@Schema(description = "学生上传文档请求")
public class DocumentUploadRequest {

    @Schema(description = "文档ID", example = "2001")
    @NotNull(message = "文档ID不能为空")
    private Long documentId;

    @Schema(description = "修改说明（便于导师了解修改内容）")
    private String remark;
}
