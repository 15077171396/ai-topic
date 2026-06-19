package com.wxl.backend.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 导师下发文档请求（通用，支持所有文档类型）
 * <p>
 * 导师下发模板/任务书后，状态为 SUBMITTED[lastModifiedBy=TEACHER]，
 * 等待学生编写上传或（任务书）确认签收。
 * </p>
 */
@Data
@Schema(description = "导师下发文档请求")
public class DocumentIssueRequest {

    @Schema(description = "学生ID", example = "1001")
    @NotNull(message = "学生ID不能为空")
    private Long studentId;

    @Schema(description = "文档类型：TASK_BOOK任务书/PROPOSAL开题报告/MIDTERM中期报告/FINAL最终论文", example = "PROPOSAL")
    @NotNull(message = "文档类型不能为空")
    private String type;

    @Schema(description = "下发说明/富文本内容（可选，与文件二选一或同时提供）")
    private String content;
}
