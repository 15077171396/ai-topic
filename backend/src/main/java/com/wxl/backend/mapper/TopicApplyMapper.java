package com.wxl.backend.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.wxl.backend.model.entity.TopicApply;
import com.wxl.backend.model.vo.TopicApplyPageQuery;
import com.wxl.backend.model.vo.TopicApplyPageVO;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * 选题申请 Mapper
 */
public interface TopicApplyMapper extends BaseMapper<TopicApply> {

    /**
     * 分页查询选题申请（关联学生、课题、教师名称）
     */
    IPage<TopicApplyPageVO> selectApplyPage(IPage<TopicApplyPageVO> page, @Param("query") TopicApplyPageQuery query);

    /**
     * 查询学生的活跃申请（PENDING 或 APPROVED）
     */
    TopicApply selectActiveApplyByStudentId(@Param("studentId") Long studentId);

    /**
     * 查询超时的 PENDING 申请
     */
    List<TopicApply> selectTimeoutPendingApplies(@Param("timeoutHours") int timeoutHours);
}
