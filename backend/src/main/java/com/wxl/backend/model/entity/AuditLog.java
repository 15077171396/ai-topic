package com.wxl.backend.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * 操作审计日志表
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("audit_log")
public class AuditLog extends BaseEntity {

    /** 操作人ID */
    private Long operatorId;

    /** 操作人姓名 */
    private String operatorName;

    /** 操作动作 */
    private String action;

    /** 所属模块 */
    private String module;

    /** 客户端IP */
    private String ip;

    /** 浏览器UA */
    private String userAgent;

    /** 请求URL */
    private String requestUrl;

    /** HTTP方法 */
    private String method;

    /** 请求参数（JSON字符串） */
    private String params;

    /** 操作前数据快照（JSON字符串） */
    private String beforeSnapshot;

    /** 操作后数据快照（JSON字符串） */
    private String afterSnapshot;

    /** 变更摘要 */
    private String diffText;

    /** 接口耗时（毫秒） */
    private Long costTime;

    /** 状态 1成功 0失败 */
    private Integer status;
}
