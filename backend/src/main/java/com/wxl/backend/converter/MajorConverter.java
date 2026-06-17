package com.wxl.backend.converter;

import com.wxl.backend.model.dto.MajorSaveRequest;
import com.wxl.backend.model.entity.Major;
import com.wxl.backend.model.vo.MajorVO;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

/**
 * 专业转换器
 */
@Mapper(componentModel = "spring")
public interface MajorConverter {

    /**
     * 请求 -> 实体（新增场景）
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "version", ignore = true)
    @Mapping(target = "createTime", ignore = true)
    @Mapping(target = "updateTime", ignore = true)
    Major toEntity(MajorSaveRequest request);

    /**
     * 请求 -> 实体（更新场景）
     */
    @Mapping(target = "createTime", ignore = true)
    @Mapping(target = "updateTime", ignore = true)
    void updateEntity(MajorSaveRequest request, @MappingTarget Major major);

    /**
     * 实体 -> VO
     */
    @Mapping(target = "deptName", ignore = true)
    MajorVO toVO(Major major);
}
