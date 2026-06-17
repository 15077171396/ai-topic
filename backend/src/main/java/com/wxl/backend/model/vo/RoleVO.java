package com.wxl.backend.model.vo;

import lombok.Data;

import java.io.Serializable;
import java.util.List;

/**
 * 角色 VO
 */
@Data
public class RoleVO implements Serializable {

    private Long id;

    private String name;

    private String code;

    private String dataScopeType;

    private Integer status;

    private String description;

    private Integer sortOrder;

    private Integer version;

    /**
     * 已分配的权限ID列表
     */
    private List<Long> permissionIds;
}
