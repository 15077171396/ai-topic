package com.wxl.backend.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.wxl.backend.model.entity.Document;
import com.wxl.backend.model.vo.DocumentPageQuery;
import com.wxl.backend.model.vo.DocumentPageVO;
import org.apache.ibatis.annotations.Param;

/**
 * 文档 Mapper
 */
public interface DocumentMapper extends BaseMapper<Document> {

    /**
     * 行锁查询文档（SELECT ... FOR UPDATE）
     */
    Document selectForUpdate(@Param("id") Long id);

    /**
     * 分页查询文档（关联用户表查询姓名、课题表查询课题名）
     */
    IPage<DocumentPageVO> selectDocumentPage(IPage<DocumentPageVO> page, @Param("query") DocumentPageQuery query);

    /**
     * 查询学生的某类型文档（每种类型每个学生只有一条记录）
     */
    Document selectByStudentAndType(@Param("studentId") Long studentId, @Param("type") String type);
}
