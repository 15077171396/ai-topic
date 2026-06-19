package com.wxl.backend.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * 师生指导日志表
 * <p>
 * 记录师生围绕文档的所有交互历史（提交、批阅、退回、定稿、解锁、任务书下达/修改等），
 * 形成完整的指导过程时间线，满足过程监管与抽检审计要求。
 * </p>
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("guidance_log")
public class GuidanceLog extends BaseEntity {

    /** 关联文档ID */
    private Long docId;

    /** 学生ID */
    private Long studentId;

    /** 导师ID */
    private Long teacherId;

    /** 文档类型：TASK_BOOK/PROPOSAL/MIDTERM/FINAL */
    private String docType;

    /** 文档版本号 */
    private Integer docVersion;

    /** 操作人ID */
    private Long operatorId;

    /** 操作人角色：STUDENT/TEACHER/SECRETARY */
    private String operatorRole;

    /** 操作类型（见 GuidanceActionEnum） */
    private String action;

    /** 批阅意见/修改说明/退回理由 */
    private String comment;

    /** 文件URL（如该操作涉及文件变更） */
    private String fileUrl;

    /** 文件名 */
    private String fileName;
}
