package com.wxl.backend.model.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

import java.io.Serializable;
import java.util.List;
import java.util.Map;

/**
 * 新增用户请求 DTO
 */
@Data
public class UserSaveRequest implements Serializable {

    @NotBlank(message = "用户名不能为空")
    private String username;

    @NotBlank(message = "密码不能为空")
    private String password;

    @NotBlank(message = "真实姓名不能为空")
    private String realName;

    private Integer gender;

    @Email(message = "邮箱格式错误")
    private String email;

    @Pattern(regexp = "^$|^1[3-9]\\d{9}$", message = "手机号格式错误")
    private String phone;

    @NotNull(message = "院系不能为空")
    private Long deptId;

    private Long majorId;

    private Integer quotaRemain;

    private Integer status;

    /**
     * 角色 ID 列表
     */
    private List<Long> roleIds;

    /**
     * 扩展属性（attr_key -> attr_value）
     */
    private Map<String, String> profiles;
}
