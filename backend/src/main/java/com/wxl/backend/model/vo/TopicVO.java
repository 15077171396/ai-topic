package com.wxl.backend.model.vo;

import lombok.Data;
import lombok.EqualsAndHashCode;

import java.math.BigDecimal;

/**
 * 课题详情 VO
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class TopicVO extends TopicPageVO {

    private BigDecimal similarityThreshold;
    private Integer version;
}
