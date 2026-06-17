package com.wxl.backend.model.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.io.Serializable;

/**
 * 专业新增/编辑请求 DTO
 */
@Data
public class MajorSaveRequest implements Serializable {

    private Long id;

    @NotNull(message = "所属院系不能为空")
    private Long deptId;

    @NotBlank(message = "专业编码不能为空")
    private String code;

    @NotBlank(message = "专业名称不能为空")
    private String name;

    private Integer status;

    private Integer sortOrder;

    private Integer version;
}
