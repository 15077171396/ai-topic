package com.wxl.backend.service;

import cn.dev33.satoken.stp.StpUtil;
import cn.dev33.satoken.stp.parameter.SaLogoutParameter;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.wxl.backend.constants.RedisConstant;
import com.wxl.backend.converter.UserConverter;
import com.wxl.backend.enums.GlobalErrorCode;
import com.wxl.backend.enums.UserStatusEnum;
import com.wxl.backend.exception.BusinessException;
import com.wxl.backend.exception.ThrowUtils;
import com.wxl.backend.mapper.*;
import com.wxl.backend.model.dto.*;
import com.wxl.backend.model.entity.*;
import com.wxl.backend.model.vo.*;
import com.wxl.backend.utils.IpUtils;
import jakarta.annotation.Resource;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

/**
 * 用户服务
 */
@Slf4j
@Service
public class UserService {

    @Resource
    private UserMapper userMapper;

    @Resource
    private UserRoleMapper userRoleMapper;

    @Resource
    private UserProfileMapper userProfileMapper;

    @Resource
    private RoleMapper roleMapper;

    @Resource
    private PermissionMapper permissionMapper;

    @Resource
    private UserConverter userConverter;

    @Resource
    private PasswordEncoder passwordEncoder;

    @Resource
    private com.wxl.backend.utils.RedisUtils redisUtils;

    /**
     * 登录
     */
    public LoginVO login(LoginRequest request) {
        String username = request.getUsername();
        String password = request.getPassword();

        // 1. 查询用户
        User user = userMapper.selectOne(new LambdaQueryWrapper<User>()
                .eq(User::getUsername, username));
        if (user == null) {
            throw new BusinessException(GlobalErrorCode.PARAM_ERROR, "用户名或密码错误");
        }

        // 2. 校验账号状态
        Integer status = user.getStatus();
        if (UserStatusEnum.LOCKED.getCode() == status) {
            throw new BusinessException(GlobalErrorCode.ACCOUNT_LOCKED);
        }
        if (UserStatusEnum.DISABLED.getCode() == status) {
            throw new BusinessException(GlobalErrorCode.FORBIDDEN_ERROR, "账号已被禁用，请联系管理员");
        }

        // 3. 校验密码
        if (!passwordEncoder.matches(password, user.getPassword())) {
            recordLoginFail(username, user);
            return null; // 不会执行到这里，recordLoginFail 会抛异常
        }

        // 4. 登录成功，清除失败计数
        redisUtils.delete(RedisConstant.REDIS_KEY_LOGIN_FAIL + username);

        // 5. 调用 Sa-Token 登录
        StpUtil.login(user.getId());

        // 6. 更新最后登录时间和 IP
        User update = new User();
        update.setId(user.getId());
        update.setLastLoginTime(LocalDateTime.now());
        update.setLastLoginIp(IpUtils.getIpAddress());
        userMapper.updateById(update);

        // 7. 组装返回
        LoginVO vo = new LoginVO();
        vo.setTokenName(StpUtil.getTokenName());
        vo.setTokenValue(StpUtil.getTokenValue());
        vo.setUserId(user.getId());
        vo.setUsername(user.getUsername());
        vo.setRealName(user.getRealName());
        vo.setRoles(roleMapper.selectRoleCodesByUserId(user.getId()));
        return vo;
    }

    /**
     * 记录登录失败次数，达到上限则锁定账号
     */
    private void recordLoginFail(String username, User user) {
        String key = RedisConstant.REDIS_KEY_LOGIN_FAIL + username;
        Long count = redisUtils.incrBy(key, 1, RedisConstant.LOGIN_FAIL_EXPIRE_SECONDS, TimeUnit.SECONDS);
        int remain = RedisConstant.LOGIN_FAIL_MAX_COUNT - count.intValue();
        if (count >= RedisConstant.LOGIN_FAIL_MAX_COUNT) {
            // 锁定账号
            User update = new User();
            update.setId(user.getId());
            update.setStatus(UserStatusEnum.LOCKED.getCode());
            userMapper.updateById(update);
            redisUtils.delete(key);
            throw new BusinessException(GlobalErrorCode.ACCOUNT_LOCKED, "账号已被锁定，请 30 分钟后重试");
        }
        throw new BusinessException(GlobalErrorCode.PARAM_ERROR,
                "用户名或密码错误，剩余尝试次数 " + remain + " 次");
    }

    /**
     * 获取当前登录用户信息
     */
    public LoginUserVO getCurrentUser() {
        long userId = StpUtil.getLoginIdAsLong();
        UserPageVO userVO = userMapper.selectUserWithDeptAndMajor(userId);
        ThrowUtils.throwIf(userVO == null, GlobalErrorCode.NOT_FOUND_ERROR, "用户不存在");

        LoginUserVO vo = userConverter.toLoginUserVO(userVO);
        vo.setUserId(userId);
        vo.setRoles(roleMapper.selectRoleCodesByUserId(userId));
        vo.setPermissions(permissionMapper.selectPermissionCodesByUserId(userId));
        return vo;
    }

    /**
     * 退出登录
     */
    public void logout() {
        StpUtil.logout();
    }

