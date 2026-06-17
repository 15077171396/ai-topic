package com.wxl.backend.controller;

import cn.dev33.satoken.annotation.SaCheckPermission;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.wxl.backend.model.dto.*;
import com.wxl.backend.model.vo.LoginUserVO;
import com.wxl.backend.model.vo.LoginVO;
import com.wxl.backend.model.vo.UserPageQuery;
import com.wxl.backend.model.vo.UserPageVO;
import com.wxl.backend.service.UserService;
import com.wxl.backend.utils.ResultUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.annotation.Resource;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

/**
 * 用户控制器
 */
@RestController
@RequestMapping("/user")
@Tag(name = "用户管理", description = "登录、用户 CRUD、角色分配")
public class UserController {

    @Resource
    private UserService userService;

    @PostMapping("/login")
    @Operation(summary = "账号密码登录")
    public ResultUtils<LoginVO> login(@Valid @RequestBody LoginRequest request) {
        return ResultUtils.success(userService.login(request));
    }

    @GetMapping("/current")
    @Operation(summary = "获取当前登录用户信息")
    public ResultUtils<LoginUserVO> getCurrentUser() {
        return ResultUtils.success(userService.getCurrentUser());
    }

    @PostMapping("/logout")
    @Operation(summary = "退出登录")
    public ResultUtils<Void> logout() {
        userService.logout();
        return ResultUtils.success();
    }

    @GetMapping("/page")
    @Operation(summary = "分页查询用户")
    @SaCheckPermission("user:list")
    public ResultUtils<IPage<UserPageVO>> page(UserPageQuery query) {
        return ResultUtils.success(userService.getPage(query));
    }

    @PostMapping
    @Operation(summary = "新增用户")
    @SaCheckPermission("user:add")
    public ResultUtils<Void> add(@Valid @RequestBody UserSaveRequest request) {
        userService.add(request);
        return ResultUtils.success();
    }

    @PutMapping
    @Operation(summary = "编辑用户")
    @SaCheckPermission("user:edit")
    public ResultUtils<Void> update(@Valid @RequestBody UserUpdateRequest request) {
        userService.update(request);
        return ResultUtils.success();
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "删除用户")
    @SaCheckPermission("user:delete")
    public ResultUtils<Void> delete(@PathVariable Long id) {
        userService.delete(id);
        return ResultUtils.success();
    }

    @PutMapping("/resetPassword/{id}")
    @Operation(summary = "重置密码")
    @SaCheckPermission("user:resetPassword")
    public ResultUtils<Void> resetPassword(@PathVariable Long id, @Valid @RequestBody ResetPasswordRequest request) {
        userService.resetPassword(id, request);
        return ResultUtils.success();
    }

    @PutMapping("/assignRoles")
    @Operation(summary = "分配角色")
    @SaCheckPermission("user:assignRoles")
    public ResultUtils<Void> assignRoles(@Valid @RequestBody AssignRolesRequest request) {
        userService.assignRoles(request);
        return ResultUtils.success();
    }
}
