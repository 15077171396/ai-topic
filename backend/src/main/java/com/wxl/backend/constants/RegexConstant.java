package com.wxl.backend.constants;

/**
 * 正则表达式常量
 */
public class RegexConstant {

    private RegexConstant() {}

    /** 手机号正则 */
    public static final String PHONE = "^1[3-9]\\d{9}$";

    /** 邮箱正则 */
    public static final String EMAIL = "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(\\.[a-zA-Z0-9-]+)*\\.[a-zA-Z]{2,6}$";

    /** 用户名正则(4-20位字母数字下划线) */
    public static final String USERNAME = "^[a-zA-Z0-9]{4,20}$";

    /** 密码正则(6-20位，至少包含大写字母、小写字母、*-+.符号、数字中的两种) */
    public static final String PASSWORD = "^(?=.*[A-Za-z0-9*-+.]{6,20})(?!^[A-Z]+$)(?!^[a-z]+$)(?!^[0-9]+$)(?!^[*-+.]+$)[A-Za-z0-9*-+.]{6,20}$";

    /** 中文姓名正则 */
    public static final String CHINESE_NAME = "^[\\u4e00-\\u9fa5]{2,10}$";

    /** 身份证号正则(简单版) */
    public static final String ID_CARD = "^[1-9]\\d{5}(18|19|20)\\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\\d|3[01])\\d{3}[0-9Xx]$";


}
