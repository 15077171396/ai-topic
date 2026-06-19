package com.wxl.backend.job;

import com.wxl.backend.service.TopicApplyService;
import jakarta.annotation.Resource;
import lombok.extern.slf4j.Slf4j;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 选题申请超时自动驳回定时任务
 * 每小时扫描一次超过 48 小时未处理的 PENDING 申请，自动驳回并释放逻辑锁定名额
 */
@Slf4j
@Component
public class TopicApplyTimeoutJob {

    @Resource
    private TopicApplyService topicApplyService;

    @Scheduled(fixedRate = 3600000)
    @SchedulerLock(name = "topicApplyTimeoutJob", lockAtMostFor = "PT5M", lockAtLeastFor = "PT1M")
    public void execute() {
        log.info("[定时任务] 开始执行选题申请超时自动驳回...");
        try {
            int count = topicApplyService.autoRejectTimeoutApply();
            log.info("[定时任务] 选题申请超时自动驳回完成，共处理 {} 条申请", count);
        } catch (Exception e) {
            log.error("[定时任务] 选题申请超时自动驳回执行失败", e);
        }
    }
}
