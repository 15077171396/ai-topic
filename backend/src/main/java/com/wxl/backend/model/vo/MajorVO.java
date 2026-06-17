package com.wxl.backend.model.vo;

import lombok.Data;

import java.io.Serializable;

/**
 * 专业 VO
 */
@Data
public class MajorVO implements Serializable {

    private Long id;

    private Long deptId;

    private String deptName;

    private String code;

    private String name;

    private Integer status;

    private Integer sortOrder;

    private Integer version;
}
