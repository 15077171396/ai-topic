package com.wxl.backend.model.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

import java.io.Serializable;
import java.util.List;
import java.util.Map;

/**
 * 编辑用户请求 DTO
 */
@Data
public class UserUpdateRequest implements Serializable {

    @NotNull(message = "用户ID不能为空")
    private Long id;

    private String realName;

    private Integer gender;

    @Email(message = "邮箱格式错误")
    private String email;

    @Pattern(regexp = "^$|^1[3-9]\\d{9}$", message = "手机号格式错误")
    private String phone;

    private Long deptId;

    private Long majorId;

    private Integer quotaRemain;

    private Integer status;

    /**
     * 乐观锁版本号
     */
    private Integer version;

    /**
     * 角色 ID 列表（为 null 表示不修改角色）
     */
    private List<Long> roleIds;

    /**
     * 扩展属性（为 null 表示不修改）
     */
    private Map<String, String> profiles;
}
