package com.wxl.backend.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * 权限资源表（菜单/按钮/API 统一管理）
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("permission")
public class Permission extends BaseEntity {

    /**
     * 父级 ID（0 为顶级菜单）
     */
    private Long parentId;

    /**
     * 权限名称（如：选题申请）
     */
    private String name;

    /**
     * 权限标识（如：topic:apply）
     */
    private String code;

    /**
     * 类型：1菜单 2按钮 3API接口
     */
    private Integer type;

    /**
     * 前端路由路径（菜单专用）
     */
    private String path;

    /**
     * 图标类名（菜单专用）
     */
    private String icon;

    /**
     * 前端组件路径（菜单专用）
     */
    private String component;

    /**
     * 排序号
     */
    private Integer sortOrder;

    /**
     * 状态 1启用 0禁用
     */
    private Integer status;
}
