package com.wxl.backend.model.vo;

import lombok.Data;

/**
 * 课题分页查询参数
 */
@Data
public class TopicPageQuery {

    private Long current = 1L;

    private Long size = 10L;

    /** 关键词（FULLTEXT 检索） */
    private String keyword;

    /** 状态 */
    private String status;

    /** 教师ID */
    private Long teacherId;

    /** 院系ID */
    private Long deptId;

    /** 专业ID */
    private Long majorId;

    /** 是否跨专业 */
    private Integer isCrossMajor;
}
