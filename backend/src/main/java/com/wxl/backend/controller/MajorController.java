package com.wxl.backend.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import com.wxl.backend.model.dto.MajorSaveRequest;
import com.wxl.backend.model.vo.MajorVO;
import com.wxl.backend.service.MajorService;
import com.wxl.backend.utils.ResultUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.annotation.Resource;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 专业控制器
 */
@RestController
@RequestMapping("/major")
@Tag(name = "专业管理", description = "专业列表查询、专业 CRUD")
public class MajorController {

    @Resource
    private MajorService majorService;

    @GetMapping("/list")
    @Operation(summary = "查询专业列表（可选按院系筛选）")
    public ResultUtils<List<MajorVO>> list(@RequestParam(required = false) Long deptId) {
        return ResultUtils.success(majorService.list(deptId));
    }

    @PostMapping
    @Operation(summary = "新增专业")
    @SaCheckPermission("major:add")
    public ResultUtils<Void> add(@Valid @RequestBody MajorSaveRequest request) {
        majorService.add(request);
        return ResultUtils.success();
    }

    @PutMapping
    @Operation(summary = "编辑专业")
    @SaCheckPermission("major:edit")
    public ResultUtils<Void> update(@Valid @RequestBody MajorSaveRequest request) {
        majorService.update(request);
        return ResultUtils.success();
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "删除专业")
    @SaCheckPermission("major:delete")
    public ResultUtils<Void> delete(@PathVariable Long id) {
        majorService.delete(id);
        return ResultUtils.success();
    }
}
