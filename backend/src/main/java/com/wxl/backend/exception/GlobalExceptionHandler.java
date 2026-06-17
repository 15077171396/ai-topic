package com.wxl.backend.exception;


import cn.dev33.satoken.exception.NotLoginException;
import cn.dev33.satoken.exception.NotPermissionException;
import cn.dev33.satoken.exception.NotRoleException;
import com.wxl.backend.enums.GlobalErrorCode;
import com.wxl.backend.utils.ResultUtils;
import io.swagger.v3.oas.annotations.Hidden;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.NoHandlerFoundException;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;

@RestControllerAdvice
@Hidden
@Slf4j
public class GlobalExceptionHandler {

    private Map<String, Object> getRequestContext(HttpServletRequest request) {
        Map<String, Object> context = new HashMap<>(4);
        if (request != null) {
            context.put("path", request.getRequestURI());
            context.put("method", request.getMethod());
            context.put("ip", request.getRemoteAddr());
        }
        context.put("timestamp", LocalDateTime.now());
        return context;
    }

    @ExceptionHandler(value = BusinessException.class)
    public ResultUtils<Object> handleBusinessException(BusinessException e, HttpServletRequest request) {
        log.warn("业务异常: [{}] {} | 上下文: {}", e.getCode(), e.getMessage(), getRequestContext(request));
        return ResultUtils.error(e.getCode(), e.getMessage());
    }

    /**
     * Sa-Token 未登录异常
     */
    @ExceptionHandler(value = NotLoginException.class)
    public ResultUtils<Object> handleNotLoginException(NotLoginException e, HttpServletRequest request) {
        log.warn("未登录: {} | 上下文: {}", e.getMessage(), getRequestContext(request));
        return ResultUtils.error(GlobalErrorCode.UN_LOGIN_ERROR);
    }

    /**
     * Sa-Token 无权限异常（缺少权限码）
     */
    @ExceptionHandler(value = NotPermissionException.class)
    public ResultUtils<Object> handleNotPermissionException(NotPermissionException e, HttpServletRequest request) {
        log.warn("无权限: 缺少权限码 {} | 上下文: {}", e.getMessage(), getRequestContext(request));
        return ResultUtils.error(GlobalErrorCode.NO_AUTH_ERROR);
    }

    /**
     * Sa-Token 无角色异常
     */
    @ExceptionHandler(value = NotRoleException.class)
    public ResultUtils<Object> handleNotRoleException(NotRoleException e, HttpServletRequest request) {
        log.warn("无角色: {} | 上下文: {}", e.getMessage(), getRequestContext(request));
        return ResultUtils.error(GlobalErrorCode.FORBIDDEN_ERROR);
    }

    @ExceptionHandler(value = MethodArgumentNotValidException.class)
    public ResultUtils<Object> handleValidException(MethodArgumentNotValidException e, HttpServletRequest request) {
        String message = e.getBindingResult().getFieldErrors().stream()
            .map(FieldError::getDefaultMessage)
            .collect(Collectors.joining(", "));
        log.warn("参数校验失败: {} | 上下文: {}", message, getRequestContext(request));
        return ResultUtils.error(GlobalErrorCode.PARAM_ERROR, "参数校验失败: " + message);
    }

    @ExceptionHandler(value = ConstraintViolationException.class)
    public ResultUtils<Object> handleConstraintViolationException(ConstraintViolationException e, HttpServletRequest request) {
        String message = e.getConstraintViolations().stream()
            .map(ConstraintViolation::getMessage)
            .collect(Collectors.joining(", "));
        log.warn("参数校验失败: {} | 上下文: {}", message, getRequestContext(request));
        return ResultUtils.error(GlobalErrorCode.PARAM_ERROR, "参数校验失败: " + message);
    }

    @ExceptionHandler(value = MissingServletRequestParameterException.class)
    public ResultUtils<Object> handleMissingParamException(MissingServletRequestParameterException e, HttpServletRequest request) {
        log.warn("缺少必要参数: {} | 上下文: {}", e.getMessage(), getRequestContext(request));
        return ResultUtils.error(GlobalErrorCode.PARAM_ERROR, "缺少必要参数: " + e.getParameterName());
    }


    @ExceptionHandler(value = HttpRequestMethodNotSupportedException.class)
    public ResultUtils<Object> handleMethodNotSupported(HttpRequestMethodNotSupportedException e, HttpServletRequest request) {
        log.warn("请求方法不支持: {} | 上下文: {}", e.getMessage(), getRequestContext(request));
        return ResultUtils.error(GlobalErrorCode.METHOD_NOT_ALLOWED);
    }

    @ExceptionHandler(value = NoHandlerFoundException.class)
    public ResultUtils<Object> handleNotFoundException(NoHandlerFoundException e, HttpServletRequest request) {
        log.warn("接口不存在: {} | 上下文: {}", e.getRequestURL(), getRequestContext(request));
        return ResultUtils.error(GlobalErrorCode.NOT_FOUND_ERROR);
    }

    @ExceptionHandler(value = IllegalArgumentException.class)
    public ResultUtils<Object> handleIllegalArgumentException(IllegalArgumentException e, HttpServletRequest request) {
        log.warn("非法参数: {} | 上下文: {}", e.getMessage(), getRequestContext(request));
        return ResultUtils.error(GlobalErrorCode.PARAM_ERROR);
    }

    @ExceptionHandler(value = Exception.class)
    public ResultUtils<Object> handleException(Exception e, HttpServletRequest request) {
        if (e instanceof IllegalStateException && e.getMessage() != null && e.getMessage().contains("Session was invalidated")) {
            log.debug("Session已失效: {}", request.getRequestURI());
            return ResultUtils.error(GlobalErrorCode.UN_LOGIN_ERROR);
        }
        log.error("未捕获异常: {} | 上下文: {}", e.getMessage(), getRequestContext(request), e);
        return ResultUtils.error(GlobalErrorCode.SYSTEM_ERROR);
    }
}
