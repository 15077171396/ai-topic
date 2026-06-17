package com.wxl.backend.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.wxl.backend.model.entity.Role;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * 角色 Mapper
 */
public interface RoleMapper extends BaseMapper<Role> {

    /**
     * 根据用户 ID 查询角色 code 列表
     */
    List<String> selectRoleCodesByUserId(@Param("userId") Long userId);

    /**
     * 根据用户 ID 查询角色列表
     */
    List<Role> selectRolesByUserId(@Param("userId") Long userId);
}
