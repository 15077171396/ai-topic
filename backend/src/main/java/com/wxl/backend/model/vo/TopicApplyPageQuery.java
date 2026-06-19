package com.wxl.backend.model.vo;

import lombok.Data;

/**
 * 选题申请分页查询参数
 */
@Data
public class TopicApplyPageQuery {

    private Long current = 1L;

    private Long size = 10L;

    private Long studentId;

    private Long topicId;

    private Long teacherId;

    private String status;
}
