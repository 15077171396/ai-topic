package com.wxl.backend.model.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.io.Serializable;

/**
 * 角色新增/编辑请求 DTO
 */
@Data
public class RoleSaveRequest implements Serializable {

    private Long id;

    @NotBlank(message = "角色名称不能为空")
    private String name;

    @NotBlank(message = "角色编码不能为空")
    private String code;

    @NotBlank(message = "数据范围不能为空")
    private String dataScopeType;

    private Integer status;

    private String description;

    private Integer sortOrder;

    private Integer version;
}
