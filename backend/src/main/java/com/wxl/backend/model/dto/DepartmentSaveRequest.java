package com.wxl.backend.model.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.io.Serializable;

/**
 * 院系新增/编辑请求 DTO
 */
@Data
public class DepartmentSaveRequest implements Serializable {

    private Long id;

    @NotBlank(message = "院系编码不能为空")
    private String code;

    @NotBlank(message = "院系名称不能为空")
    private String name;

    private Long parentId;

    private Integer status;

    private Integer sortOrder;

    private Integer version;
}
