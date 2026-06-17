package com.wxl.backend.model.vo;

import lombok.Data;

import java.io.Serializable;
import java.util.List;

/**
 * 院系树 VO
 */
@Data
public class DepartmentTreeVO implements Serializable {

    private Long id;

    private String code;

    private String name;

    private Long parentId;

    private Integer status;

    private Integer sortOrder;

    private Integer version;

    private List<DepartmentTreeVO> children;
}
