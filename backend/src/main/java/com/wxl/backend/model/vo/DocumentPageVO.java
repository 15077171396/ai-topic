package com.wxl.backend.model.vo;

import lombok.Data;

import java.io.Serializable;
import java.time.LocalDateTime;

/**
 * 文档分页 VO
 */
@Data
public class DocumentPageVO implements Serializable {

    private Long id;
    private Long studentId;
    private String studentName;
    private Long teacherId;
    private String teacherName;
    private String type;
    private Integer docVersion;
    private String fileName;
    private Long fileSize;
    private String status;
    private Integer isLocked;
    private LocalDateTime submitTime;
    private LocalDateTime approvalTime;
    /** 最后修改人角色：TEACHER/STUDENT（区分导师下发待确认/学生上传待审核） */
    private String lastModifiedBy;
    private LocalDateTime createTime;
}
