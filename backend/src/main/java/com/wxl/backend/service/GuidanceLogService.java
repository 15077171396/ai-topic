package com.wxl.backend.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.wxl.backend.enums.GuidanceActionEnum;
import com.wxl.backend.mapper.GuidanceLogMapper;
import com.wxl.backend.mapper.UserMapper;
import com.wxl.backend.model.entity.GuidanceLog;
import com.wxl.backend.model.entity.User;
import com.wxl.backend.model.vo.GuidanceLogVO;
import jakarta.annotation.Resource;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 师生指导日志服务
 * <p>
 * 记录师生围绕文档的所有交互历史，形成完整的指导过程时间线。
 * 日志记录方法 {@link #recordLog} 不开启独立事务，由调用方的事务控制，
 * 确保业务操作与日志记录在同一事务内（业务失败则日志一并回滚）。
 * </p>
 */
@Slf4j
@Service
public class GuidanceLogService {

    @Resource
    private GuidanceLogMapper guidanceLogMapper;

    @Resource
    private UserMapper userMapper;

    /**
     * 记录指导日志（无独立事务，由调用方事务控制）
     *
     * @param docId        文档ID
     * @param studentId    学生ID
     * @param teacherId    导师ID
     * @param docType      文档类型
     * @param docVersion   文档版本号
     * @param operatorId   操作人ID
     * @param operatorRole 操作人角色（STUDENT/TEACHER/SECRETARY）
     * @param action       操作类型
     * @param comment      批阅意见/修改说明
     * @param fileUrl      文件URL（如涉及文件变更）
     * @param fileName     文件名
     */
    public void recordLog(Long docId, Long studentId, Long teacherId, String docType,
                          Integer docVersion, Long operatorId, String operatorRole,
                          GuidanceActionEnum action, String comment,
                          String fileUrl, String fileName) {
        GuidanceLog logEntry = new GuidanceLog();
        logEntry.setDocId(docId);
        logEntry.setStudentId(studentId);
        logEntry.setTeacherId(teacherId);
        logEntry.setDocType(docType);
        logEntry.setDocVersion(docVersion);
        logEntry.setOperatorId(operatorId);
        logEntry.setOperatorRole(operatorRole);
        logEntry.setAction(action.getCode());
        logEntry.setComment(comment);
        logEntry.setFileUrl(fileUrl);
        logEntry.setFileName(fileName);
        guidanceLogMapper.insert(logEntry);
        log.debug("[指导日志] docId={}, action={}, operator={}", docId, action.getCode(), operatorId);
    }

    /**
     * 按文档ID查询指导日志列表（按时间正序，形成时间线）
     *
     * @param docId 文档ID
     * @return 指导日志 VO 列表（含操作人姓名）
     */
    public List<GuidanceLogVO> getGuidanceLogByDocId(Long docId) {
        List<GuidanceLog> logs = guidanceLogMapper.selectList(
                new LambdaQueryWrapper<GuidanceLog>()
                        .eq(GuidanceLog::getDocId, docId)
                        .orderByAsc(GuidanceLog::getCreateTime)
        );
        if (logs.isEmpty()) {
            return new ArrayList<>();
        }

        // 批量查询涉及的用户姓名（学生、导师、操作人）
        Map<Long, String> userNameMap = new HashMap<>();
        for (GuidanceLog l : logs) {
            collectUserId(userNameMap, l.getStudentId());
            collectUserId(userNameMap, l.getTeacherId());
            collectUserId(userNameMap, l.getOperatorId());
        }
        if (!userNameMap.isEmpty()) {
            List<User> users = userMapper.selectBatchIds(userNameMap.keySet());
            for (User u : users) {
                userNameMap.put(u.getId(), u.getRealName());
            }
        }

        // 转换 VO
        List<GuidanceLogVO> voList = new ArrayList<>(logs.size());
        for (GuidanceLog l : logs) {
            GuidanceLogVO vo = new GuidanceLogVO();
            vo.setId(l.getId());
            vo.setDocId(l.getDocId());
            vo.setStudentId(l.getStudentId());
            vo.setStudentName(userNameMap.getOrDefault(l.getStudentId(), ""));
            vo.setTeacherId(l.getTeacherId());
            vo.setTeacherName(userNameMap.getOrDefault(l.getTeacherId(), ""));
            vo.setDocType(l.getDocType());
            vo.setDocVersion(l.getDocVersion());
            vo.setOperatorId(l.getOperatorId());
            vo.setOperatorName(userNameMap.getOrDefault(l.getOperatorId(), ""));
            vo.setOperatorRole(l.getOperatorRole());
            vo.setAction(l.getAction());
            vo.setComment(l.getComment());
            vo.setFileUrl(l.getFileUrl());
            vo.setFileName(l.getFileName());
            vo.setCreateTime(l.getCreateTime());
            voList.add(vo);
        }
        return voList;
    }

    private void collectUserId(Map<Long, String> map, Long userId) {
        if (userId != null) {
            map.putIfAbsent(userId, "");
        }
    }
}
