package com.wxl.backend.model.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.io.Serializable;

/**
 * 重置密码请求 DTO
 */
@Data
public class ResetPasswordRequest implements Serializable {

    @NotBlank(message = "新密码不能为空")
    private String newPassword;
}
