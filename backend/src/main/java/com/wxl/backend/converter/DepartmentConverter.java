package com.wxl.backend.converter;

import com.wxl.backend.model.dto.DepartmentSaveRequest;
import com.wxl.backend.model.entity.Department;
import com.wxl.backend.model.vo.DepartmentTreeVO;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

/**
 * 院系转换器
 */
@Mapper(componentModel = "spring")
public interface DepartmentConverter {

    /**
     * 请求 -> 实体（新增场景）
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "version", ignore = true)
    @Mapping(target = "createTime", ignore = true)
    @Mapping(target = "updateTime", ignore = true)
    Department toEntity(DepartmentSaveRequest request);

    /**
     * 请求 -> 实体（更新场景）
     */
    @Mapping(target = "createTime", ignore = true)
    @Mapping(target = "updateTime", ignore = true)
    void updateEntity(DepartmentSaveRequest request, @MappingTarget Department department);

    /**
     * 实体 -> 树 VO
     */
    @Mapping(target = "children", ignore = true)
    DepartmentTreeVO toTreeVO(Department department);
}
