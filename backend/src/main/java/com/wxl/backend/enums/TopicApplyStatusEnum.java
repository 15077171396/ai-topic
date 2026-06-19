package com.wxl.backend.enums;

import lombok.Getter;

/**
 * 选题申请状态枚举
 */
@Getter
public enum TopicApplyStatusEnum {

    PENDING("PENDING", "待导师审核"),
    APPROVED("APPROVED", "已通过"),
    REJECTED("REJECTED", "已驳回"),
    CANCELLED("CANCELLED", "已撤回"),
    TIMEOUT_REJECTED("TIMEOUT_REJECTED", "超时自动驳回");

    private final String code;
    private final String desc;

    TopicApplyStatusEnum(String code, String desc) {
        this.code = code;
        this.desc = desc;
    }

    public static TopicApplyStatusEnum of(String code) {
        if (code == null) {
            return null;
        }
        for (TopicApplyStatusEnum status : values()) {
            if (status.code.equals(code)) {
                return status;
            }
        }
        return null;
    }
}
