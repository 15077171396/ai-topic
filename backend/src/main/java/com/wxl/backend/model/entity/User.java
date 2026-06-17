package com.wxl.backend.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.time.LocalDateTime;

/**
 * 用户表
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("user")
public class User extends BaseEntity {

    /**
     * 登录账号（手机号/学号/工号）
     */
    private String username;

    /**
     * BCrypt 加密密码
     */
    private String password;

    /**
     * 真实姓名
     */
    private String realName;

    /**
     * 性别 0未知 1男 2女
     */
    private Integer gender;

    /**
     * 邮箱
     */
    private String email;

    /**
     * 手机号
     */
    private String phone;

    /**
     * 所属院系 ID
     */
    private Long deptId;

    /**
     * 所属专业 ID（学生专用，教师可为空）
     */
    private Long majorId;

    /**
     * 剩余查重/检测次数
     */
    private Integer quotaRemain;

    /**
     * 状态 1正常 0禁用 2锁定
     */
    private Integer status;

    /**
     * 最后登录时间
     */
    private LocalDateTime lastLoginTime;

    /**
     * 最后登录 IP
     */
    private String lastLoginIp;
}
