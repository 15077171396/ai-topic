package com.wxl.backend.model.vo;

import lombok.Data;

import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.List;

/**
 * 用户分页 VO（含院系、专业名称、角色名称列表）
 */
@Data
public class UserPageVO implements Serializable {

    private Long id;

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

    private Integer status;

    private LocalDateTime lastLoginTime;

    private String lastLoginIp;

    private LocalDateTime createTime;

    /**
     * 角色 ID 列表
     */
    private List<Long> roleIds;

    /**
     * 角色名称列表
     */
    private List<String> roleNames;
}
