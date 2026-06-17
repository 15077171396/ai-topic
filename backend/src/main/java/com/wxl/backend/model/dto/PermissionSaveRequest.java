package com.wxl.backend.model.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.io.Serializable;

/**
 * 权限新增/编辑请求 DTO
 */
@Data
public class PermissionSaveRequest implements Serializable {

    private Long id;

    private Long parentId;

    @NotBlank(message = "权限名称不能为空")
    private String name;

    @NotBlank(message = "权限编码不能为空")
    private String code;

    @NotNull(message = "权限类型不能为空")
    private Integer type;

    private String path;

    private String icon;

    private String component;

    private Integer sortOrder;

    private Integer status;

    private Integer version;
}
