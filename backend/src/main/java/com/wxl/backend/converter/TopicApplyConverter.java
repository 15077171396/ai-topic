package com.wxl.backend.converter;

import com.wxl.backend.model.entity.TopicApply;
import org.mapstruct.Mapper;

/**
 * 选题申请转换器
 */
@Mapper(componentModel = "spring")
public interface TopicApplyConverter {
    // 目前选题申请的转换较简单，暂不需要复杂映射
    // 后续如有需要可添加 DTO <-> Entity 转换方法
}
