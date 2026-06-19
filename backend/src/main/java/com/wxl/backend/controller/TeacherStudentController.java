package com.wxl.backend.controller;

import com.wxl.backend.model.vo.TeacherStudentVO;
import com.wxl.backend.service.TeacherStudentService;
import com.wxl.backend.utils.ResultUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.annotation.Resource;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 师生绑定控制器
 */
@RestController
@RequestMapping("/teacherStudent")
@Tag(name = "师生绑定", description = "教师查询名下学生、学生查询本人导师")
public class TeacherStudentController {

    @Resource
    private TeacherStudentService teacherStudentService;

    @GetMapping("/myStudents")
    @Operation(summary = "教师查询名下学生")
    public ResultUtils<List<TeacherStudentVO>> getMyStudents() {
        return ResultUtils.success(teacherStudentService.getMyStudents());
    }

    @GetMapping("/myAdvisor")
    @Operation(summary = "学生查询本人导师")
    public ResultUtils<TeacherStudentVO> getMyAdvisor() {
        return ResultUtils.success(teacherStudentService.getMyAdvisor());
    }
}
