package com.wxl.backend.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.wxl.backend.model.entity.TeacherStudent;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * 师生绑定 Mapper
 */
public interface TeacherStudentMapper extends BaseMapper<TeacherStudent> {

    /**
     * 根据学生ID查询活跃绑定
     */
    TeacherStudent selectByStudentId(@Param("studentId") Long studentId);

    /**
     * 根据教师ID查询名下学生列表
     */
    List<TeacherStudent> selectByTeacherId(@Param("teacherId") Long teacherId);
}
