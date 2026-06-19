package com.wxl.backend.service;

import com.wxl.backend.enums.MessageTypeEnum;
import com.wxl.backend.mapper.MessageMapper;
import com.wxl.backend.model.entity.Message;
import jakarta.annotation.Resource;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * 消息通知服务
 * 当前实现：保存消息到数据库 + 日志打印
 * 后续实现：接入 RabbitMQ 异步发送站内信、邮件、企业微信、短信
 */
@Slf4j
@Service
public class MessageService {

    @Resource
    private MessageMapper messageMapper;

    /**
     * 发送系统站内信
     * @param receiverId 接收者ID
     * @param title 标题
     * @param content 内容
     */
    public void sendSystemMessage(Long receiverId, String title, String content) {
        sendNotification(receiverId, title, content, MessageTypeEnum.SYSTEM);
    }

    /**
     * 发送通知（通用方法）
     * @param receiverId 接收者ID
     * @param title 标题
     * @param content 内容
     * @param type 消息类型
     */
    public void sendNotification(Long receiverId, String title, String content, MessageTypeEnum type) {
        // TODO: 后续接入 MQ 异步发送
        log.info("[消息通知] 类型={}, 接收者ID={}, 标题={}, 内容={}", type.getDesc(), receiverId, title, content);

        Message message = new Message();
        message.setSenderId(0L); // 0表示系统
        message.setReceiverId(receiverId);
        message.setTitle(title);
        message.setContent(content);
        message.setType(type.getCode());
        message.setChannel("站内信");
        message.setStatus("UNREAD");
        messageMapper.insert(message);
    }

    /**
     * 发送选题申请通知给导师
     */
    public void notifyAdvisorTopicApply(Long advisorId, String studentName, String topicTitle) {
        String title = "新的选题申请";
        String content = String.format("学生【%s】申请了您的课题【%s】，请及时审核。", studentName, topicTitle);
        sendSystemMessage(advisorId, title, content);
    }

    /**
     * 发送选题审核结果通知给学生
     */
    public void notifyStudentApplyResult(Long studentId, String topicTitle, boolean approved, String reason) {
        String title = approved ? "选题申请已通过" : "选题申请已驳回";
        String content = approved
                ? String.format("您的课题【%s】申请已通过，师生关系已绑定。", topicTitle)
                : String.format("您的课题【%s】申请已被驳回，原因：%s", topicTitle, reason != null ? reason : "无");
        sendSystemMessage(studentId, title, content);
    }

    /**
     * 发送课题审核结果通知给教师
     */
    public void notifyTeacherTopicReview(Long teacherId, String topicTitle, boolean approved, String reason) {
        String title = approved ? "课题审核已通过" : "课题审核已驳回";
        String content = approved
                ? String.format("您的课题【%s】已通过专业负责人审核，已入库可供学生选题。", topicTitle)
                : String.format("您的课题【%s】已被专业负责人驳回，原因：%s", topicTitle, reason != null ? reason : "无");
        sendSystemMessage(teacherId, title, content);
    }

    /**
     * 发送课题提交审核通知给专业负责人
     */
    public void notifyDeptHeadTopicSubmit(Long deptHeadId, String teacherName, String topicTitle) {
        String title = "新的课题待审核";
        String content = String.format("教师【%s】提交了课题【%s】待审核。", teacherName, topicTitle);
        sendSystemMessage(deptHeadId, title, content);
    }

    /**
     * 发送超时驳回通知给学生
     */
    public void notifyStudentTimeoutReject(Long studentId, String topicTitle) {
        String title = "选题申请已超时驳回";
        String content = String.format("您的课题【%s】申请因超时未审核已被系统自动驳回。", topicTitle);
        sendSystemMessage(studentId, title, content);
    }

    /**
     * 发送文档提交通知给导师
     */
    public void notifyAdvisorDocumentSubmit(Long advisorId, String studentName, String docTypeDesc, String studentId) {
        String title = "新的文档待批阅";
        String content = String.format("学生【%s】提交了%s，请及时批阅。", studentName, docTypeDesc);
        sendSystemMessage(advisorId, title, content);
    }

    /**
     * 发送文档批阅结果通知给学生
     */
    public void notifyStudentDocumentReview(Long studentId, String docTypeDesc, boolean approved, String comment) {
        String title = approved ? "文档批阅通过" : "文档退回修改";
        String content = approved
                ? String.format("您的%s已通过批阅。", docTypeDesc)
                : String.format("您的%s被退回修改，意见：%s", docTypeDesc, comment != null ? comment : "无");
        sendSystemMessage(studentId, title, content);
    }

    /**
     * 发送任务书下达通知给学生
     */
    public void notifyStudentTaskBook(Long studentId, String teacherName) {
        String title = "任务书已下达";
        String content = String.format("导师【%s】已下达任务书，请及时确认签收。", teacherName);
        sendSystemMessage(studentId, title, content);
    }

    /**
     * 发送文档催交通知给学生
     */
    public void notifyStudentUrge(Long studentId, String teacherName, String docTypeDesc) {
        String title = "文档催交通知";
        String content = String.format("导师【%s】提醒您尽快提交%s。", teacherName, docTypeDesc);
        sendSystemMessage(studentId, title, content);
    }

    /**
     * 发送定稿解锁申请结果通知给学生
     */
    public void notifyStudentUnlockResult(Long studentId, boolean approved, String reason) {
        String title = approved ? "解锁申请已通过" : "解锁申请已驳回";
        String content = approved
                ? "您的定稿解锁申请已通过，可重新编辑提交。"
                : String.format("您的定稿解锁申请已被驳回，原因：%s", reason != null ? reason : "无");
        sendSystemMessage(studentId, title, content);
    }

    /**
     * 发送文档定稿通知给学生
     */
    public void notifyStudentFinalized(Long studentId, String docTypeDesc) {
        String title = "文档已定稿";
        String content = String.format("您的%s已被导师定稿确认，已锁定编辑权限。", docTypeDesc);
        sendSystemMessage(studentId, title, content);
    }
}
