package com.wxl.backend.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.wxl.backend.model.entity.Topic;
import com.wxl.backend.model.vo.TopicPageQuery;
import com.wxl.backend.model.vo.TopicPageVO;
import com.wxl.backend.model.vo.TopicVO;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * 课题 Mapper
 */
public interface TopicMapper extends BaseMapper<Topic> {

    /**
     * 行锁查询课题（SELECT ... FOR UPDATE）
     */
    Topic selectForUpdate(@Param("id") Long id);

    /**
     * 分页查询课题（关联教师、院系、专业名称）
     */
    IPage<TopicPageVO> selectTopicPage(IPage<TopicPageVO> page, @Param("query") TopicPageQuery query);

    /**
     * 查询课题详情（含教师、院系、专业信息）
     */
    TopicVO selectTopicDetail(@Param("id") Long id);

    /**
     * FULLTEXT 相似度检测（查找相似课题）
     */
    List<Topic> selectSimilarTopics(@Param("title") String title, @Param("description") String description, @Param("limit") int limit);
}
