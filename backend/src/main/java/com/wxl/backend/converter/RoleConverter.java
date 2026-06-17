package com.wxl.backend.converter;

import com.wxl.backend.model.dto.RoleSaveRequest;
import com.wxl.backend.model.entity.Role;
import com.wxl.backend.model.vo.RoleVO;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

/**
 * 角色转换器
 */
@Mapper(componentModel = "spring")
public interface RoleConverter {

    /**
     * 请求 -> 实体（新增场景，忽略 id/version/createTime/updateTime）
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "version", ignore = true)
    @Mapping(target = "createTime", ignore = true)
    @Mapping(target = "updateTime", ignore = true)
    Role toEntity(RoleSaveRequest request);

    /**
     * 请求 -> 实体（更新场景，保留 id/version）
     */
    @Mapping(target = "createTime", ignore = true)
    @Mapping(target = "updateTime", ignore = true)
    void updateEntity(RoleSaveRequest request, @MappingTarget Role role);

    /**
     * 实体 -> VO
     */
    RoleVO toVO(Role role);
}
