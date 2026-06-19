package com.wxl.backend.model.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.time.LocalDateTime;

/**
 * 选题申请表
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("topic_apply")
public class TopicApply extends BaseEntity {

    /** 学生ID */
    private Long studentId;

    /** 课题ID */
    private Long topicId;

    /** 状态：PENDING, APPROVED, REJECTED, CANCELLED, TIMEOUT_REJECTED */
    private String status;

    /** 申请时间 */
    private LocalDateTime applyTime;

    /** 驳回/撤回/超时原因 */
    private String rejectReason;
}
