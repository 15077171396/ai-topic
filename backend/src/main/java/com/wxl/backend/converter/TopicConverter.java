package com.wxl.backend.converter;

import com.wxl.backend.model.dto.TopicDeclareRequest;
import com.wxl.backend.model.dto.TopicUpdateRequest;
import com.wxl.backend.model.entity.Topic;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

/**
 * 课题转换器
 */
@Mapper(componentModel = "spring")
public interface TopicConverter {

    /**
     * 申报请求 -> 实体
     */
    @Mapping(target = "id", ignore = true)
    @Mapping(target = "teacherId", ignore = true)
    @Mapping(target = "quotaUsed", ignore = true)
    @Mapping(target = "quotaLocked", ignore = true)
    @Mapping(target = "status", ignore = true)
    @Mapping(target = "source", ignore = true)
    @Mapping(target = "aiQualityScore", ignore = true)
    @Mapping(target = "similarityWarning", ignore = true)
    @Mapping(target = "version", ignore = true)
    @Mapping(target = "createTime", ignore = true)
    @Mapping(target = "updateTime", ignore = true)
    Topic toEntity(TopicDeclareRequest request);

    /**
     * 编辑请求 -> 实体（部分字段更新）
     */
    @Mapping(target = "teacherId", ignore = true)
    @Mapping(target = "quotaUsed", ignore = true)
    @Mapping(target = "quotaLocked", ignore = true)
    @Mapping(target = "status", ignore = true)
    @Mapping(target = "source", ignore = true)
    @Mapping(target = "aiQualityScore", ignore = true)
    @Mapping(target = "similarityWarning", ignore = true)
    @Mapping(target = "createTime", ignore = true)
    @Mapping(target = "updateTime", ignore = true)
    void updateEntity(TopicUpdateRequest request, @MappingTarget Topic topic);
}
