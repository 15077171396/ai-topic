package com.wxl.backend.enums;

/**
 * 师生指导日志操作类型枚举
 * <p>
 * 定义师生围绕文档交互的所有操作类型，用于 guidance_log.action 字段。
 * </p>
 */
public enum GuidanceActionEnum {

    // 任务书相关
    TASK_BOOK_ISSUE("TASK_BOOK_ISSUE", "导师下达任务书"),
    TASK_BOOK_WITHDRAW("TASK_BOOK_WITHDRAW", "导师撤回任务书"),
    TASK_BOOK_STUDENT_MODIFY("TASK_BOOK_STUDENT_MODIFY", "学生修改上传任务书"),
    TASK_BOOK_REVIEW_PASS("TASK_BOOK_REVIEW_PASS", "导师审核任务书通过"),
    TASK_BOOK_REVIEW_RETURN("TASK_BOOK_REVIEW_RETURN", "导师审核任务书退回"),
    TASK_BOOK_CONFIRM("TASK_BOOK_CONFIRM", "学生确认任务书"),

    // 通用文档流程（统一支持所有文档类型：导师下发→学生上传→导师审核→循环）
    DOCUMENT_ISSUE("DOCUMENT_ISSUE", "导师下发文档"),
    DOCUMENT_WITHDRAW("DOCUMENT_WITHDRAW", "导师撤回文档"),
    STUDENT_UPLOAD("STUDENT_UPLOAD", "学生上传文档"),
    DOCUMENT_REVIEW_PASS("DOCUMENT_REVIEW_PASS", "导师审核通过"),
    DOCUMENT_REVIEW_RETURN("DOCUMENT_REVIEW_RETURN", "导师审核退回"),

    // 开题/中期/论文相关（保留兼容）
    SUBMIT("SUBMIT", "学生提交文档"),
    CANCEL("CANCEL", "学生撤回文档"),
    REVIEW_PASS("REVIEW_PASS", "导师批阅通过"),
    REVIEW_RETURN("REVIEW_RETURN", "导师批阅退回"),
    FINALIZE("FINALIZE", "导师定稿确认"),

    // 解锁相关
    UNLOCK_APPLY("UNLOCK_APPLY", "学生申请解锁"),
    UNLOCK_APPROVE("UNLOCK_APPROVE", "导师同意解锁"),
    UNLOCK_REJECT("UNLOCK_REJECT", "导师驳回解锁"),
    FORCE_UNLOCK("FORCE_UNLOCK", "教学秘书强制解锁");

    private final String code;
    private final String desc;

    GuidanceActionEnum(String code, String desc) {
        this.code = code;
        this.desc = desc;
    }

    public String getCode() {
        return code;
    }

    public String getDesc() {
        return desc;
    }
}
