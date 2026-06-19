package com.wxl.backend.service;

import cn.dev33.satoken.stp.StpUtil;
import com.wxl.backend.exception.ThrowUtils;
import com.wxl.backend.enums.GlobalErrorCode;
import com.wxl.backend.mapper.TeacherStudentMapper;
import com.wxl.backend.mapper.TopicMapper;
import com.wxl.backend.mapper.UserMapper;
import com.wxl.backend.model.entity.TeacherStudent;
import com.wxl.backend.model.entity.Topic;
import com.wxl.backend.model.entity.User;
import com.wxl.backend.model.vo.TeacherStudentVO;
import jakarta.annotation.Resource;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

/**
 * 师生绑定服务
 */
@Slf4j
@Service
public class TeacherStudentService {

    @Resource
    private TeacherStudentMapper teacherStudentMapper;

    @Resource
    private UserMapper userMapper;

    @Resource
    private TopicMapper topicMapper;

    /**
     * 教师查询名下学生列表
     * 返回包含学生姓名、课题名称的 VO 列表
     */
    public List<TeacherStudentVO> getMyStudents() {
        // 1. 获取当前用户ID作为 teacherId
        long teacherId = StpUtil.getLoginIdAsLong();

        // 2. 查询名下学生绑定列表
        List<TeacherStudent> list = teacherStudentMapper.selectByTeacherId(teacherId);
        if (list == null || list.isEmpty()) {
            return new ArrayList<>();
        }

        // 3. 组装 VO 列表，填充学生姓名与课题名称
        List<TeacherStudentVO> result = new ArrayList<>(list.size());
        for (TeacherStudent ts : list) {
            TeacherStudentVO vo = new TeacherStudentVO();
            vo.setId(ts.getId());
            vo.setTeacherId(ts.getTeacherId());
            vo.setStudentId(ts.getStudentId());
            vo.setTopicId(ts.getTopicId());
            vo.setBindTime(ts.getBindTime());
            vo.setStatus(ts.getStatus());
            vo.setCreateTime(ts.getCreateTime());

            // 教师姓名（当前登录用户）
            User teacher = userMapper.selectById(ts.getTeacherId());
            if (teacher != null) {
                vo.setTeacherName(teacher.getRealName());
            }

            // 学生姓名
            User student = userMapper.selectById(ts.getStudentId());
            if (student != null) {
                vo.setStudentName(student.getRealName());
            }

            // 课题名称
            if (ts.getTopicId() != null) {
                Topic topic = topicMapper.selectById(ts.getTopicId());
                if (topic != null) {
                    vo.setTopicTitle(topic.getTitle());
                }
            }

            result.add(vo);
        }
        return result;
    }

    /**
     * 学生查询本人导师信息
     * 返回包含导师姓名、课题名称的 VO；若未绑定则返回 null（由 Controller 处理）
     */
    public TeacherStudentVO getMyAdvisor() {
        // 1. 获取当前用户ID作为 studentId
        long studentId = StpUtil.getLoginIdAsLong();

        // 2. 查询本人导师绑定记录
        TeacherStudent ts = teacherStudentMapper.selectByStudentId(studentId);
        if (ts == null) {
            return null;
        }

        // 3. 组装 VO，填充导师姓名与课题名称
        TeacherStudentVO vo = new TeacherStudentVO();
        vo.setId(ts.getId());
        vo.setTeacherId(ts.getTeacherId());
        vo.setStudentId(ts.getStudentId());
        vo.setTopicId(ts.getTopicId());
        vo.setBindTime(ts.getBindTime());
        vo.setStatus(ts.getStatus());
        vo.setCreateTime(ts.getCreateTime());

        // 导师姓名
        User teacher = userMapper.selectById(ts.getTeacherId());
        ThrowUtils.throwIf(teacher == null, GlobalErrorCode.NOT_FOUND_ERROR, "导师信息不存在");
        vo.setTeacherName(teacher.getRealName());

        // 学生姓名
        User student = userMapper.selectById(ts.getStudentId());
        if (student != null) {
            vo.setStudentName(student.getRealName());
        }

        // 课题名称
        if (ts.getTopicId() != null) {
            Topic topic = topicMapper.selectById(ts.getTopicId());
            if (topic != null) {
                vo.setTopicTitle(topic.getTitle());
            }
        }

        return vo;
    }
}
