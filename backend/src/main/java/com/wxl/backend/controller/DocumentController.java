package com.wxl.backend.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import cn.dev33.satoken.annotation.SaMode;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.wxl.backend.model.dto.DocumentCancelRequest;
import com.wxl.backend.model.dto.DocumentIssueRequest;
import com.wxl.backend.model.dto.DocumentReviewRequest;
import com.wxl.backend.model.dto.DocumentUploadRequest;
import com.wxl.backend.model.dto.ForceUnlockRequest;
import com.wxl.backend.model.dto.TaskBookConfirmRequest;
import com.wxl.backend.model.dto.UnlockApplyRequest;
import com.wxl.backend.model.dto.UnlockApproveRequest;
import com.wxl.backend.model.dto.UrgeRequest;
import com.wxl.backend.model.entity.DocumentHistory;
import com.wxl.backend.model.vo.DocumentPageQuery;
import com.wxl.backend.model.vo.DocumentPageVO;
import com.wxl.backend.model.vo.DocumentVO;
import com.wxl.backend.service.DocumentService;
import com.wxl.backend.utils.ResultUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.annotation.Resource;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * 文档管理控制器
 * <p>
 * 统一流程（所有文档类型）：
 * <ol>
 *   <li>导师下发模板 → /document/issue</li>
 *   <li>学生编写上传 → /document/upload</li>
 *   <li>导师审核 → /document/review（通过/退回）</li>
 *   <li>退回后学生再次上传，循环直到通过</li>
 *   <li>导师撤回下发 → /document/withdraw</li>
 *   <li>学生撤回上传 → /document/cancel</li>
 * </ol>
 * 任务书特殊：学生可确认签收 → /document/taskbook/confirm
 * 最终论文特殊：导师定稿 → /document/finalize；解锁流程 → /document/unlock/*
 * </p>
 */
@RestController
@RequestMapping("/document")
@Tag(name = "文档管理", description = "导师下发→学生上传→导师审核的统一文档流程，支持任务书/开题/中期/终稿")
public class DocumentController {

    @Resource
    private DocumentService documentService;

    @PostMapping("/issue")
    @Operation(summary = "导师下发文档（通用，支持所有类型）")
    @SaCheckPermission(value = {
            "document:taskbook:issue",
            "document:proposal:issue",
            "document:midterm:issue",
            "document:final:issue"
    }, mode = SaMode.OR)
    public ResultUtils<Long> issue(@Valid DocumentIssueRequest request,
                                   @RequestParam(value = "file", required = false) MultipartFile file) {
        return ResultUtils.success(documentService.issueDocument(request, file));
    }

    @PutMapping("/withdraw")
    @Operation(summary = "导师撤回下发文档")
    @SaCheckPermission(value = {
            "document:taskbook:withdraw",
            "document:proposal:issue",
            "document:midterm:issue",
            "document:final:issue"
    }, mode = SaMode.OR)
    public ResultUtils<Void> withdraw(@RequestParam Long documentId) {
        documentService.withdrawDocument(documentId);
        return ResultUtils.success();
    }

    @PostMapping("/upload")
    @Operation(summary = "学生上传文档（基于导师下发的模板编写后上传）")
    @SaCheckPermission(value = {
            "document:taskbook:upload",
            "document:proposal:upload",
            "document:midterm:upload",
            "document:final:upload"
    }, mode = SaMode.OR)
    public ResultUtils<Void> upload(@Valid DocumentUploadRequest request,
                                    @RequestParam("file") MultipartFile file) {
        documentService.studentUploadDocument(request, file);
        return ResultUtils.success();
    }

    @PutMapping("/cancel")
    @Operation(summary = "学生撤回上传（导师审核前）")
    @SaCheckPermission(value = {
            "document:proposal:withdraw",
            "document:taskbook:upload",
            "document:midterm:upload",
            "document:final:upload"
    }, mode = SaMode.OR)
    public ResultUtils<Void> cancel(@Valid @RequestBody DocumentCancelRequest request) {
        documentService.cancelUpload(request);
        return ResultUtils.success();
    }

    @PutMapping("/review")
    @Operation(summary = "导师审核文档（通用，支持所有类型）")
    @SaCheckPermission(value = {
            "document:taskbook:review",
            "document:proposal:review",
            "document:midterm:review"
    }, mode = SaMode.OR)
    public ResultUtils<Void> review(@Valid @RequestBody DocumentReviewRequest request) {
        documentService.reviewDocument(request);
        return ResultUtils.success();
    }

    @PutMapping("/taskbook/confirm")
    @Operation(summary = "学生确认任务书签收")
    @SaCheckPermission("document:taskbook:confirm")
    public ResultUtils<Void> confirmTaskBook(@Valid @RequestBody TaskBookConfirmRequest request) {
        documentService.confirmTaskBook(request);
        return ResultUtils.success();
    }

    @PutMapping("/finalize")
    @Operation(summary = "导师定稿确认（仅最终论文）")
    @SaCheckPermission("document:final:finalize")
    public ResultUtils<Void> finalize(@RequestParam Long documentId) {
        documentService.finalizeDocument(documentId);
        return ResultUtils.success();
    }

    @PostMapping("/unlock/apply")
    @Operation(summary = "学生申请解锁定稿")
    @SaCheckPermission("document:final:unlockApply")
    public ResultUtils<Void> applyUnlock(@Valid @RequestBody UnlockApplyRequest request) {
        documentService.applyUnlock(request);
        return ResultUtils.success();
    }

    @PutMapping("/unlock/approve")
    @Operation(summary = "导师审批解锁申请")
    @SaCheckPermission("document:final:unlockApprove")
    public ResultUtils<Void> approveUnlock(@Valid @RequestBody UnlockApproveRequest request) {
        documentService.approveUnlock(request);
        return ResultUtils.success();
    }

    @PutMapping("/unlock/force")
    @Operation(summary = "教学秘书强制解锁")
    @SaCheckPermission("document:final:forceUnlock")
    public ResultUtils<Void> forceUnlock(@Valid ForceUnlockRequest request,
                                         @RequestParam(value = "attachment", required = false) MultipartFile attachment) {
        documentService.forceUnlock(request, attachment);
        return ResultUtils.success();
    }

    @PostMapping("/urge")
    @Operation(summary = "导师一键催交")
    @SaCheckPermission("document:urge")
    public ResultUtils<Void> urge(@Valid @RequestBody UrgeRequest request) {
        documentService.urgeSubmit(request);
        return ResultUtils.success();
    }

    @GetMapping("/page")
    @Operation(summary = "分页查询文档")
    public ResultUtils<IPage<DocumentPageVO>> page(DocumentPageQuery query) {
        return ResultUtils.success(documentService.getDocumentPage(query));
    }

    @GetMapping("/detail")
    @Operation(summary = "文档详情")
    public ResultUtils<DocumentVO> detail(@RequestParam Long documentId) {
        return ResultUtils.success(documentService.getDocumentDetail(documentId));
    }

    @GetMapping("/history")
    @Operation(summary = "历史版本")
    public ResultUtils<List<DocumentHistory>> history(@RequestParam Long documentId) {
        return ResultUtils.success(documentService.getDocumentHistory(documentId));
    }

    @GetMapping("/my")
    @Operation(summary = "查询本人文档")
    public ResultUtils<DocumentVO> my(@RequestParam String type) {
        return ResultUtils.success(documentService.getMyDocument(type));
    }
}
