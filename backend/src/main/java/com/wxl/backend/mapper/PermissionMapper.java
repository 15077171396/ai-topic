package com.wxl.backend.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.wxl.backend.model.entity.Permission;
import com.wxl.backend.model.vo.PermissionTreeVO;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * 权限 Mapper
 */
public interface PermissionMapper extends BaseMapper<Permission> {

    /**
     * 根据用户 ID 查询权限 code 列表（去重）
     */
    List<String> selectPermissionCodesByUserId(@Param("userId") Long userId);

    /**
     * 查询所有权限（用于组装树）
     */
    List<Permission> selectAllPermissions();

    /**
     * 根据角色 ID 查询权限列表
     */
    List<Permission> selectPermissionsByRoleId(@Param("roleId") Long roleId);
}
