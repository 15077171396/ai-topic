package com.wxl.backend.model.vo;

import lombok.Data;

/**
 * 文档分页查询参数
 */
@Data
public class DocumentPageQuery {

    private Long current = 1L;

    private Long size = 10L;

    private Long studentId;

    private Long teacherId;

    private String type;

    private String status;
}
