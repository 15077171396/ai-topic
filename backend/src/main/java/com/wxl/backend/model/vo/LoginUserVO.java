package com.wxl.backend.model.vo;

import lombok.Data;

import java.io.Serializable;
import java.util.List;

/**
 * 当前登录用户信息 VO
 */
@Data
public class LoginUserVO implements Serializable {

    private Long userId;

    private String username;

    private String realName;

    private Integer gender;

    private String email;

    private String phone;

    private Long deptId;

    private String deptName;

    private Long majorId;

    private String majorName;

    private Integer quotaRemain;

    /**
     * 角色 code 列表
     */
    private List<String> roles;

    /**
     * 权限 code 列表
     */
    private List<String> permissions;
}
