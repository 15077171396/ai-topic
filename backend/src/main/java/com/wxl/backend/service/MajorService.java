package com.wxl.backend.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.wxl.backend.converter.MajorConverter;
import com.wxl.backend.enums.GlobalErrorCode;
import com.wxl.backend.exception.ThrowUtils;
import com.wxl.backend.mapper.DepartmentMapper;
import com.wxl.backend.mapper.MajorMapper;
import com.wxl.backend.model.dto.MajorSaveRequest;
import com.wxl.backend.model.entity.Department;
import com.wxl.backend.model.entity.Major;
import com.wxl.backend.model.vo.MajorVO;
import jakarta.annotation.Resource;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 专业服务
 */
@Service
public class MajorService {

    @Resource
    private MajorMapper majorMapper;

    @Resource
    private DepartmentMapper departmentMapper;

    @Resource
    private MajorConverter majorConverter;

    /**
     * 查询专业列表（可选按院系筛选）
     */
    public List<MajorVO> list(Long deptId) {
        LambdaQueryWrapper<Major> wrapper = new LambdaQueryWrapper<Major>()
                .eq(Major::getStatus, 1)
                .orderByAsc(Major::getSortOrder);
        if (deptId != null) {
            wrapper.eq(Major::getDeptId, deptId);
        }
        List<Major> majors = majorMapper.selectList(wrapper);
        List<MajorVO> voList = majors.stream().map(majorConverter::toVO).collect(Collectors.toList());

        // 填充院系名称
        if (!voList.isEmpty()) {
            List<Long> deptIds = majors.stream().map(Major::getDeptId).distinct().collect(Collectors.toList());
            Map<Long, String> deptMap = departmentMapper.selectBatchIds(deptIds).stream()
                    .collect(Collectors.toMap(Department::getId, Department::getName));
            for (MajorVO vo : voList) {
                vo.setDeptName(deptMap.get(vo.getDeptId()));
            }
        }
        return voList;
    }

    /**
     * 新增专业
     */
    public void add(MajorSaveRequest request) {
        Long count = majorMapper.selectCount(new LambdaQueryWrapper<Major>().eq(Major::getCode, request.getCode()));
        ThrowUtils.throwIf(count > 0, GlobalErrorCode.BUSINESS_ERROR, "专业编码已存在");

        Major major = majorConverter.toEntity(request);
        if (major.getStatus() == null) {
            major.setStatus(1);
        }
        majorMapper.insert(major);
    }

    /**
     * 编辑专业
     */
    public void update(MajorSaveRequest request) {
        Major major = majorMapper.selectById(request.getId());
        ThrowUtils.throwIf(major == null, GlobalErrorCode.NOT_FOUND_ERROR, "专业不存在");

        majorConverter.updateEntity(request, major);
        majorMapper.updateById(major);
    }

    /**
     * 删除专业
     */
    public void delete(Long id) {
        Major major = majorMapper.selectById(id);
        ThrowUtils.throwIf(major == null, GlobalErrorCode.NOT_FOUND_ERROR, "专业不存在");
        majorMapper.deleteById(id);
    }
}
