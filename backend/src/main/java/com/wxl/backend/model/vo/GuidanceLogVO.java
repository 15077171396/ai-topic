package com.wxl.backend.model.vo;

import lombok.Data;

import java.io.Serializable;
import java.time.LocalDateTime;

/**
 * 师生指导日志 VO
 */
@Data
public class GuidanceLogVO implements Serializable {

    private Long id;
    private Long docId;
    private Long studentId;
    private String studentName;
    private Long teacherId;
    private String teacherName;
    private String docType;
    private Integer docVersion;
    private Long operatorId;
    private String operatorName;
    private String operatorRole;
    private String action;
    private String comment;
    private String fileUrl;
    private String fileName;
    private LocalDateTime createTime;
}
