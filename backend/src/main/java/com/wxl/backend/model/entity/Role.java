package com.wxl.backend.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * 角色表
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("role")
public class Role extends BaseEntity {

    /**
     * 角色显示名称（如：指导教师）
     */
    private String name;

    /**
     * 角色编码（如：ADVISOR）
     */
    private String code;

    /**
     * 数据范围策略：ALL/DEPT/MAJOR/SELF/ADVISOR_STUDENT/ASSIGNED/CUSTOM
     */
    private String dataScopeType;

    /**
     * 状态 1启用 0禁用
     */
    private Integer status;

    /**
     * 角色描述
     */
    private String description;

    /**
     * 排序号
     */
    private Integer sortOrder;
}
