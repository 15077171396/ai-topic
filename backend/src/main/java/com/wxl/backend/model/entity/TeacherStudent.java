package com.wxl.backend.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.time.LocalDateTime;

/**
 * 师生绑定表
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("teacher_student")
public class TeacherStudent extends BaseEntity {

    /** 教师ID */
    private Long teacherId;

    /** 学生ID */
    private Long studentId;

    /** 最终确定的课题ID */
    private Long topicId;

    /** 绑定时间 */
    private LocalDateTime bindTime;

    /** 状态：ACTIVE, CHANGED, GRADUATED */
    private String status;
}
