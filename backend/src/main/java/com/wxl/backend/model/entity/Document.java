package com.wxl.backend.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.time.LocalDateTime;

/**
 * 文档表
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("document")
public class Document extends BaseEntity {

    /** 学生ID */
    private Long studentId;

    /** 当前负责导师ID */
    private Long teacherId;

    /** 文档类型：TASK_BOOK任务书, PROPOSAL开题报告, MIDTERM中期检查, FINAL最终论文 */
    private String type;

    /** 文档业务版本号 */
    private Integer docVersion;

    /** 文件存储URL */
    private String fileUrl;

    /** 文件名 */
    private String fileName;

    /** 文件大小（字节） */
    private Long fileSize;

    /** 状态：DRAFT草稿, SUBMITTED待批阅, APPROVED已通过, RETURNED退回修改, FINALIZED已定稿, UNLOCKED解锁修改中 */
    private String status;

    /** 是否锁定（0否，1是），导师定稿后锁定编辑权限 */
    private Integer isLocked;

    /** 提交时间 */
    private LocalDateTime submitTime;

    /** 批阅时间 */
    private LocalDateTime approvalTime;

    /** 导师批阅意见 */
    private String comment;

    /** 父文档ID（用于版本关联） */
    private Long parentId;

    /** 最后修改人角色：TEACHER导师下达/STUDENT学生修改上传，用于任务书区分待学生确认还是待导师审核 */
    private String lastModifiedBy;
}
