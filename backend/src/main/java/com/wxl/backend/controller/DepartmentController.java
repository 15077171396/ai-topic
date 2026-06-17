package com.wxl.backend.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import com.wxl.backend.model.dto.DepartmentSaveRequest;
import com.wxl.backend.model.vo.DepartmentTreeVO;
import com.wxl.backend.service.DepartmentService;
import com.wxl.backend.utils.ResultUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.annotation.Resource;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 院系控制器
 */
@RestController
@RequestMapping("/department")
@Tag(name = "院系管理", description = "院系树查询、院系 CRUD")
public class DepartmentController {

    @Resource
    private DepartmentService departmentService;

    @GetMapping("/tree")
    @Operation(summary = "查询院系树")
    public ResultUtils<List<DepartmentTreeVO>> tree() {
        return ResultUtils.success(departmentService.tree());
    }

    @PostMapping
    @Operation(summary = "新增院系")
    @SaCheckPermission("department:add")
    public ResultUtils<Void> add(@Valid @RequestBody DepartmentSaveRequest request) {
        departmentService.add(request);
        return ResultUtils.success();
    }

    @PutMapping
    @Operation(summary = "编辑院系")
    @SaCheckPermission("department:edit")
    public ResultUtils<Void> update(@Valid @RequestBody DepartmentSaveRequest request) {
        departmentService.update(request);
        return ResultUtils.success();
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "删除院系")
    @SaCheckPermission("department:delete")
    public ResultUtils<Void> delete(@PathVariable Long id) {
        departmentService.delete(id);
        return ResultUtils.success();
    }
}
