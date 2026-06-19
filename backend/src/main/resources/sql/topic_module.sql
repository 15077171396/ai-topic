-- ============================================================
-- 高校AI智能毕设管理系统 - 课题管理模块 SQL 脚本
-- 模块：课题管理（topic / topic_apply / teacher_student / message / audit_log）
-- 数据库：MySQL 8.0
-- 字符集：utf8mb4
-- 依赖：init.sql 已创建 department / major / user / role / permission / user_role / role_permission / user_profile
-- ============================================================

-- 强制客户端连接字符集为 utf8mb4，防止 Windows 下 mysql 客户端默认 gbk 导致中文写入 ??? 乱码
SET NAMES utf8mb4;

USE ai_topic;

-- ============================================================
-- 一、建表 DDL
-- ============================================================

-- 删除顺序：先删除子表（被引用表），再删除父表
-- 本系统不使用物理外键，但保持"子表先删"的良好习惯，便于未来扩展
DROP TABLE IF EXISTS audit_log;
DROP TABLE IF EXISTS message;
DROP TABLE IF EXISTS teacher_student;
DROP TABLE IF EXISTS topic_apply;
DROP TABLE IF EXISTS topic;

-- 1. 课题表（含三段式名额：quota_total / quota_used / quota_locked）
CREATE TABLE topic (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    teacher_id BIGINT NOT NULL COMMENT '指导教师ID（发布者）',
    dept_id BIGINT NOT NULL COMMENT '所属院系',
    major_id BIGINT COMMENT '所属专业（为空表示面向全校）',
    title VARCHAR(200) NOT NULL COMMENT '课题名称',
    description TEXT COMMENT '课题描述/背景',
    requirements TEXT COMMENT '对学生的要求/备注',
    quota_total INT DEFAULT 5 COMMENT '总容量',
    quota_used INT DEFAULT 0 COMMENT '已物理占用（通过审核）',
    quota_locked INT DEFAULT 0 COMMENT '逻辑锁定（待审核中）',
    status VARCHAR(20) DEFAULT 'DRAFT' COMMENT 'DRAFT, PENDING_REVIEW, APPROVED, REJECTED, FULL',
    source VARCHAR(20) DEFAULT 'TEACHER' COMMENT 'TEACHER教师申报, STUDENT自主申报',
    is_cross_major TINYINT DEFAULT 0 COMMENT '是否跨专业（1是，需双负责人会签）',
    ai_quality_score DECIMAL(5,2) COMMENT 'AI质量评估分',
    similarity_warning TINYINT DEFAULT 0 COMMENT '相似度预警（1触发）',
    similarity_threshold DECIMAL(5,2) DEFAULT 30.00 COMMENT '相似度阈值（%）',
    version INT DEFAULT 0,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_teacher (teacher_id),
    INDEX idx_dept_major (dept_id, major_id),
    INDEX idx_status (status),
    FULLTEXT INDEX ft_title_desc (title, description) WITH PARSER ngram
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='课题表';

-- 2. 选题申请表（学生发起选题申请，导师审核；含三段式名额锁的 quota_locked 流转）
CREATE TABLE topic_apply (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    student_id BIGINT NOT NULL,
    topic_id BIGINT NOT NULL,
    status VARCHAR(20) DEFAULT 'PENDING' COMMENT 'PENDING, APPROVED, REJECTED, CANCELLED, TIMEOUT_REJECTED',
    apply_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    reject_reason VARCHAR(255) COMMENT '驳回/撤回/超时原因',
    version INT DEFAULT 0,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_student (student_id),
    INDEX idx_topic (topic_id),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='选题申请表';

-- 3. 师生绑定表（导师审核通过后建立绑定关系；换导师时状态流转为 CHANGED）
CREATE TABLE teacher_student (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    teacher_id BIGINT NOT NULL,
    student_id BIGINT NOT NULL,
    topic_id BIGINT NOT NULL COMMENT '最终确定的课题',
    bind_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) DEFAULT 'ACTIVE' COMMENT 'ACTIVE, CHANGED, GRADUATED',
    version INT DEFAULT 0,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_teacher (teacher_id),
    INDEX idx_student (student_id),
    INDEX idx_topic (topic_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='师生绑定表';

-- 4. 消息通知表（站内信/邮件/企业微信/短信统一记录，异步 MQ 投递）
CREATE TABLE message (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    sender_id BIGINT DEFAULT 0 COMMENT '发送者ID（0为系统）',
    receiver_id BIGINT NOT NULL COMMENT '接收者ID',
    title VARCHAR(100) NOT NULL,
    content TEXT,
    type VARCHAR(20) DEFAULT 'SYSTEM' COMMENT 'SYSTEM, EMAIL, WECHAT, SMS',
    channel VARCHAR(20) COMMENT '实际发送渠道',
    status VARCHAR(20) DEFAULT 'UNREAD' COMMENT 'UNREAD, READ, DELETED',
    send_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    read_time DATETIME,
    version INT DEFAULT 0,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_receiver (receiver_id),
    INDEX idx_status (status),
    INDEX idx_send_time (send_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='消息通知表';

-- 5. 操作审计日志表（AOP 拦截 @AuditLog 注解写入，含 before/after JSON 快照，满足高校合规要求）
CREATE TABLE audit_log (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    operator_id BIGINT COMMENT '操作人ID',
    operator_name VARCHAR(50) COMMENT '操作人姓名',
    action VARCHAR(100) NOT NULL COMMENT '操作动作',
    module VARCHAR(50) NOT NULL COMMENT '所属模块',
    ip VARCHAR(45) COMMENT '客户端IP',
    user_agent VARCHAR(255) COMMENT '浏览器UA',
    request_url VARCHAR(255) COMMENT '请求URL',
    method VARCHAR(10) COMMENT 'HTTP方法',
    params JSON COMMENT '请求参数',
    before_snapshot JSON COMMENT '操作前数据快照',
    after_snapshot JSON COMMENT '操作后数据快照',
    diff_text TEXT COMMENT '变更摘要',
    cost_time BIGINT COMMENT '接口耗时（毫秒）',
    status TINYINT DEFAULT 1 COMMENT '1成功 0失败',
    version INT DEFAULT 0,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_operator (operator_id, create_time),
    INDEX idx_module (module),
    INDEX idx_action (action),
    INDEX idx_created (create_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='操作审计日志表';

-- ============================================================
-- 二、权限数据补充
-- init.sql 中已存在以下课题/选题按钮权限：
--   2011 topic:declare:submit   2021 topic:review:approve   2022 topic:review:reject
--   2031 topic:library:view     3001 topicApply:apply       3002 topicApply:cancel
--   3003 topicApply:approve     3004 topicApply:reject      3005 topicApply:batchApprove
-- 本脚本仅补充缺失的 3 个课题按钮权限（topic:edit / topic:delete / topic:submit）
-- 使用 INSERT IGNORE 防止重复插入
-- ============================================================

INSERT IGNORE INTO permission (id, parent_id, name, code, type, sort_order) VALUES
(2012, 201, '课题编辑', 'topic:edit', 2, 2),
(2013, 201, '课题删除', 'topic:delete', 2, 3),
(2014, 201, '课题提交审核', 'topic:submit', 2, 4);

-- ============================================================
-- 三、角色-权限关联
-- 使用子查询按权限 code 关联，避免硬编码 permission_id
-- 使用 INSERT IGNORE 避免重复分配（init.sql 中 ADMIN 角色已分配全部权限）
-- ============================================================

-- 3.1 学生（STUDENT, role_id=1）：选题申请、撤回、课题库浏览、菜单访问
INSERT IGNORE INTO role_permission (role_id, permission_id)
SELECT 1, id FROM permission WHERE code IN (
    'topicApply:apply', 'topicApply:cancel',
    'topic:library:view', 'topic:menu', 'topicApply:menu', 'topic:library'
);

-- 3.2 指导教师（ADVISOR, role_id=2）：课题申报/编辑/删除/提交、课题库浏览、选题审核（通过/驳回/批量）、菜单访问
INSERT IGNORE INTO role_permission (role_id, permission_id)
SELECT 2, id FROM permission WHERE code IN (
    'topic:declare:submit', 'topic:edit', 'topic:delete', 'topic:submit',
    'topic:library:view',
    'topicApply:approve', 'topicApply:reject', 'topicApply:batchApprove',
    'topic:menu', 'topic:declare', 'topic:review', 'topicApply:menu', 'topic:library'
);

-- 3.3 专业负责人（DEPT_HEAD, role_id=3）：课题审核通过/驳回、课题库浏览、菜单访问
INSERT IGNORE INTO role_permission (role_id, permission_id)
SELECT 3, id FROM permission WHERE code IN (
    'topic:review:approve', 'topic:review:reject',
    'topic:library:view', 'topic:menu', 'topic:review', 'topic:library'
);

-- 3.4 教学秘书（SECRETARY, role_id=4）：课题库浏览、菜单访问
INSERT IGNORE INTO role_permission (role_id, permission_id)
SELECT 4, id FROM permission WHERE code IN (
    'topic:library:view', 'topic:menu', 'topic:library', 'topicApply:menu'
);

-- ============================================================
-- 四、测试数据
-- 为 teacher001（user.id=3）插入 3 条已审核通过的课题
-- 院系：计算机学院（dept_id=1）  专业：计算机科学与技术（major_id=1）
-- ============================================================

INSERT INTO topic (teacher_id, dept_id, major_id, title, description, requirements, quota_total, quota_used, quota_locked, status, source) VALUES
(3, 1, 1,
 '基于Spring Boot的电商系统设计与实现',
 '本课题旨在设计并实现一个基于 Spring Boot 框架的 B2C 电子商务系统，涵盖商品管理、订单处理、支付集成、用户权限、库存管理等核心模块，要求采用前后端分离架构，后端提供 RESTful API，前端使用 Vue 或 React。系统需具备良好的可扩展性与安全性，能够支撑中小规模电商业务的日常运营。',
 '1. 熟悉 Java 与 Spring Boot 框架；2. 了解 MySQL 与 Redis；3. 具备基本的前端开发能力；4. 能够独立完成模块设计与文档编写。',
 2, 0, 0, 'APPROVED', 'TEACHER'),
(3, 1, 1,
 '人工智能在图像识别中的应用研究',
 '本课题研究深度学习在图像识别领域的应用，重点对比 CNN、ResNet、Transformer 等模型在公开数据集（如 CIFAR-10、ImageNet）上的识别精度与推理性能，并尝试在医疗影像或工业缺陷检测场景中进行迁移学习实验，最终给出模型选型与优化建议。',
 '1. 熟悉 Python 与 PyTorch/TensorFlow；2. 具备机器学习与深度学习基础；3. 了解图像处理基本算法；4. 有较强的论文阅读与复现能力。',
 3, 1, 0, 'APPROVED', 'TEACHER'),
(3, 1, 1,
 '大数据分析平台架构设计',
 '本课题围绕海量数据的采集、存储、计算与可视化，设计一个基于 Hadoop/Spark 生态的大数据分析平台，要求实现离线批处理与实时流处理双链路，并对接前端 BI 看板展示分析结果。需重点考虑数据一致性、容错性与水平扩展能力。',
 '1. 熟悉 Linux 与分布式系统基础；2. 了解 Hadoop/Spark/Flink 生态；3. 掌握 SQL 与至少一种脚本语言（Python/Scala）；4. 具备一定的系统设计能力。',
 1, 0, 0, 'APPROVED', 'TEACHER');

-- ============================================================
-- 初始化完成
-- ============================================================
-- 本脚本执行后：
--   1. 课题管理模块 5 张业务表已建立（topic / topic_apply / teacher_student / message / audit_log）
--   2. 课题按钮权限已补全（topic:edit / topic:delete / topic:submit）
--   3. 学生 / 指导教师 / 专业负责人 / 教学秘书 4 个角色的课题相关权限已分配
--   4. teacher001 名下已有 3 条 APPROVED 状态的测试课题可供选题
-- ============================================================
