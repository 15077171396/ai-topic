package com.wxl.backend.config.satoken;

import cn.dev33.satoken.stp.StpInterface;
import com.wxl.backend.mapper.PermissionMapper;
import com.wxl.backend.mapper.RoleMapper;
import jakarta.annotation.Resource;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Sa-Token 权限认证接口实现
 * 从数据库动态加载用户的角色 code 和权限 code
 */
@Component
public class StpInterfaceImpl implements StpInterface {

    @Resource
    private RoleMapper roleMapper;

    @Resource
    private PermissionMapper permissionMapper;

    /**
     * 返回指定账号 id 所拥有的权限 code 集合
     */
    @Override
    public List<String> getPermissionList(Object loginId, String loginType) {
        long userId = Long.parseLong(loginId.toString());
        return permissionMapper.selectPermissionCodesByUserId(userId);
    }

    /**
     * 返回指定账号 id 所拥有的角色 code 集合
     */
    @Override
    public List<String> getRoleList(Object loginId, String loginType) {
        long userId = Long.parseLong(loginId.toString());
        return roleMapper.selectRoleCodesByUserId(userId);
    }
}
