package com.wxl.backend.service;

import com.wxl.backend.model.entity.Topic;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

/**
 * AI 服务（预留）
 * 当前实现：返回默认分值
 * 后续实现：接入 DeepSeek API 进行课题质量评估
 */
@Slf4j
@Service
public class AiService {

    /**
     * 评估课题质量
     * @param topic 课题
     * @return 质量评分（0-100），当前返回默认值 75.00
     */
    public BigDecimal assessTopicQuality(Topic topic) {
        // TODO: 后续接入 DeepSeek API
        // 分析课题描述，输出创新性/难度分数
        log.info("[AI质量评估] 课题ID={}, 标题={}, 返回默认分值", topic.getId(), topic.getTitle());
        return new BigDecimal("75.00");
    }
}
