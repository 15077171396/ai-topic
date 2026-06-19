package com.wxl.backend.enums;

import lombok.Getter;

/**
 * 消息类型枚举
 */
@Getter
public enum MessageTypeEnum {

    SYSTEM("SYSTEM", "站内信"),
    EMAIL("EMAIL", "邮件"),
    WECHAT("WECHAT", "企业微信"),
    SMS("SMS", "短信");

    private final String code;
    private final String desc;

    MessageTypeEnum(String code, String desc) {
        this.code = code;
        this.desc = desc;
    }

    public static MessageTypeEnum of(String code) {
        if (code == null) {
            return null;
        }
        for (MessageTypeEnum type : values()) {
            if (type.code.equals(code)) {
                return type;
            }
        }
        return null;
    }
}
