package com.wxl.backend.enums;

import lombok.Getter;

/**
 * 课题状态枚举
 */
@Getter
public enum TopicStatusEnum {

    DRAFT("DRAFT", "草稿"),
    PENDING_REVIEW("PENDING_REVIEW", "待专业审核"),
    APPROVED("APPROVED", "已入库/可选"),
    REJECTED("REJECTED", "已驳回"),
    FULL("FULL", "名额已满");

    private final String code;
    private final String desc;

    TopicStatusEnum(String code, String desc) {
        this.code = code;
        this.desc = desc;
    }

    public static TopicStatusEnum of(String code) {
        if (code == null) {
            return null;
        }
        for (TopicStatusEnum status : values()) {
            if (status.code.equals(code)) {
                return status;
            }
        }
        return null;
    }
}
