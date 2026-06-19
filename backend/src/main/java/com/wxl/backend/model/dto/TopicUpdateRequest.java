package com.wxl.backend.model.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

/**
 * 课题编辑请求
 */
@Data
public class TopicUpdateRequest {

    @NotNull(message = "课题ID不能为空")
    private Long id;

    private String title;

    private String description;

    private String requirements;

    private Integer quotaTotal;

    private Long deptId;

    private Long majorId;

    private Integer isCrossMajor;

    private BigDecimal similarityThreshold;

    @NotNull(message = "版本号不能为空")
    private Integer version;
}
