package com.wxl.backend.model.vo;

import lombok.Data;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 课题分页 VO
 */
@Data
public class TopicPageVO implements Serializable {

    private Long id;
    private Long teacherId;
    private String teacherName;
    private Long deptId;
    private String deptName;
    private Long majorId;
    private String majorName;
    private String title;
    private String description;
    private String requirements;
    private Integer quotaTotal;
    private Integer quotaUsed;
    private Integer quotaLocked;
    private Integer remainingQuota;
    private String status;
    private String source;
    private Integer isCrossMajor;
    private BigDecimal aiQualityScore;
    private Integer similarityWarning;
    private Integer version;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;
}
