package com.wxl.backend.enums;

import lombok.Getter;

@Getter
public enum GlobalErrorCode {

    SUCCESS(20000, "操作成功", true),

    PARAM_ERROR(40000, "请求参数错误", false),
    UN_LOGIN_ERROR(40100, "用户未登录", false),
    UN_AUTH_ERROR(40101, "登录状态已失效", false),
    PAYMENT_REQUIRED(40200, "需要付费", false),
    FORBIDDEN_ERROR(40300, "无权限访问该资源", false),
    NO_AUTH_ERROR(40301, "无权限操作", false),
    ACCOUNT_LOCKED(40302, "账号已被锁定，请稍后再试", false),
    NOT_FOUND_ERROR(40400, "请求资源不存在", false),
    DATA_NOT_FOUND_ERROR(40401, "数据不存在", false),
    METHOD_NOT_ALLOWED(40500, "请求方法不支持", false),
    REPEAT_SUBMIT_ERROR(40900, "请勿重复提交", false),
    DICT_CODE_EXIST(40901, "字典编码已存在", false),
    CONFIG_KEY_EXIST(40902, "配置键已存在", false),
    ROLE_CODE_EXIST(40903, "角色编码已存在", false),
    PERM_CODE_EXIST(40904, "权限编码已存在", false),
    SENSITIVE_WORD_EXIST(40905, "敏感词已存在", false),
    CONFIG_READ_ONLY(40906, "该配置为只读，不可修改", false),
    SENSITIVE_WORD_BLOCKED(42200, "内容包含敏感词，请修改后重试", false),
    EMAIL_FORMAT_ERROR(42201, "邮箱格式错误", false),
    PHONE_FORMAT_ERROR(42202, "手机号格式错误", false),
    LIMIT_ERROR(42900, "请求过于频繁，请稍后再试", false),

    SYSTEM_ERROR(50000, "系统内部异常，请联系管理员", false),
    BUSINESS_ERROR(50001, "业务处理失败", false),
    SMS_SEND_ERROR(50002, "短信发送失败", false);

    private final int code;
    private final String message;
    private final Boolean success;

    GlobalErrorCode(int code, String message, Boolean success) {
        this.code = code;
        this.message = message;
        this.success = success;
    }
}
