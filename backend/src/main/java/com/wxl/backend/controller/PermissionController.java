package com.wxl.backend.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import com.wxl.backend.model.dto.PermissionSaveRequest;
import com.wxl.backend.model.vo.PermissionTreeVO;
import com.wxl.backend.service.PermissionService;
import com.wxl.backend.utils.ResultUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.annotation.Resource;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 权限控制器
 */
@RestController
@RequestMapping("/permission")
@Tag(name = "权限管理", description = "权限树查询、权限 CRUD")
public class PermissionController {

    @Resource
    private PermissionService permissionService;

    @GetMapping("/tree")
    @Operation(summary = "查询权限树")
    public ResultUtils<List<PermissionTreeVO>> tree() {
        return ResultUtils.success(permissionService.tree());
    }

    @PostMapping
    @Operation(summary = "新增权限")
    @SaCheckPermission("permission:add")
    public ResultUtils<Void> add(@Valid @RequestBody PermissionSaveRequest request) {
        permissionService.add(request);
        return ResultUtils.success();
    }

    @PutMapping
    @Operation(summary = "编辑权限")
    @SaCheckPermission("permission:edit")
    public ResultUtils<Void> update(@Valid @RequestBody PermissionSaveRequest request) {
        permissionService.update(request);
        return ResultUtils.success();
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "删除权限")
    @SaCheckPermission("permission:delete")
    public ResultUtils<Void> delete(@PathVariable Long id) {
        permissionService.delete(id);
        return ResultUtils.success();
    }
}
