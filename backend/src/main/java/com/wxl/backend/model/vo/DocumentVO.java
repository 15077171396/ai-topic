package com.wxl.backend.model.vo;

import lombok.Data;

import java.io.Serializable;
import java.time.LocalDateTime;

/**
 * 文档详情 VO
 */
@Data
public class DocumentVO implements Serializable {

    private Long id;
    private Long studentId;
    private String studentName;
    private Long teacherId;
    private String teacherName;
    private Long topicId;
    private String topicTitle;
    private String type;
    private Integer docVersion;
    private String fileUrl;
    private String fileName;
    private Long fileSize;
    private String status;
    private Integer isLocked;
    private LocalDateTime submitTime;
    private LocalDateTime approvalTime;
    private String comment;
    private Long parentId;
    /** 最后修改人角色：TEACHER/STUDENT（任务书场景区分待确认/待审核） */
    private String lastModifiedBy;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;
}
