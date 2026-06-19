package com.wxl.backend.service;

import com.wxl.backend.mapper.TopicMapper;
import com.wxl.backend.model.entity.Topic;
import jakarta.annotation.Resource;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

/**
 * 相似度检测服务
 * 当前实现：使用 MySQL FULLTEXT 索引检索相似课题
 * 后续实现：可接入 Elasticsearch 进行更精准的相似度检测
 */
@Slf4j
@Service
public class SimilarityService {

    @Resource
    private TopicMapper topicMapper;

    /**
     * 检测课题相似度
     * @param title 课题标题
     * @param description 课题描述
     * @return 相似度百分比（0-100），0表示无相似课题
     */
    public BigDecimal checkSimilarity(String title, String description) {
        // 使用 FULLTEXT 检索相似课题
        List<Topic> similarTopics = topicMapper.selectSimilarTopics(title, description, 5);

        if (similarTopics == null || similarTopics.isEmpty()) {
            log.info("[相似度检测] 标题={}, 未找到相似课题", title);
            return BigDecimal.ZERO;
        }

        // 简化计算：根据相似课题数量估算相似度
        // 实际生产环境应使用更精确的算法（如余弦相似度、Jaccard相似度）
        int count = similarTopics.size();
        BigDecimal similarity = BigDecimal.valueOf(Math.min(count * 20, 100));

        log.info("[相似度检测] 标题={}, 找到{}个相似课题, 估算相似度={}%", title, count, similarity);
        return similarity;
    }

    /**
     * 检测课题相似度并判断是否超过阈值
     * @param title 课题标题
     * @param description 课题描述
     * @param threshold 相似度阈值（百分比）
     * @return 是否超过阈值
     */
    public boolean isSimilarityExceeded(String title, String description, BigDecimal threshold) {
        BigDecimal similarity = checkSimilarity(title, description);
        return similarity.compareTo(threshold) >= 0;
    }
}
