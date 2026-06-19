package com.wxl.backend.model.vo;

import lombok.Data;

import java.io.Serializable;
import java.time.LocalDateTime;

/**
 * 师生绑定 VO
 */
@Data
public class TeacherStudentVO implements Serializable {

    /** 绑定记录ID */
    private Long id;

    /** 教师ID */
    private Long teacherId;

    /** 教师姓名 */
    private String teacherName;

    /** 学生ID */
    private Long studentId;

    /** 学生姓名 */
    private String studentName;

    /** 课题ID */
    private Long topicId;

    /** 课题名称 */
    private String topicTitle;

    /** 绑定时间 */
    private LocalDateTime bindTime;

    /** 状态：ACTIVE, CHANGED, GRADUATED */
    private String status;

    /** 创建时间 */
    private LocalDateTime createTime;
}
