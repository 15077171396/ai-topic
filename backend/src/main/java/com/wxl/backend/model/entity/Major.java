package com.wxl.backend.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * 专业表
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("major")
public class Major extends BaseEntity {

    /**
     * 所属院系 ID
     */
    private Long deptId;

    /**
     * 专业编码
     */
    private String code;

    /**
     * 专业名称
     */
    private String name;

    /**
     * 1启用 0停用
     */
    private Integer status;

    /**
     * 排序号
     */
    private Integer sortOrder;
}
