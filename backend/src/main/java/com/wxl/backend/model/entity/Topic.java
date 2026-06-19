package com.wxl.backend.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.math.BigDecimal;

/**
 * 课题表
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("topic")
public class Topic extends BaseEntity {

    /** 指导教师ID（发布者） */
    private Long teacherId;

    /** 所属院系 */
    private Long deptId;

    /** 所属专业（为空表示面向全校） */
    private Long majorId;

    /** 课题名称 */
    private String title;

    /** 课题描述/背景 */
    private String description;

    /** 对学生的要求/备注 */
    private String requirements;

    /** 总容量 */
    private Integer quotaTotal;

    /** 已物理占用（通过审核） */
    private Integer quotaUsed;

    /** 逻辑锁定（待审核中） */
    private Integer quotaLocked;

    /** 状态：DRAFT, PENDING_REVIEW, APPROVED, REJECTED, FULL */
    private String status;

    /** 来源：TEACHER教师申报, STUDENT自主申报 */
    private String source;

    /** 是否跨专业（1是，需双负责人会签） */
    private Integer isCrossMajor;

    /** AI质量评估分 */
    private BigDecimal aiQualityScore;

    /** 相似度预警（1触发） */
    private Integer similarityWarning;

    /** 相似度阈值（%） */
    private BigDecimal similarityThreshold;
}
