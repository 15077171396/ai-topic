package com.wxl.backend.enums;

import lombok.Getter;

/**
 * 文档类型枚举
 */
@Getter
public enum DocumentTypeEnum {

    TASK_BOOK("TASK_BOOK", "任务书"),
    PROPOSAL("PROPOSAL", "开题报告"),
    MIDTERM("MIDTERM", "中期报告"),
    FINAL("FINAL", "毕业论文");

    private final String code;
    private final String desc;

    DocumentTypeEnum(String code, String desc) {
        this.code = code;
        this.desc = desc;
    }

    public static DocumentTypeEnum of(String code) {
        if (code == null) {
            return null;
        }
        for (DocumentTypeEnum type : values()) {
            if (type.code.equals(code)) {
                return type;
            }
        }
        return null;
    }
}
