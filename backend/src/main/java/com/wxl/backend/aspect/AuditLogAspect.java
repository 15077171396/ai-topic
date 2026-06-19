package com.wxl.backend.aspect;

import cn.dev33.satoken.stp.StpUtil;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.wxl.backend.annotation.AuditLog;
import com.wxl.backend.mapper.AuditLogMapper;
import com.wxl.backend.mapper.UserMapper;
import com.wxl.backend.model.entity.User;
import com.wxl.backend.utils.IpUtils;
import jakarta.annotation.Resource;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * 审计日志切面
 * 拦截 @AuditLog 标注的方法，记录操作前后 JSON 快照，异步写入 audit_log 表
 */
@Slf4j
@Aspect
@Component
public class AuditLogAspect {

    @Resource
    private AuditLogMapper auditLogMapper;

    @Resource
    private UserMapper userMapper;

    @Resource
    private ObjectMapper objectMapper;

    /**
     * 审计日志异步写入线程池
     * 使用固定线程池避免阻塞业务线程，同时避免引入 @EnableAsync 配置
     */
    private final ExecutorService auditExecutor = Executors.newFixedThreadPool(2);

    @Around("@annotation(auditLog)")
    public Object around(ProceedingJoinPoint joinPoint, AuditLog auditLog) throws Throwable {
        long startTime = System.currentTimeMillis();
        Object result = null;
        boolean success = true;
        Exception exception = null;

        try {
            // 执行前捕获参数作为 before 快照
            result = joinPoint.proceed();
            return result;
        } catch (Exception e) {
            success = false;
            exception = e;
            throw e;
        } finally {
            long costTime = System.currentTimeMillis() - startTime;
            try {
                // 异步记录审计日志，避免影响业务流程
                final Object finalResult = result;
                final boolean finalSuccess = success;
                final String paramsJson = serializeArgs(joinPoint.getArgs());
                final String resultJson = finalSuccess
                        ? serializeResult(finalResult)
                        : (exception != null ? exception.getMessage() : null);

                auditExecutor.submit(() -> {
                    saveAuditLog(joinPoint, auditLog, paramsJson, resultJson, costTime, finalSuccess);
                });
            } catch (Exception e) {
                log.error("记录审计日志失败", e);
            }
        }
    }

    /**
     * 保存审计日志
     */
    private void saveAuditLog(ProceedingJoinPoint joinPoint, AuditLog auditLog,
                              String paramsJson, String resultJson, long costTime, boolean success) {
        try {
            com.wxl.backend.model.entity.AuditLog logEntity = new com.wxl.backend.model.entity.AuditLog();
            logEntity.setModule(auditLog.module());
            logEntity.setAction(auditLog.action());
            logEntity.setCostTime(costTime);
            logEntity.setStatus(success ? 1 : 0);
            logEntity.setParams(paramsJson);
            // before_snapshot 记录操作前数据快照（此处使用方法参数作为操作输入快照，
            // 对于更新/删除类操作，方法参数中通常包含实体ID和变更字段，可作为操作前状态参考）
            logEntity.setBeforeSnapshot(paramsJson);
            logEntity.setAfterSnapshot(resultJson);

            // 操作人信息（从 Sa-Token 获取）
            if (StpUtil.isLogin()) {
                Long userId = StpUtil.getLoginIdAsLong();
                logEntity.setOperatorId(userId);
                User user = userMapper.selectById(userId);
                if (user != null) {
                    logEntity.setOperatorName(user.getRealName());
                }
            }

            // 请求信息（从 RequestContextHolder 获取）
            ServletRequestAttributes attributes =
                    (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attributes != null) {
                HttpServletRequest request = attributes.getRequest();
                logEntity.setIp(IpUtils.getIpAddress());
                logEntity.setUserAgent(request.getHeader("User-Agent"));
                logEntity.setRequestUrl(request.getRequestURI());
                logEntity.setMethod(request.getMethod());
            }

            auditLogMapper.insert(logEntity);
        } catch (Exception e) {
            log.error("保存审计日志失败", e);
        }
    }

    /**
     * 序列化方法参数为 JSON
     */
    private String serializeArgs(Object[] args) {
        try {
            if (args == null || args.length == 0) {
                return null;
            }
            // 简化处理：直接序列化参数数组
            return objectMapper.writeValueAsString(args);
        } catch (Exception e) {
            log.warn("序列化参数失败", e);
            return null;
        }
    }

    /**
     * 序列化返回值为 JSON
     */
    private String serializeResult(Object result) {
        try {
            if (result == null) {
                return null;
            }
            return objectMapper.writeValueAsString(result);
        } catch (Exception e) {
            log.warn("序列化返回值失败", e);
            return null;
        }
    }
}
