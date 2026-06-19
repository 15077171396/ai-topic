package com.wxl.backend.controller;

import com.wxl.backend.model.vo.GuidanceLogVO;
import com.wxl.backend.service.GuidanceLogService;
import com.wxl.backend.utils.ResultUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.annotation.Resource;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 师生指导日志控制器
 * <p>
 * 提供文档指导过程时间线查询，数据范围由 DocumentService 的查询权限控制
 * （调用方需先具备文档查看权限）。
 * </p>
 */
@RestController
@RequestMapping("/document/guidance-log")
@Tag(name = "师生指导日志", description = "查询文档的师生指导交互历史")
public class GuidanceLogController {

    @Resource
    private GuidanceLogService guidanceLogService;

    @GetMapping
    @Operation(summary = "查询文档指导日志")
    public ResultUtils<List<GuidanceLogVO>> list(@RequestParam Long documentId) {
        return ResultUtils.success(guidanceLogService.getGuidanceLogByDocId(documentId));
    }
}
