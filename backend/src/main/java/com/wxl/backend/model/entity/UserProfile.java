package com.wxl.backend.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * 用户扩展属性表
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("user_profile")
public class UserProfile extends BaseEntity {

    private Long userId;

    /**
     * 属性键（如：student_no, title, grade）
     */
    private String attrKey;

    /**
     * 属性值
     */
    private String attrValue;
}