    /**
     * 分页查询用户
     */
    public IPage<UserPageVO> getPage(UserPageQuery query) {
        Page<UserPageVO> page = new Page<>(query.getCurrent(), query.getSize());
        IPage<UserPageVO> result = userMapper.selectUserPage(page, query);
        // 填充角色信息
        for (UserPageVO vo : result.getRecords()) {
            List<Role> roles = roleMapper.selectRolesByUserId(vo.getId());
            vo.setRoleIds(roles.stream().map(Role::getId).collect(Collectors.toList()));
            vo.setRoleNames(roles.stream().map(Role::getName).collect(Collectors.toList()));
        }
        return result;
    }

    /**
     * 新增用户
     */
    @Transactional(rollbackFor = Exception.class)
    public void add(UserSaveRequest request) {
        // 1. 校验用户名唯一
        Long count = userMapper.selectCount(new LambdaQueryWrapper<User>()
                .eq(User::getUsername, request.getUsername()));
        ThrowUtils.throwIf(count > 0, GlobalErrorCode.PARAM_ERROR, "用户名已存在");

        // 2. 转换并加密密码
        User user = userConverter.toEntity(request);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        if (user.getStatus() == null) {
            user.setStatus(UserStatusEnum.NORMAL.getCode());
        }
        userMapper.insert(user);

        // 3. 分配角色
        if (request.getRoleIds() != null && !request.getRoleIds().isEmpty()) {
            saveUserRoles(user.getId(), request.getRoleIds());
        }

        // 4. 保存扩展属性
        if (request.getProfiles() != null && !request.getProfiles().isEmpty()) {
            saveUserProfiles(user.getId(), request.getProfiles());
        }
    }

    /**
     * 编辑用户
     */
    @Transactional(rollbackFor = Exception.class)
    public void update(UserUpdateRequest request) {
        User user = userMapper.selectById(request.getId());
        ThrowUtils.throwIf(user == null, GlobalErrorCode.NOT_FOUND_ERROR, "用户不存在");

        userConverter.updateEntity(request, user);
        userMapper.updateById(user);

        // 角色关联（为 null 表示不修改）
        if (request.getRoleIds() != null) {
            userRoleMapper.delete(new LambdaQueryWrapper<UserRole>()
                    .eq(UserRole::getUserId, request.getId()));
            if (!request.getRoleIds().isEmpty()) {
                saveUserRoles(request.getId(), request.getRoleIds());
            }
        }

        // 扩展属性（为 null 表示不修改）
        if (request.getProfiles() != null) {
            userProfileMapper.delete(new LambdaQueryWrapper<UserProfile>()
                    .eq(UserProfile::getUserId, request.getId()));
            if (!request.getProfiles().isEmpty()) {
                saveUserProfiles(request.getId(), request.getProfiles());
            }
        }
    }

    /**
     * 删除用户
     */
    @Transactional(rollbackFor = Exception.class)
    public void delete(Long id) {
        long currentUserId = StpUtil.getLoginIdAsLong();
        ThrowUtils.throwIf(id.equals(currentUserId), GlobalErrorCode.PARAM_ERROR, "不允许删除当前登录用户");

        User user = userMapper.selectById(id);
        ThrowUtils.throwIf(user == null, GlobalErrorCode.NOT_FOUND_ERROR, "用户不存在");

        userMapper.deleteById(id);
        userRoleMapper.delete(new LambdaQueryWrapper<UserRole>().eq(UserRole::getUserId, id));
        userProfileMapper.delete(new LambdaQueryWrapper<UserProfile>().eq(UserProfile::getUserId, id));
    }

    /**
     * 重置密码
     */
    public void resetPassword(Long id, ResetPasswordRequest request) {
        User user = userMapper.selectById(id);
        ThrowUtils.throwIf(user == null, GlobalErrorCode.NOT_FOUND_ERROR, "用户不存在");

        User update = new User();
        update.setId(id);
        update.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userMapper.updateById(update);
    }

    /**
     * 分配角色
     */
    @Transactional(rollbackFor = Exception.class)
    public void assignRoles(AssignRolesRequest request) {
        User user = userMapper.selectById(request.getUserId());
        ThrowUtils.throwIf(user == null, GlobalErrorCode.NOT_FOUND_ERROR, "用户不存在");

        userRoleMapper.delete(new LambdaQueryWrapper<UserRole>().eq(UserRole::getUserId, request.getUserId()));
        saveUserRoles(request.getUserId(), request.getRoleIds());
    }

    /**
     * 批量保存用户角色关联
     */
    private void saveUserRoles(Long userId, List<Long> roleIds) {
        List<UserRole> list = new ArrayList<>(roleIds.size());
        for (Long roleId : roleIds) {
            UserRole ur = new UserRole();
            ur.setUserId(userId);
            ur.setRoleId(roleId);
            list.add(ur);
        }
        for (UserRole ur : list) {
            userRoleMapper.insert(ur);
        }
    }

    /**
     * 批量保存用户扩展属性
     */
    private void saveUserProfiles(Long userId, Map<String, String> profiles) {
        for (Map.Entry<String, String> entry : profiles.entrySet()) {
            UserProfile profile = new UserProfile();
            profile.setUserId(userId);
            profile.setAttrKey(entry.getKey());
            profile.setAttrValue(entry.getValue());
            userProfileMapper.insert(profile);
        }
    }
}
