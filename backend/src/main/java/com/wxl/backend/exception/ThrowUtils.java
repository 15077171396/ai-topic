package com.wxl.backend.exception;


import com.wxl.backend.enums.GlobalErrorCode;

/**
 * 异常工具类
 */
public class ThrowUtils {

    /**
     * 抛出异常（根据条件判断是否抛出）
     *
     * @param condition 条件表达式（如：user == null）
     * @param runtimeException 运行时异常
     */
    public static void throwIf(Boolean condition, RuntimeException runtimeException) {
        if (condition) {
            throw runtimeException;
        }
    }

    /**
     * 抛出业务异常（根据条件判断是否抛出）
     *
     * @param condition 条件表达式（如：user == null）
     * @param globalErrorCode 错误码枚举
     */
    public static void throwIf(Boolean condition, GlobalErrorCode globalErrorCode) {
        if (condition) {
            throw new BusinessException(globalErrorCode);
        }
    }

    /**
     * 抛出业务异常（根据条件判断是否抛出）
     *
     * @param condition 条件表达式（如：user == null）
     * @param globalErrorCode 错误码枚举
     * @param message   自定义动态消息（覆盖枚举默认 message）
     */
    public static void throwIf(Boolean condition, GlobalErrorCode globalErrorCode, String message) {
        if (condition) {
            throw new BusinessException(globalErrorCode, message);
        }
    }

    /**
     * 抛出业务异常（根据条件判断是否抛出）
     *
     * @param condition 条件表达式（如：user == null）
     * @param code      自定义错误码
     * @param message   错误消息
     */
    public static void throwIf(Boolean condition, int code, String message) {
        if (condition) {
            throw new BusinessException(code, message);
        }
    }

}
