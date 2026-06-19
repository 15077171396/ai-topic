-- ============================================================
-- 高校AI智能毕设管理系统 - 文档管理模块 SQL 脚本
-- 模块：文档管理（document / document_history）
-- 数据库：MySQL 8.0
-- 字符集：utf8mb4
-- 依赖：init.sql 已创建 user / role / permission / role_permission
--       topic_module.sql 已创建 teacher_student（师生绑定关系）
-- ============================================================

-- 强制客户端连接字符集为 utf8mb4，防止 Windows 下 mysql 客户端默认 gbk 导致中文写入 ??? 乱码
SET NAMES utf8mb4;

USE ai_topic;

-- ============================================================
-- 一、建表 DDL
-- ============================================================

-- 删除顺序：先删除子表（被引用表），再删除父表
-- 本系统不使用物理外键，但保持"子表先删"的良好习惯，便于未来扩展
DROP TABLE IF EXISTS document_history;
DROP TABLE IF EXISTS document;

-- 1. 文档主表（含版本控制、定稿锁定、批阅意见；type 区分任务书/开题/中期/终稿）
CREATE TABLE document (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    student_id BIGINT NOT NULL,
    teacher_id BIGINT NOT NULL COMMENT '当前负责导师ID（冗余，便于查询）',
    type VARCHAR(20) NOT NULL COMMENT 'TASK_BOOK(任务书), PROPOSAL(开题), MIDTERM(中期), FINAL(终稿)',
    doc_version INT DEFAULT 1 COMMENT '文档业务版本号（V1, V2...）',
    file_url VARCHAR(500) COMMENT '存储路径（COS/MinIO）',
    file_name VARCHAR(200) COMMENT '原始文件名',
    file_size BIGINT COMMENT '文件大小（字节）',
    status VARCHAR(20) DEFAULT 'DRAFT' COMMENT 'DRAFT, SUBMITTED, APPROVED, RETURNED, FINALIZED, UNLOCKED',
    is_locked TINYINT DEFAULT 0 COMMENT '编辑锁定：1锁定（定稿/归档） 0可编辑',
    submit_time DATETIME COMMENT '当前版本提交时间',
    approval_time DATETIME COMMENT '批阅时间',
    comment TEXT COMMENT '导师批阅意见/评语',
    parent_id BIGINT COMMENT '父文档ID（历史追溯，指向上一版本）',
    last_modified_by VARCHAR(20) COMMENT '最后修改人角色：TEACHER导师下达/STUDENT学生修改上传（任务书场景区分待确认/待审核）',
    version INT DEFAULT 0,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_student_type (student_id, type),
    INDEX idx_teacher (teacher_id),
    INDEX idx_status (status),
    INDEX idx_parent (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='文档主表';

-- 2. 文档历史版本表（每次提交/批阅生成快照，支持版本回溯与抽检打包）
CREATE TABLE document_history (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    doc_id BIGINT NOT NULL COMMENT '关联document.id',
    doc_version INT NOT NULL COMMENT '该历史版本号',
    file_url VARCHAR(500),
    file_name VARCHAR(200),
    file_size BIGINT,
    status VARCHAR(20) COMMENT '提交时的状态',
    submit_time DATETIME,
    version INT DEFAULT 0,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_doc (doc_id),
    INDEX idx_doc_version (doc_id, doc_version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='文档历史版本表';

-- 3. 师生指导日志表（记录师生围绕文档的所有交互历史，形成指导过程时间线）
CREATE TABLE guidance_log (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    doc_id BIGINT NOT NULL COMMENT '关联document.id',
    student_id BIGINT NOT NULL COMMENT '学生ID',
    teacher_id BIGINT NOT NULL COMMENT '导师ID',
    doc_type VARCHAR(20) NOT NULL COMMENT '文档类型：TASK_BOOK/PROPOSAL/MIDTERM/FINAL',
    doc_version INT COMMENT '文档版本号',
    operator_id BIGINT NOT NULL COMMENT '操作人ID',
    operator_role VARCHAR(20) NOT NULL COMMENT '操作人角色：STUDENT/TEACHER/SECRETARY',
    action VARCHAR(30) NOT NULL COMMENT '操作类型（见 GuidanceActionEnum）',
    comment TEXT COMMENT '批阅意见/修改说明/退回理由',
    file_url VARCHAR(500) COMMENT '文件URL（如该操作涉及文件变更）',
    file_name VARCHAR(200) COMMENT '文件名',
    version INT DEFAULT 0,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_doc (doc_id),
    INDEX idx_student (student_id),
    INDEX idx_teacher (teacher_id),
    INDEX idx_create_time (create_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='师生指导日志表';

-- ============================================================
-- 二、角色-权限关联
-- init.sql 中已存在文档管理按钮权限（4011-4046）及菜单权限（400-404）：
--   4011 document:taskbook:issue      4012 document:taskbook:withdraw   4013 document:taskbook:confirm
--   4021 document:proposal:submit     4022 document:proposal:withdraw   4023 document:proposal:review
--   4031 document:midterm:submit      4032 document:midterm:review
--   4041 document:final:submit        4042 document:final:finalize      4043 document:final:unlockApply
--   4044 document:final:unlockApprove 4045 document:final:forceUnlock   4046 document:urge
--   400  document:menu  401 document:taskbook  402 document:proposal  403 document:midterm  404 document:final
-- 使用子查询按权限 code 关联，避免硬编码 permission_id
-- 使用 INSERT IGNORE 避免重复分配（init.sql 中 ADMIN 角色已分配全部权限）
-- ============================================================

-- 2.1 学生（STUDENT, role_id=1）：提交开题/中期/终稿、撤回开题、解锁申请、确认任务书、菜单访问
INSERT IGNORE INTO role_permission (role_id, permission_id)
SELECT 1, id FROM permission WHERE code IN (
    'document:proposal:submit', 'document:proposal:withdraw',
    'document:midterm:submit',
    'document:final:submit', 'document:final:unlockApply',
    'document:taskbook:confirm', 'document:taskbook:studentModify',
    'document:menu', 'document:taskbook', 'document:proposal', 'document:midterm', 'document:final'
);

-- 2.2 指导教师（ADVISOR, role_id=2）：下达/撤回任务书、批阅开题/中期、定稿确认、解锁审批、催交、菜单访问
INSERT IGNORE INTO role_permission (role_id, permission_id)
SELECT 2, id FROM permission WHERE code IN (
    'document:taskbook:issue', 'document:taskbook:withdraw', 'document:taskbook:review',
    'document:proposal:review',
    'document:midterm:review',
    'document:final:finalize', 'document:final:unlockApprove',
    'document:urge',
    'document:menu', 'document:taskbook', 'document:proposal', 'document:midterm', 'document:final'
);

-- 2.3 专业负责人（DEPT_HEAD, role_id=3）：仅菜单访问（只读，无按钮权限）
INSERT IGNORE INTO role_permission (role_id, permission_id)
SELECT 3, id FROM permission WHERE code IN (
    'document:menu', 'document:taskbook', 'document:proposal', 'document:midterm', 'document:final'
);

-- 2.4 教学秘书（SECRETARY, role_id=4）：强制解锁、菜单访问
INSERT IGNORE INTO role_permission (role_id, permission_id)
SELECT 4, id FROM permission WHERE code IN (
    'document:final:forceUnlock',
    'document:menu', 'document:taskbook', 'document:proposal', 'document:midterm', 'document:final'
);

-- ============================================================
-- 三、测试数据
-- 为 student001（user.id=2）与 teacher001（user.id=3）插入文档测试数据
-- 场景：任务书已确认（APPROVED），开题报告尚未提交（DRAFT）
-- ============================================================

-- 3.1 任务书（TASK_BOOK）：导师已下达，学生已确认，状态 APPROVED
INSERT INTO document (student_id, teacher_id, type, doc_version, file_url, file_name, file_size, status, is_locked, submit_time, approval_time, comment) VALUES
(2, 3, 'TASK_BOOK', 1,
 'https://cos.example.com/document/2/taskbook_v1.docx',
 '任务书_张三_v1.docx',
 102400,
 'APPROVED',
 0,
 '2025-03-10 14:30:00',
 '2025-03-11 09:15:00',
 '任务书内容完整，研究目标明确，技术路线可行，同意按此任务书开展毕设工作。');

-- 3.2 开题报告（PROPOSAL）：学生尚未提交，状态 DRAFT
INSERT INTO document (student_id, teacher_id, type, doc_version, file_url, file_name, file_size, status, is_locked) VALUES
(2, 3, 'PROPOSAL', 1,
 NULL,
 NULL,
 NULL,
 'DRAFT',
 0);

-- ============================================================
-- 初始化完成
-- ============================================================
-- 本脚本执行后：
--   1. 文档管理模块 2 张业务表已建立（document / document_history）
--   2. 学生 / 指导教师 / 专业负责人 / 教学秘书 4 个角色的文档相关权限已分配
--      （ADMIN 角色已在 init.sql 中分配全部权限，INTEGRATION_ADMIN 不涉及文档业务）
--   3. student001 名下已有 2 条测试文档：
--      - 任务书（TASK_BOOK）：APPROVED 状态，导师已批阅
--      - 开题报告（PROPOSAL）：DRAFT 状态，待学生提交
-- ============================================================
