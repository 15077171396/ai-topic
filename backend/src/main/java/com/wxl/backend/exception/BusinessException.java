package com.wxl.backend.exception;


import com.wxl.backend.enums.GlobalErrorCode;
import lombok.Getter;

/**
 * 业务异常类
 */
@Getter
public class BusinessException extends RuntimeException {

    /**
     * 错误码（业务自定义编码，对应 GlobalErrorCode 枚举）
     */
    private final int code;

    /**
     * 构造方法：通过错误码枚举创建异常（推荐使用）
     * 直接复用枚举中预设的 code 和 message，无需手动定义
     * @param globalErrorCode 错误码枚举
     */
    public BusinessException(GlobalErrorCode globalErrorCode) {
        super(globalErrorCode.getMessage());
        this.code = globalErrorCode.getCode();
    }

    /**
     * 构造方法：枚举 + 自定义动态消息
     * @param globalErrorCode 错误码枚举（指定固定 code）
     * @param message   自定义动态消息（覆盖枚举默认 message）
     */
    public BusinessException(GlobalErrorCode globalErrorCode, String message) {
        super(message);
        this.code = globalErrorCode.getCode();
    }

    /**
     * 构造方法：直接指定 code + message
     * @param code    自定义错误码
     * @param message 错误消息
     */
    public BusinessException(int code, String message) {
        super(message);
        this.code = code;
    }

}

