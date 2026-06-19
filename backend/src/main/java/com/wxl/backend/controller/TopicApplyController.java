package com.wxl.backend.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.wxl.backend.model.dto.TopicApplyBatchReviewRequest;
import com.wxl.backend.model.dto.TopicApplyRequest;
import com.wxl.backend.model.dto.TopicApplyReviewRequest;
import com.wxl.backend.model.dto.TopicCancelApplyRequest;
import com.wxl.backend.model.vo.TopicApplyPageQuery;
import com.wxl.backend.model.vo.TopicApplyPageVO;
import com.wxl.backend.service.TopicApplyService;
import com.wxl.backend.utils.ResultUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.annotation.Resource;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 选题申请控制器
 */
@RestController
@RequestMapping("/topicApply")
@Tag(name = "选题管理", description = "学生选题申请、撤回、导师审核、批量审核、查询")
public class TopicApplyController {

    @Resource
    private TopicApplyService topicApplyService;

    @PostMapping("/apply")
    @Operation(summary = "学生申请选题")
    @SaCheckPermission("topicApply:apply")
    public ResultUtils<Long> apply(@Valid @RequestBody TopicApplyRequest request) {
        return ResultUtils.success(topicApplyService.applyTopic(request));
    }

    @PutMapping("/cancel")
    @Operation(summary = "撤回选题申请")
    @SaCheckPermission("topicApply:cancel")
    public ResultUtils<Void> cancel(@Valid @RequestBody TopicCancelApplyRequest request) {
        topicApplyService.cancelApply(request);
        return ResultUtils.success();
    }

    @PutMapping("/review")
    @Operation(summary = "导师审核选题申请")
    @SaCheckPermission("topicApply:approve")
    public ResultUtils<Void> review(@Valid @RequestBody TopicApplyReviewRequest request) {
        topicApplyService.reviewApply(request);
        return ResultUtils.success();
    }

    @PutMapping("/batchReview")
    @Operation(summary = "批量审核选题申请")
    @SaCheckPermission("topicApply:batchApprove")
    public ResultUtils<List<Long>> batchReview(@Valid @RequestBody TopicApplyBatchReviewRequest request) {
        return ResultUtils.success(topicApplyService.batchReviewApply(request));
    }

    @GetMapping("/page")
    @Operation(summary = "分页查询选题申请")
    public ResultUtils<IPage<TopicApplyPageVO>> page(TopicApplyPageQuery query) {
        return ResultUtils.success(topicApplyService.getApplyPage(query));
    }

    @GetMapping("/myApplies")
    @Operation(summary = "查询本人选题申请")
    public ResultUtils<IPage<TopicApplyPageVO>> myApplies() {
        return ResultUtils.success(topicApplyService.getMyApplies());
    }
}
