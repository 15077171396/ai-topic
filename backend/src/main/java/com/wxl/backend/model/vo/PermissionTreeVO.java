package com.wxl.backend.model.vo;

import lombok.Data;

import java.io.Serializable;
import java.util.List;

/**
 * 权限树 VO
 */
@Data
public class PermissionTreeVO implements Serializable {

    private Long id;

    private Long parentId;

    private String name;

    private String code;

    private Integer type;

    private String path;

    private String icon;

    private String component;

    private Integer sortOrder;

    private Integer status;

    private Integer version;

    /**
     * 子权限列表
     */
    private List<PermissionTreeVO> children;
}
