package com.wxl.backend.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import com.wxl.backend.model.dto.AssignPermissionsRequest;
import com.wxl.backend.model.dto.RoleSaveRequest;
import com.wxl.backend.model.vo.RoleVO;
import com.wxl.backend.service.RoleService;
import com.wxl.backend.utils.ResultUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.annotation.Resource;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 角色控制器
 */
@RestController
@RequestMapping("/role")
@Tag(name = "角色管理", description = "角色 CRUD、权限分配")
public class RoleController {

    @Resource
    private RoleService roleService;

    @GetMapping("/list")
    @Operation(summary = "查询所有启用角色")
    public ResultUtils<List<RoleVO>> list() {
        return ResultUtils.success(roleService.list());
    }

    @PostMapping
    @Operation(summary = "新增角色")
    @SaCheckPermission("role:add")
    public ResultUtils<Void> add(@Valid @RequestBody RoleSaveRequest request) {
        roleService.add(request);
        return ResultUtils.success();
    }

    @PutMapping
    @Operation(summary = "编辑角色")
    @SaCheckPermission("role:edit")
    public ResultUtils<Void> update(@Valid @RequestBody RoleSaveRequest request) {
        roleService.update(request);
        return ResultUtils.success();
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "删除角色")
    @SaCheckPermission("role:delete")
    public ResultUtils<Void> delete(@PathVariable Long id) {
        roleService.delete(id);
        return ResultUtils.success();
    }

    @PutMapping("/assignPermissions")
    @Operation(summary = "分配权限")
    @SaCheckPermission("role:assignPermissions")
    public ResultUtils<Void> assignPermissions(@Valid @RequestBody AssignPermissionsRequest request) {
        roleService.assignPermissions(request);
        return ResultUtils.success();
    }
}
