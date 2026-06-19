package com.wxl.backend.model.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

/**
 * 一键催交请求
 */
@Data
@Schema(description = "一键催交请求")
public class UrgeRequest {

    @Schema(description = "学生ID列表")
    @NotEmpty(message = "学生ID列表不能为空")
    private List<Long> studentIds;

    @Schema(description = "文档类型：PROPOSAL/MIDTERM/FINAL")
    @NotNull(message = "文档类型不能为空")
    private String type;

    @Schema(description = "催交内容（可选，使用默认模板）")
    private String content;
}
