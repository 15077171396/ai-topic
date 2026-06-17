package com.wxl.backend.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.wxl.backend.converter.PermissionConverter;
import com.wxl.backend.enums.GlobalErrorCode;
import com.wxl.backend.exception.ThrowUtils;
import com.wxl.backend.mapper.PermissionMapper;
import com.wxl.backend.model.dto.PermissionSaveRequest;
import com.wxl.backend.model.entity.Permission;
import com.wxl.backend.model.vo.PermissionTreeVO;
import jakarta.annotation.Resource;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 权限服务
 */
@Service
public class PermissionService {

    @Resource
    private PermissionMapper permissionMapper;

    @Resource
    private PermissionConverter permissionConverter;

    /**
     * 查询权限树
     */
    public List<PermissionTreeVO> tree() {
        List<Permission> all = permissionMapper.selectAllPermissions();
        List<PermissionTreeVO> voList = all.stream().map(permissionConverter::toTreeVO).collect(Collectors.toList());
        return buildTree(voList);
    }

    /**
     * 组装树形结构
     */
    private List<PermissionTreeVO> buildTree(List<PermissionTreeVO> list) {
        Map<Long, List<PermissionTreeVO>> parentMap = list.stream()
                .collect(Collectors.groupingBy(vo -> vo.getParentId() == null ? 0L : vo.getParentId()));

        List<PermissionTreeVO> roots = parentMap.getOrDefault(0L, new ArrayList<>());
        for (PermissionTreeVO vo : list) {
            vo.setChildren(parentMap.getOrDefault(vo.getId(), new ArrayList<>()));
        }
        return roots;
    }

    /**
     * 新增权限
     */
    public void add(PermissionSaveRequest request) {
        Long count = permissionMapper.selectCount(new LambdaQueryWrapper<Permission>().eq(Permission::getCode, request.getCode()));
        ThrowUtils.throwIf(count > 0, GlobalErrorCode.PERM_CODE_EXIST);

        Permission permission = permissionConverter.toEntity(request);
        if (permission.getStatus() == null) {
            permission.setStatus(1);
        }
        if (permission.getParentId() == null) {
            permission.setParentId(0L);
        }
        permissionMapper.insert(permission);
    }

    /**
     * 编辑权限
     */
    public void update(PermissionSaveRequest request) {
        Permission permission = permissionMapper.selectById(request.getId());
        ThrowUtils.throwIf(permission == null, GlobalErrorCode.NOT_FOUND_ERROR, "权限不存在");

        // code 不允许修改
        permissionConverter.updateEntity(request, permission);
        permission.setCode(permissionMapper.selectById(request.getId()).getCode());
        permissionMapper.updateById(permission);
    }

    /**
     * 删除权限
     */
    public void delete(Long id) {
        Permission permission = permissionMapper.selectById(id);
        ThrowUtils.throwIf(permission == null, GlobalErrorCode.NOT_FOUND_ERROR, "权限不存在");

        // 校验是否有子权限
        Long childCount = permissionMapper.selectCount(new LambdaQueryWrapper<Permission>().eq(Permission::getParentId, id));
        ThrowUtils.throwIf(childCount > 0, GlobalErrorCode.BUSINESS_ERROR, "存在子权限，不允许删除");

        permissionMapper.deleteById(id);
    }
}
