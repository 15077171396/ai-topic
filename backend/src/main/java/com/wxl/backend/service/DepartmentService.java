package com.wxl.backend.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.wxl.backend.converter.DepartmentConverter;
import com.wxl.backend.enums.GlobalErrorCode;
import com.wxl.backend.exception.ThrowUtils;
import com.wxl.backend.mapper.DepartmentMapper;
import com.wxl.backend.model.dto.DepartmentSaveRequest;
import com.wxl.backend.model.entity.Department;
import com.wxl.backend.model.vo.DepartmentTreeVO;
import jakarta.annotation.Resource;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 院系服务
 */
@Service
public class DepartmentService {

    @Resource
    private DepartmentMapper departmentMapper;

    @Resource
    private DepartmentConverter departmentConverter;

    /**
     * 查询院系树
     */
    public List<DepartmentTreeVO> tree() {
        List<Department> all = departmentMapper.selectList(new LambdaQueryWrapper<Department>()
                .eq(Department::getStatus, 1)
                .orderByAsc(Department::getSortOrder));
        List<DepartmentTreeVO> voList = all.stream().map(departmentConverter::toTreeVO).collect(Collectors.toList());
        return buildTree(voList);
    }

    private List<DepartmentTreeVO> buildTree(List<DepartmentTreeVO> list) {
        Map<Long, List<DepartmentTreeVO>> parentMap = list.stream()
                .collect(Collectors.groupingBy(vo -> vo.getParentId() == null ? 0L : vo.getParentId()));

        List<DepartmentTreeVO> roots = parentMap.getOrDefault(0L, new ArrayList<>());
        for (DepartmentTreeVO vo : list) {
            vo.setChildren(parentMap.getOrDefault(vo.getId(), new ArrayList<>()));
        }
        return roots;
    }

    /**
     * 新增院系
     */
    public void add(DepartmentSaveRequest request) {
        Long count = departmentMapper.selectCount(new LambdaQueryWrapper<Department>().eq(Department::getCode, request.getCode()));
        ThrowUtils.throwIf(count > 0, GlobalErrorCode.BUSINESS_ERROR, "院系编码已存在");

        Department department = departmentConverter.toEntity(request);
        if (department.getStatus() == null) {
            department.setStatus(1);
        }
        if (department.getParentId() == null) {
            department.setParentId(0L);
        }
        departmentMapper.insert(department);
    }

    /**
     * 编辑院系
     */
    public void update(DepartmentSaveRequest request) {
        Department department = departmentMapper.selectById(request.getId());
        ThrowUtils.throwIf(department == null, GlobalErrorCode.NOT_FOUND_ERROR, "院系不存在");

        departmentConverter.updateEntity(request, department);
        departmentMapper.updateById(department);
    }

    /**
     * 删除院系
     */
    public void delete(Long id) {
        Department department = departmentMapper.selectById(id);
        ThrowUtils.throwIf(department == null, GlobalErrorCode.NOT_FOUND_ERROR, "院系不存在");

        Long childCount = departmentMapper.selectCount(new LambdaQueryWrapper<Department>().eq(Department::getParentId, id));
        ThrowUtils.throwIf(childCount > 0, GlobalErrorCode.BUSINESS_ERROR, "存在子院系，不允许删除");

        departmentMapper.deleteById(id);
    }
}
