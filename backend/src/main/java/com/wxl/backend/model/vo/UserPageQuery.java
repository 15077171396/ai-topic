package com.wxl.backend.model.vo;

import lombok.Data;

/**
 * 用户分页查询参数
 */
@Data
public class UserPageQuery {

    /**
     * 当前页
     */
    private Long current = 1L;

    /**
     * 每页大小
     */
    private Long size = 10L;

    /**
     * 用户名（模糊查询）
     */
    private String username;

    /**
     * 真实姓名（模糊查询）
     */
    private String realName;

    /**
     * 院系 ID
     */
    private Long deptId;

    /**
     * 状态
     */
    private Integer status;
}
