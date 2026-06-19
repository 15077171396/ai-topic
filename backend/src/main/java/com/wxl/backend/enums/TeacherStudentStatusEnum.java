package com.wxl.backend.enums;

import lombok.Getter;

/**
 * 师生绑定状态枚举
 */
@Getter
public enum TeacherStudentStatusEnum {

    ACTIVE("ACTIVE", "有效绑定"),
    CHANGED("CHANGED", "已换导师"),
    GRADUATED("GRADUATED", "已毕业");

    private final String code;
    private final String desc;

    TeacherStudentStatusEnum(String code, String desc) {
        this.code = code;
        this.desc = desc;
    }

    public static TeacherStudentStatusEnum of(String code) {
        if (code == null) {
            return null;
        }
        for (TeacherStudentStatusEnum status : values()) {
            if (status.code.equals(code)) {
                return status;
            }
        }
        return null;
    }
}
