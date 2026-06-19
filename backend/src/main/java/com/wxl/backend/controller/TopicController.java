package com.wxl.backend.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.wxl.backend.model.dto.*;
import com.wxl.backend.model.vo.TopicPageQuery;
import com.wxl.backend.model.vo.TopicPageVO;
import com.wxl.backend.model.vo.TopicVO;
import com.wxl.backend.service.TopicService;
import com.wxl.backend.utils.ResultUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.annotation.Resource;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

/**
 * 课题管理控制器
 */
@RestController
@RequestMapping("/topic")
@Tag(name = "课题管理", description = "课题申报、审核、查询、课题库浏览")
public class TopicController {

    @Resource
    private TopicService topicService;

    @PostMapping("/declare")
    @Operation(summary = "教师申报课题")
    @SaCheckPermission("topic:declare:submit")
    public ResultUtils<Long> declare(@Valid @RequestBody TopicDeclareRequest request) {
        return ResultUtils.success(topicService.declareTopic(request));
    }

    @PutMapping
    @Operation(summary = "编辑课题")
    @SaCheckPermission("topic:edit")
    public ResultUtils<Void> update(@Valid @RequestBody TopicUpdateRequest request) {
        topicService.updateTopic(request);
        return ResultUtils.success();
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "删除课题")
    @SaCheckPermission("topic:delete")
    public ResultUtils<Void> delete(@PathVariable Long id) {
        topicService.deleteTopic(id);
        return ResultUtils.success();
    }

    @PutMapping("/submit/{id}")
    @Operation(summary = "提交审核")
    @SaCheckPermission("topic:submit")
    public ResultUtils<Void> submitForReview(@PathVariable Long id, @RequestParam Integer version) {
        topicService.submitForReview(id, version);
        return ResultUtils.success();
    }

    @PutMapping("/review")
    @Operation(summary = "专业负责人审核课题")
    @SaCheckPermission("topic:review:approve")
    public ResultUtils<Void> review(@Valid @RequestBody TopicReviewRequest request) {
        topicService.reviewTopic(request);
        return ResultUtils.success();
    }

    @GetMapping("/page")
    @Operation(summary = "分页查询课题")
    public ResultUtils<IPage<TopicPageVO>> page(TopicPageQuery query) {
        return ResultUtils.success(topicService.getTopicPage(query));
    }

    @GetMapping("/library")
    @Operation(summary = "课题库浏览")
    @SaCheckPermission("topic:library:view")
    public ResultUtils<IPage<TopicPageVO>> library(TopicPageQuery query) {
        return ResultUtils.success(topicService.getTopicLibrary(query));
    }

    @GetMapping("/{id}")
    @Operation(summary = "课题详情")
    public ResultUtils<TopicVO> detail(@PathVariable Long id) {
        return ResultUtils.success(topicService.getTopicDetail(id));
    }
}
