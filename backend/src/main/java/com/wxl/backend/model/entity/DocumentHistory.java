package com.wxl.backend.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.time.LocalDateTime;

/**
 * 文档历史版本快照表
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("document_history")
public class DocumentHistory extends BaseEntity {

    /** 文档主表ID */
    private Long docId;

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

    /** 提交时间 */
    private LocalDateTime submitTime;
}
