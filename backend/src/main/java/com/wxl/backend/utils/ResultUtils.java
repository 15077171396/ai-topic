package com.wxl.backend.utils;
import com.wxl.backend.enums.GlobalErrorCode;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.io.Serializable;

/**
 * 统一API响应结果封装类
 * 格式：{success: true/false, code: 状态码, message: "提示信息", data: 业务数据}
 */
@Data
public class ResultUtils<T> implements Serializable {


    @Schema(description = "操作是否成功（true:成功，false:失败）")
    private Boolean success;

    @Schema(description = "状态码")
    private int code;

    @Schema(description = "提示信息")
    private String message;

    @Schema(description = "业务数据")
    private T data;

    /**
     * 私有构造函数，强制通过静态方法创建实例
     */
    private ResultUtils() {}

    /**
     * 核心构建方法（通过枚举构建）
     * @param globalErrorCode 全局错误码枚举（包含code、message、success）
     * @param data      业务数据
     * @param customMsg 自定义消息（覆盖枚举默认消息）
     * @return 响应结果对象
     */
    private static <T> ResultUtils<T> build(GlobalErrorCode globalErrorCode, T data, String customMsg) {
        ResultUtils<T> resultUtils = new ResultUtils<>();
        resultUtils.success = globalErrorCode.getSuccess();
        resultUtils.code = globalErrorCode.getCode();
        resultUtils.message = customMsg != null ? customMsg : globalErrorCode.getMessage();
        resultUtils.data = data;
        return resultUtils;
    }

    // ================== 成功响应 ==================

    /**
     * 成功响应（带业务数据）
     * @param data 业务数据
     * @return 成功结果
     */
    public static <T> ResultUtils<T> success(T data) {
        return build(GlobalErrorCode.SUCCESS, data, null);
    }

    /**
     * 成功响应（无业务数据）
     * @return 成功结果
     */
    public static <T> ResultUtils<T> success() {
        return success(null);
    }

    /**
     * 成功响应（自定义消息+数据）
     * @param message 自定义成功消息
     * @param data    业务数据
     * @return 成功结果
     */
    public static <T> ResultUtils<T> success(String message, T data) {
        return build(GlobalErrorCode.SUCCESS, data, message);
    }

    // ================== 失败响应 ==================

    /**
     * 失败响应（使用指定错误码枚举）
     * @param globalErrorCode 错误码枚举
     * @return 失败结果
     */
    public static <T> ResultUtils<T> error(GlobalErrorCode globalErrorCode) {
        return build(globalErrorCode, null, null);
    }

    /**
     * 失败响应（指定错误码枚举+自定义消息）
     * @param globalErrorCode 错误码枚举（指定code和success）
     * @param message   自定义错误消息
     * @return 失败结果
     */
    public static <T> ResultUtils<T> error(GlobalErrorCode globalErrorCode, String message) {
        return build(globalErrorCode, null, message);
    }

    /**
     * 失败响应（默认服务器错误）
     * @return 失败结果（默认500错误）
     */
    public static <T> ResultUtils<T> error() {
        return error(GlobalErrorCode.SYSTEM_ERROR);
    }

    /**
     * 失败响应（自定义错误码和消息）
     * @param code    错误码
     * @param message 错误消息
     * @return 失败结果
     */
    public static <T> ResultUtils<T> error(int code, String message) {
        ResultUtils<T> resultUtils = new ResultUtils<>();
        resultUtils.success = false;
        resultUtils.code = code;
        resultUtils.message = message;
        resultUtils.data = null;
        return resultUtils;
    }

    // ================== 其他工具方法 ==================

    /**
     * 根据布尔值返回成功/失败结果
     * @param flag 操作结果（true:成功，false:失败）
     * @return 对应结果
     */
    public static <T> ResultUtils<T> handle(Boolean flag) {
        return flag ? success() : error();
    }

    /**
     * 根据布尔值返回成功/失败结果（带数据）
     * @param flag  操作结果（true:成功，false:失败）
     * @param data  成功时的业务数据
     * @param globalErrorCode 失败时的错误码
     * @return 对应结果
     */
    public static <T> ResultUtils<T> handle(Boolean flag, T data, GlobalErrorCode globalErrorCode) {
        return flag ? success(data) : error(globalErrorCode);
    }

    // ================== 链式调用 ==================

    /**
     * 链式设置状态码
     */
    public ResultUtils<T> code(int code) {
        this.code = code;
        return this;
    }

    /**
     * 链式设置消息
     */
    public ResultUtils<T> message(String message) {
        this.message = message;
        return this;
    }

    /**
     * 链式设置数据
     */
    public ResultUtils<T> data(T data) {
        this.data = data;
        return this;
    }
}