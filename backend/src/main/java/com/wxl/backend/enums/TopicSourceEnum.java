package com.wxl.backend.enums;

import lombok.Getter;

/**
 * 课题来源枚举
 */
@Getter
public enum TopicSourceEnum {

    TEACHER("TEACHER", "教师申报"),
    STUDENT("STUDENT", "学生自主申报");

    private final String code;
    private final String desc;

    TopicSourceEnum(String code, String desc) {
        this.code = code;
        this.desc = desc;
    }

    public static TopicSourceEnum of(String code) {
        if (code == null) {
            return null;
        }
        for (TopicSourceEnum source : values()) {
            if (source.code.equals(code)) {
                return source;
            }
        }
        return null;
    }
}
