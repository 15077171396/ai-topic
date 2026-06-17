package com.wxl.backend.enums;

import lombok.Getter;

/**
 * 数据范围类型枚举
 * 与 role.data_scope_type 字段对应
 */
@Getter
public enum DataScopeTypeEnum {

    ALL("ALL", "全校"),
    DEPT("DEPT", "本院系"),
    MAJOR("MAJOR", "本专业"),
    SELF("SELF", "仅本人"),
    ADVISOR_STUDENT("ADVISOR_STUDENT", "指导的学生"),
    ASSIGNED("ASSIGNED", "被分配的盲评任务"),
    CUSTOM("CUSTOM", "自定义");

    private final String code;
    private final String desc;

    DataScopeTypeEnum(String code, String desc) {
        this.code = code;
        this.desc = desc;
    }

    public static DataScopeTypeEnum of(String code) {
        if (code == null) {
            return null;
        }
        for (DataScopeTypeEnum scope : values()) {
            if (scope.code.equals(code)) {
                return scope;
            }
        }
        return null;
    }
}
