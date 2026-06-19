package com.wxl.backend.annotation;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * 审计日志注解
 * 标注在 Service 方法上，由 AOP 切面拦截记录操作前后 JSON 快照
 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface AuditLog {

    /**
     * 模块名称（如：选题管理、课题管理）
     */
    String module() default "";

    /**
     * 操作动作（如：学生申请选题、导师审核通过）
     */
    String action() default "";
}
