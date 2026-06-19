-- =====================================================================
-- 文档管理模块增量升级脚本
-- 适用场景：在已部署 document 表的数据库上增量升级，新增师生指导日志
--           与任务书学生修改上传能力
-- 包含内容：
--   1. document 表新增 last_modified_by 字段
--   2. 新增 guidance_log 师生指导日志表
--   3. 新增权限码 document:taskbook:studentModify / document:taskbook:review
--   4. 学生/导师角色分配新权限
-- 执行方式：在 MySQL 8.0 客户端直接执行本脚本
-- =====================================================================

-- ----------------------------
-- 1. document 表新增 last_modified_by 字段
-- 用于任务书场景区分最后修改人：TEACHER（导师下达）/ STUDENT（学生修改上传）
-- ----------------------------
ALTER TABLE `document`
    ADD COLUMN `last_modified_by` VARCHAR(20) NULL DEFAULT NULL COMMENT '最后修改人角色：TEACHER/STUDENT（任务书场景区分待确认/待审核）' AFTER `parent_id`;

-- 历史任务书数据回填：已存在的 SUBMITTED 状态任务书默认视为导师下达
UPDATE `document`
SET `last_modified_by` = 'TEACHER'
WHERE `type` = 'TASK_BOOK'
  AND `status` = 'SUBMITTED'
  AND `last_modified_by` IS NULL;


-- ----------------------------
-- 2. 新增 guidance_log 师生指导日志表
-- 记录师生围绕文档的所有交互历史（下达、提交、批阅、退回、定稿、解锁等）
-- ----------------------------
CREATE TABLE IF NOT EXISTS `guidance_log` (
    `id`            BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键ID',
    `doc_id`        BIGINT       NOT NULL COMMENT '文档ID（关联 document.id）',
    `student_id`    BIGINT       NOT NULL COMMENT '学生ID',
    `teacher_id`    BIGINT       NOT NULL COMMENT '导师ID',
    `doc_type`      VARCHAR(20)  NOT NULL COMMENT '文档类型：TASK_BOOK/PROPOSAL/MIDTERM/FINAL',
    `doc_version`   INT          NULL DEFAULT NULL COMMENT '文档版本号',
    `operator_id`   BIGINT       NOT NULL COMMENT '操作人ID',
    `operator_role` VARCHAR(20)  NOT NULL COMMENT '操作人角色：TEACHER/STUDENT/ADMIN',
    `action`        VARCHAR(50)  NOT NULL COMMENT '操作类型（GuidanceActionEnum code）',
    `comment`       TEXT         NULL COMMENT '操作备注/意见',
    `file_url`      VARCHAR(500) NULL DEFAULT NULL COMMENT '附件URL',
    `file_name`     VARCHAR(255) NULL DEFAULT NULL COMMENT '附件文件名',
    `create_time`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    `is_deleted`    TINYINT      NOT NULL DEFAULT 0 COMMENT '逻辑删除：0未删除 1已删除',
    `version`       INT          NOT NULL DEFAULT 0 COMMENT '乐观锁版本号',
    PRIMARY KEY (`id`),
    KEY `idx_doc_id` (`doc_id`),
    KEY `idx_student_id` (`student_id`),
    KEY `idx_teacher_id` (`teacher_id`),
    KEY `idx_action` (`action`),
    KEY `idx_create_time` (`create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='师生指导日志表';


-- ----------------------------
-- 3. 新增权限码
-- 权限ID 4014、4015（如已存在请忽略报错）
-- ----------------------------
INSERT IGNORE INTO `permission` (`id`, `parent_id`, `name`, `code`, `type`, `sort_order`)
VALUES (4014, 401, '学生修改任务书', 'document:taskbook:studentModify', 2, 4);

INSERT IGNORE INTO `permission` (`id`, `parent_id`, `name`, `code`, `type`, `sort_order`)
VALUES (4015, 401, '审核任务书', 'document:taskbook:review', 2, 5);


-- ----------------------------
-- 4. 角色权限分配
-- 学生角色（role_id=1）分配 document:taskbook:studentModify
-- 导师角色（role_id=2）分配 document:taskbook:review
-- 注意：role_id 对应 init.sql 中的角色定义（1=学生, 2=指导教师）
-- ----------------------------
INSERT IGNORE INTO `role_permission` (`role_id`, `permission_id`)
VALUES (1, 4014);

INSERT IGNORE INTO `role_permission` (`role_id`, `permission_id`)
VALUES (2, 4015);
