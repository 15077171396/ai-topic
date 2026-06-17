package com.wxl.backend.model.vo;

import lombok.Data;

import java.io.Serializable;
import java.util.List;

/**
 * 登录成功返回 VO
 */
@Data
public class LoginVO implements Serializable {

    /**
     * token 名称（即 sa-token.token-name）
     */
    private String tokenName;

    /**
     * token 值
     */
    private String tokenValue;

    private Long userId;

    private String username;

    private String realName;

    /**
     * 角色 code 列表
     */
    private List<String> roles;
}
