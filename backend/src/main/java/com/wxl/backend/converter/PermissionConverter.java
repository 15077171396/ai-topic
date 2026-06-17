package com.wxl.backend.converter;

import com.wxl.backend.model.dto.PermissionSaveRequest;
import com.wxl.backend.model.entity.Permission;
import com.wxl.backend.model.vo.PermissionTreeVO;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

/**
 * 权限转换器
 */
@Mapper(componentModel = "spring")
public interface PermissionConverter {

    /**
     * 请求 -> 实体（新增场景）
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "version", ignore = true)
    @Mapping(target = "createTime", ignore = true)
    @Mapping(target = "updateTime", ignore = true)
    Permission toEntity(PermissionSaveRequest request);

    /**
     * 请求 -> 实体（更新场景）
     */
    @Mapping(target = "createTime", ignore = true)
    @Mapping(target = "updateTime", ignore = true)
    void updateEntity(PermissionSaveRequest request, @MappingTarget Permission permission);

    /**
     * 实体 -> 树 VO
     */
    @Mapping(target = "children", ignore = true)
    PermissionTreeVO toTreeVO(Permission permission);
}
