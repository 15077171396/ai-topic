package com.wxl.backend.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.wxl.backend.converter.RoleConverter;
import com.wxl.backend.enums.GlobalErrorCode;
import com.wxl.backend.exception.BusinessException;
import com.wxl.backend.exception.ThrowUtils;
import com.wxl.backend.mapper.RoleMapper;
import com.wxl.backend.mapper.RolePermissionMapper;
import com.wxl.backend.model.dto.AssignPermissionsRequest;
import com.wxl.backend.model.dto.RoleSaveRequest;
import com.wxl.backend.model.entity.Role;
import com.wxl.backend.model.entity.RolePermission;
import com.wxl.backend.model.vo.RoleVO;
import jakarta.annotation.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 角色服务
 */
@Service
public class RoleService {

    @Resource
    private RoleMapper roleMapper;

    @Resource
    private RolePermissionMapper rolePermissionMapper;

    @Resource
    private RoleConverter roleConverter;

    /**
     * 查询所有启用角色
     */
    public List<RoleVO> list() {
        List<Role> roles = roleMapper.selectList(new LambdaQueryWrapper<Role>()
                .eq(Role::getStatus, 1)
                .orderByAsc(Role::getSortOrder));
        List<RoleVO> voList = roles.stream().map(roleConverter::toVO).collect(Collectors.toList());
        // 填充每个角色的已分配权限ID列表
        for (RoleVO vo : voList) {
            List<RolePermission> rpList = rolePermissionMapper.selectList(
                    new LambdaQueryWrapper<RolePermission>().eq(RolePermission::getRoleId, vo.getId()));
            vo.setPermissionIds(rpList.stream().map(RolePermission::getPermissionId).collect(Collectors.toList()));
        }
        return voList;
    }

    /**
     * 新增角色
     */
    public void add(RoleSaveRequest request) {
        Long count = roleMapper.selectCount(new LambdaQueryWrapper<Role>().eq(Role::getCode, request.getCode()));
        ThrowUtils.throwIf(count > 0, GlobalErrorCode.ROLE_CODE_EXIST);

        Role role = roleConverter.toEntity(request);
        if (role.getStatus() == null) {
            role.setStatus(1);
        }
        roleMapper.insert(role);
    }

    /**
     * 编辑角色
     */
    public void update(RoleSaveRequest request) {
        Role role = roleMapper.selectById(request.getId());
        ThrowUtils.throwIf(role == null, GlobalErrorCode.NOT_FOUND_ERROR, "角色不存在");

        // code 不允许修改
        roleConverter.updateEntity(request, role);
        role.setCode(roleMapper.selectById(request.getId()).getCode());
        roleMapper.updateById(role);
    }

    /**
     * 删除角色
     */
    @Transactional(rollbackFor = Exception.class)
    public void delete(Long id) {
        Role role = roleMapper.selectById(id);
        ThrowUtils.throwIf(role == null, GlobalErrorCode.NOT_FOUND_ERROR, "角色不存在");

        roleMapper.deleteById(id);
        rolePermissionMapper.delete(new LambdaQueryWrapper<RolePermission>().eq(RolePermission::getRoleId, id));
    }

    /**
     * 分配权限
     */
    @Transactional(rollbackFor = Exception.class)
    public void assignPermissions(AssignPermissionsRequest request) {
        Role role = roleMapper.selectById(request.getRoleId());
        ThrowUtils.throwIf(role == null, GlobalErrorCode.NOT_FOUND_ERROR, "角色不存在");

        rolePermissionMapper.delete(new LambdaQueryWrapper<RolePermission>().eq(RolePermission::getRoleId, request.getRoleId()));

        List<RolePermission> list = new ArrayList<>(request.getPermissionIds().size());
        for (Long permId : request.getPermissionIds()) {
            RolePermission rp = new RolePermission();
            rp.setRoleId(request.getRoleId());
            rp.setPermissionId(permId);
            list.add(rp);
        }
        for (RolePermission rp : list) {
            rolePermissionMapper.insert(rp);
        }
    }
}
