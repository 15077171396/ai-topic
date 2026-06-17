package com.wxl.backend.constants;

import java.util.regex.Pattern;

public class UserConstant {

    private UserConstant() {}

    public static final String USER_LOGIN_STATE = "user_login";

    public static final String DEFAULT_ROLE = "user";

    public static final String ADMIN_ROLE = "admin";

    public static final String AVATAR = "https://c-ssl.dtstatic.com/uploads/blog/202210/05/20221005143052_94ed5.thumb.400_0.jpeg";

    public static final String DEFAULT_BACKGROUND_IMAGE = "https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?w=1920&h=400&fit=crop";

    public static final Pattern PASSWORD_PATTERN = Pattern.compile("^(?=.*[A-Za-z])(?=.*\\d)[A-Za-z\\d]{8,20}$");

    public static final String PASSWORD_ERROR_MSG = "密码必须为8-20位，且包含字母和数字";

    public static boolean isValidPassword(String password) {
        return password != null && PASSWORD_PATTERN.matcher(password).matches();
    }
}
