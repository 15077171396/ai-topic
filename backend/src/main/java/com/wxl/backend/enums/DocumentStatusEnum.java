package com.wxl.backend.enums;

import lombok.Getter;

/**
 * 文档状态枚举
 */
@Getter
public enum DocumentStatusEnum {

    DRAFT("DRAFT", "草稿"),
    SUBMITTED("SUBMITTED", "待批阅"),
    APPROVED("APPROVED", "已通过"),
    RETURNED("RETURNED", "退回修改"),
    FINALIZED("FINALIZED", "已定稿"),
    UNLOCKED("UNLOCKED", "解锁修改中");

    private final String code;
    private final String desc;

    DocumentStatusEnum(String code, String desc) {
        this.code = code;
        this.desc = desc;
    }

    public static DocumentStatusEnum of(String code) {
        if (code == null) {
            return null;
        }
        for (DocumentStatusEnum status : values()) {
            if (status.code.equals(code)) {
                return status;
            }
        }
        return null;
    }
}
