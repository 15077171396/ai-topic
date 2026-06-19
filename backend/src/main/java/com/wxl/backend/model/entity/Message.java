package com.wxl.backend.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.time.LocalDateTime;

/**
 * 消息通知表
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("message")
public class Message extends BaseEntity {

    /** 发送者ID（0为系统） */
    private Long senderId;

    /** 接收者ID */
    private Long receiverId;

    /** 标题 */
    private String title;

    /** 内容 */
    private String content;

    /** 类型：SYSTEM, EMAIL, WECHAT, SMS */
    private String type;

    /** 实际发送渠道 */
    private String channel;

    /** 状态：UNREAD, READ, DELETED */
    private String status;

    /** 发送时间 */
    private LocalDateTime sendTime;

    /** 阅读时间 */
    private LocalDateTime readTime;
}
