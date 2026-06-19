package com.wxl.backend.converter;

import com.wxl.backend.model.entity.Document;
import com.wxl.backend.model.vo.DocumentVO;
import org.mapstruct.Mapper;

/**
 * 文档转换器
 */
@Mapper(componentModel = "spring")
public interface DocumentConverter {

    /**
     * Entity 转 VO
     */
    DocumentVO toVO(Document document);
}
