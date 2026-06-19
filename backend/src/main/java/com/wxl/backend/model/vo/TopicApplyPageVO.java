package com.wxl.backend.model.vo;

import lombok.Data;

import java.io.Serializable;
import java.time.LocalDateTime;

/**
 * 选题申请分页 VO
 */
@Data
public class TopicApplyPageVO implements Serializable {

    private Long id;
    private Long studentId;
    private String studentName;
    private Long topicId;
    private String topicTitle;
    private Long teacherId;
    private String teacherName;
    private String status;
    private LocalDateTime applyTime;
    private String rejectReason;
    private Integer version;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;
}
