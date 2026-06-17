package com.wxl.backend.enums;

import lombok.Getter;

/**
 * 权限资源类型枚举
 * 1菜单 2按钮 3API接口
 */
@Getter
public enum PermissionTypeEnum {

    MENU(1, "菜单"),
    BUTTON(2, "按钮"),
    API(3, "API接口");

    private final int code;
    private final String desc;

    PermissionTypeEnum(int code, String desc) {
        this.code = code;
        this.desc = desc;
    }

    public static PermissionTypeEnum of(Integer code) {
        if (code == null) {
            return null;
        }
        for (PermissionTypeEnum type : values()) {
            if (type.code == code) {
                return type;
            }
        }
        return null;
    }
}
