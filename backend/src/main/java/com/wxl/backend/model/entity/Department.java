package com.wxl.backend.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * 院系表
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("department")
public class Department extends BaseEntity {

    /**
     * 院系编码（如 CS）
     */
    private String code;

    /**
     * 院系全称
     */
    private String name;

    /**
     * 上级院系 ID（0 表示顶级，支持多级）
     */
    private Long parentId;

    /**
     * 1启用 0停用
     */
    private Integer status;

    /**
     * 排序号
     */
    private Integer sortOrder;
}
