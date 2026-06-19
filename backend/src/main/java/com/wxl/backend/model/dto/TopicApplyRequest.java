package com.wxl.backend.model.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 选题申请请求
 */
@Data
public class TopicApplyRequest {

    @NotNull(message = "课题ID不能为空")
    private Long topicId;
}
