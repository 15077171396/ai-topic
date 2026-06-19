package com.wxl.backend.model.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

/**
 * 课题申报请求
 */
@Data
public class TopicDeclareRequest {

    @NotBlank(message = "课题名称不能为空")
    private String title;

    private String description;

    private String requirements;

    @NotNull(message = "总名额不能为空")
    private Integer quotaTotal;

    @NotNull(message = "所属院系不能为空")
    private Long deptId;

    private Long majorId;

    private Integer isCrossMajor;

    private BigDecimal similarityThreshold;
}
