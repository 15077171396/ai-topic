-- ============================================================
-- 高校AI智能毕设管理系统 - 数据库初始化脚本
-- 模块：登录与用户权限模块（RBAC 五表 + user_profile + department + major）
-- 数据库：MySQL 8.0
-- 字符集：utf8mb4
-- ============================================================

-- 强制客户端连接字符集为 utf8mb4，防止 Windows 下 mysql 客户端默认 gbk 导致中文写入 ??? 乱码
SET NAMES utf8mb4;

-- 创建数据库（如不存在）
CREATE DATABASE IF NOT EXISTS ai_topic DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ai_topic;

-- ============================================================
-- 一、建表 DDL
-- ============================================================

-- 1. 院系表
DROP TABLE IF EXISTS department;
CREATE TABLE department (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    code VARCHAR(20) NOT NULL COMMENT '院系编码（如CS）',
    name VARCHAR(100) NOT NULL COMMENT '院系全称',
    parent_id BIGINT DEFAULT 0 COMMENT '上级院系ID（0表示顶级，支持多级）',
    status TINYINT DEFAULT 1 COMMENT '1启用 0停用',
    sort_order INT DEFAULT 0 COMMENT '排序号',
    version INT DEFAULT 0,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_code (code),
    INDEX idx_parent (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='院系表';

-- 2. 专业表
DROP TABLE IF EXISTS major;
CREATE TABLE major (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    dept_id BIGINT NOT NULL COMMENT '所属院系ID',
    code VARCHAR(20) NOT NULL COMMENT '专业编码',
    name VARCHAR(100) NOT NULL COMMENT '专业名称',
    status TINYINT DEFAULT 1 COMMENT '1启用 0停用',
    sort_order INT DEFAULT 0,
    version INT DEFAULT 0,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_code (code),
    INDEX idx_dept (dept_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='专业表';

-- 3. 用户表（不含角色字段，权限和范围完全通过关联表动态获取）
DROP TABLE IF EXISTS user;
CREATE TABLE user (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL COMMENT '登录账号（手机号/学号/工号）',
    password VARCHAR(255) NOT NULL COMMENT 'BCrypt加密密码',
    real_name VARCHAR(50) NOT NULL COMMENT '真实姓名',
    gender TINYINT DEFAULT 0 COMMENT '0未知 1男 2女',
    email VARCHAR(100) DEFAULT '',
    phone VARCHAR(20) DEFAULT '' COMMENT '手机号',
    dept_id BIGINT COMMENT '所属院系ID（学生/教师/负责人均有）',
    major_id BIGINT COMMENT '所属专业ID（学生专用，教师可为空）',
    quota_remain INT DEFAULT 0 COMMENT '剩余查重/检测次数（按学年重置）',
    status TINYINT DEFAULT 1 COMMENT '1正常 0禁用 2锁定',
    last_login_time DATETIME COMMENT '最后登录时间',
    last_login_ip VARCHAR(45) COMMENT '最后登录IP',
    version INT DEFAULT 0,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_username (username),
    INDEX idx_dept (dept_id),
    INDEX idx_major (major_id),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- 4. 角色表（数据范围策略直接挂载在角色上）
DROP TABLE IF EXISTS role;
CREATE TABLE role (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL COMMENT '角色显示名称（如：指导教师）',
    code VARCHAR(50) NOT NULL COMMENT '角色编码（如：ADVISOR）',
    data_scope_type VARCHAR(30) NOT NULL COMMENT '数据范围策略：ALL/DEPT/MAJOR/SELF/ADVISOR_STUDENT/ASSIGNED/CUSTOM',
    status TINYINT DEFAULT 1 COMMENT '1启用 0禁用',
    description VARCHAR(200) COMMENT '角色描述',
    sort_order INT DEFAULT 0,
    version INT DEFAULT 0,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='角色表';

-- 5. 权限资源表（菜单/按钮/API 统一管理）
DROP TABLE IF EXISTS permission;
CREATE TABLE permission (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    parent_id BIGINT DEFAULT 0 COMMENT '父级ID（0为顶级菜单）',
    name VARCHAR(50) NOT NULL COMMENT '权限名称（如：选题申请）',
    code VARCHAR(100) NOT NULL COMMENT '权限标识（如：topic:apply）',
    type TINYINT NOT NULL COMMENT '类型：1菜单 2按钮 3API接口',
    path VARCHAR(200) COMMENT '前端路由路径（菜单专用）',
    icon VARCHAR(50) COMMENT '图标类名（菜单专用）',
    component VARCHAR(200) COMMENT '前端组件路径（菜单专用）',
    sort_order INT DEFAULT 0 COMMENT '排序号',
    status TINYINT DEFAULT 1 COMMENT '1启用 0禁用',
    version INT DEFAULT 0,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_code (code),
    INDEX idx_parent (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='权限资源表';

-- 6. 用户-角色关联表
DROP TABLE IF EXISTS user_role;
CREATE TABLE user_role (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    role_id BIGINT NOT NULL,
    version INT DEFAULT 0,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_user_role (user_id, role_id),
    INDEX idx_user (user_id),
    INDEX idx_role (role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户角色关联表';

-- 7. 角色-权限关联表
DROP TABLE IF EXISTS role_permission;
CREATE TABLE role_permission (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    role_id BIGINT NOT NULL,
    permission_id BIGINT NOT NULL,
    version INT DEFAULT 0,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_role_permission (role_id, permission_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='角色权限关联表';

-- 8. 用户扩展属性表
DROP TABLE IF EXISTS user_profile;
CREATE TABLE user_profile (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL COMMENT '用户ID',
    attr_key VARCHAR(50) NOT NULL COMMENT '属性键（如：student_no, title, grade）',
    attr_value VARCHAR(200) NOT NULL COMMENT '属性值',
    version INT DEFAULT 0,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_user_attr (user_id, attr_key),
    INDEX idx_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户扩展属性表';

-- ============================================================
-- 二、初始化数据
-- ============================================================

-- 2.1 初始化院系
INSERT INTO department (id, code, name, parent_id, status, sort_order) VALUES
(1, 'CS', '计算机学院', 0, 1, 10),
(2, 'EE', '电子工程学院', 0, 1, 20),
(3, 'ME', '机械工程学院', 0, 1, 30);

-- 2.2 初始化专业
INSERT INTO major (id, dept_id, code, name, status, sort_order) VALUES
(1, 1, 'CS', '计算机科学与技术', 1, 10),
(2, 1, 'SE', '软件工程', 1, 20),
(3, 1, 'AI', '人工智能', 1, 30),
(4, 2, 'EE', '电子信息工程', 1, 10),
(5, 3, 'ME', '机械设计制造及其自动化', 1, 10);

-- 2.3 初始化角色（8 个）
INSERT INTO role (id, name, code, data_scope_type, description, sort_order) VALUES
(1, '学生', 'STUDENT', 'SELF', '仅查看本人数据', 10),
(2, '指导教师', 'ADVISOR', 'ADVISOR_STUDENT', '查看指导的学生数据', 20),
(3, '专业负责人', 'DEPT_HEAD', 'MAJOR', '查看本专业所有数据', 30),
(4, '教学秘书', 'SECRETARY', 'DEPT', '查看本院系所有数据（不含全局配置）', 40),
(5, '校级管理员', 'ADMIN', 'ALL', '查看全校所有数据', 50),
(6, '评审专家', 'REVIEWER', 'ASSIGNED', '仅查看被分配的盲评任务', 60),
(7, '答辩秘书', 'DEFENSE_SECRETARY', 'ASSIGNED', '仅管理被分配的答辩组', 70),
(8, '系统集成管理员', 'INTEGRATION_ADMIN', 'ALL', '仅限技术运维配置第三方对接', 80);

-- 2.4 初始化权限资源（菜单 + 按钮）
-- 一级菜单
INSERT INTO permission (id, parent_id, name, code, type, path, component, sort_order) VALUES
-- 系统管理菜单
(100, 0, '系统管理', 'system:menu', 1, '/system', './pages/System', 100),
(101, 100, '用户管理', 'user:menu', 1, '/system/user', './pages/system/User', 101),
(102, 100, '角色管理', 'role:menu', 1, '/system/role', './pages/system/Role', 102),
(103, 100, '权限管理', 'permission:menu', 1, '/system/permission', './pages/system/Permission', 103),
(104, 100, '院系管理', 'department:menu', 1, '/system/department', './pages/system/Department', 104),
(105, 100, '专业管理', 'major:menu', 1, '/system/major', './pages/system/Major', 105),
-- 课题管理菜单
(200, 0, '课题管理', 'topic:menu', 1, '/topic', './pages/Topic', 200),
(201, 200, '课题申报', 'topic:declare', 1, '/topic/declare', './pages/topic/Declare', 201),
(202, 200, '课题审核', 'topic:review', 1, '/topic/review', './pages/topic/Review', 202),
(203, 200, '课题库', 'topic:library', 1, '/topic/library', './pages/topic/Library', 203),
-- 选题管理菜单
(300, 0, '选题管理', 'topicApply:menu', 1, '/topicApply', './pages/TopicApply', 300),
-- 文档管理菜单
(400, 0, '文档管理', 'document:menu', 1, '/document', './pages/Document', 400),
(401, 400, '任务书', 'document:taskbook', 1, '/document/taskbook', './pages/document/TaskBook', 401),
(402, 400, '开题报告', 'document:proposal', 1, '/document/proposal', './pages/document/Proposal', 402),
(403, 400, '中期报告', 'document:midterm', 1, '/document/midterm', './pages/document/Midterm', 403),
(404, 400, '毕业论文', 'document:final', 1, '/document/final', './pages/document/Final', 404),
-- 查重管理菜单
(500, 0, '查重管理', 'plagiarism:menu', 1, '/plagiarism', './pages/Plagiarism', 500),
-- 答辩管理菜单
(600, 0, '答辩管理', 'defense:menu', 1, '/defense', './pages/Defense', 600),
(601, 600, '答辩分组', 'defense:group', 1, '/defense/group', './pages/defense/Group', 601),
(602, 600, '盲评阅卷', 'defense:review', 1, '/defense/review', './pages/defense/Review', 602),
(603, 600, '答辩评分', 'defense:score', 1, '/defense/score', './pages/defense/Score', 603),
-- 成绩管理菜单
(700, 0, '成绩管理', 'score:menu', 1, '/score', './pages/Score', 700),
-- 流程异动菜单
(800, 0, '流程异动', 'process:menu', 1, '/process', './pages/Process', 800),
(801, 800, '换导师申请', 'process:changeAdvisor', 1, '/process/changeAdvisor', './pages/process/ChangeAdvisor', 801),
-- 系统配置菜单
(900, 0, '系统配置', 'config:menu', 1, '/config', './pages/Config', 900),
(901, 900, '时间轴设置', 'config:timeline', 1, '/config/timeline', './pages/config/Timeline', 901),
(902, 900, '评分模板', 'config:scoreTemplate', 1, '/config/scoreTemplate', './pages/config/ScoreTemplate', 902),
(903, 900, '第三方集成', 'config:integration', 1, '/config/integration', './pages/config/Integration', 903),
-- 审计日志菜单
(1000, 0, '审计日志', 'audit:menu', 1, '/audit', './pages/Audit', 1000),
-- 统计报表菜单
(1100, 0, '统计报表', 'report:menu', 1, '/report', './pages/Report', 1100);

-- 用户管理按钮权限
INSERT INTO permission (id, parent_id, name, code, type, sort_order) VALUES
(1011, 101, '用户查询', 'user:list', 2, 1),
(1012, 101, '用户新增', 'user:add', 2, 2),
(1013, 101, '用户编辑', 'user:edit', 2, 3),
(1014, 101, '用户删除', 'user:delete', 2, 4),
(1015, 101, '重置密码', 'user:resetPassword', 2, 5),
(1016, 101, '分配角色', 'user:assignRoles', 2, 6);

-- 角色管理按钮权限
INSERT INTO permission (id, parent_id, name, code, type, sort_order) VALUES
(1021, 102, '角色查询', 'role:list', 2, 1),
(1022, 102, '角色新增', 'role:add', 2, 2),
(1023, 102, '角色编辑', 'role:edit', 2, 3),
(1024, 102, '角色删除', 'role:delete', 2, 4),
(1025, 102, '分配权限', 'role:assignPermissions', 2, 5);

-- 权限管理按钮权限
INSERT INTO permission (id, parent_id, name, code, type, sort_order) VALUES
(1031, 103, '权限树查询', 'permission:tree', 2, 1),
(1032, 103, '权限新增', 'permission:add', 2, 2),
(1033, 103, '权限编辑', 'permission:edit', 2, 3),
(1034, 103, '权限删除', 'permission:delete', 2, 4);

-- 院系管理按钮权限
INSERT INTO permission (id, parent_id, name, code, type, sort_order) VALUES
(1041, 104, '院系树查询', 'department:tree', 2, 1),
(1042, 104, '院系新增', 'department:add', 2, 2),
(1043, 104, '院系编辑', 'department:edit', 2, 3),
(1044, 104, '院系删除', 'department:delete', 2, 4);

-- 专业管理按钮权限
INSERT INTO permission (id, parent_id, name, code, type, sort_order) VALUES
(1051, 105, '专业查询', 'major:list', 2, 1),
(1052, 105, '专业新增', 'major:add', 2, 2),
(1053, 105, '专业编辑', 'major:edit', 2, 3),
(1054, 105, '专业删除', 'major:delete', 2, 4);

-- 课题管理按钮权限
INSERT INTO permission (id, parent_id, name, code, type, sort_order) VALUES
(2011, 201, '课题申报', 'topic:declare:submit', 2, 1),
(2021, 202, '课题审核通过', 'topic:review:approve', 2, 1),
(2022, 202, '课题审核驳回', 'topic:review:reject', 2, 2),
(2031, 203, '课题库浏览', 'topic:library:view', 2, 1);

-- 选题管理按钮权限
INSERT INTO permission (id, parent_id, name, code, type, sort_order) VALUES
(3001, 300, '选题申请', 'topicApply:apply', 2, 1),
(3002, 300, '选题撤回', 'topicApply:cancel', 2, 2),
(3003, 300, '选题审核通过', 'topicApply:approve', 2, 3),
(3004, 300, '选题审核驳回', 'topicApply:reject', 2, 4),
(3005, 300, '选题批量审核', 'topicApply:batchApprove', 2, 5);

-- 文档管理按钮权限
INSERT INTO permission (id, parent_id, name, code, type, sort_order) VALUES
(4011, 401, '下达任务书', 'document:taskbook:issue', 2, 1),
(4012, 401, '撤回任务书', 'document:taskbook:withdraw', 2, 2),
(4013, 401, '确认任务书', 'document:taskbook:confirm', 2, 3),
(4014, 401, '学生修改任务书', 'document:taskbook:studentModify', 2, 4),
(4015, 401, '审核任务书', 'document:taskbook:review', 2, 5),
(4021, 402, '提交开题报告', 'document:proposal:submit', 2, 1),
(4022, 402, '撤回开题报告', 'document:proposal:withdraw', 2, 2),
(4023, 402, '批阅开题报告', 'document:proposal:review', 2, 3),
(4031, 403, '提交中期报告', 'document:midterm:submit', 2, 1),
(4032, 403, '批阅中期报告', 'document:midterm:review', 2, 2),
(4041, 404, '提交论文', 'document:final:submit', 2, 1),
(4042, 404, '定稿确认', 'document:final:finalize', 2, 2),
(4043, 404, '解锁申请', 'document:final:unlockApply', 2, 3),
(4044, 404, '解锁审批', 'document:final:unlockApprove', 2, 4),
(4045, 404, '强制解锁', 'document:final:forceUnlock', 2, 5),
(4046, 404, '一键催交', 'document:urge', 2, 6);

-- 查重管理按钮权限
INSERT INTO permission (id, parent_id, name, code, type, sort_order) VALUES
(5001, 500, '提交查重', 'plagiarism:submit', 2, 1),
(5002, 500, '查看查重报告', 'plagiarism:view', 2, 2),
(5003, 500, '人工补偿次数', 'plagiarism:refund', 2, 3),
(5004, 500, 'AIGC自查', 'plagiarism:aigc', 2, 4);

-- 答辩管理按钮权限
INSERT INTO permission (id, parent_id, name, code, type, sort_order) VALUES
(6011, 601, '创建答辩组', 'defense:group:create', 2, 1),
(6012, 601, '编辑答辩组', 'defense:group:edit', 2, 2),
(6013, 601, '发布答辩组', 'defense:group:publish', 2, 3),
(6021, 602, '盲评打分', 'defense:review:score', 2, 1),
(6022, 602, '提交签名', 'defense:review:sign', 2, 2),
(6031, 603, '录入答辩分', 'defense:score:input', 2, 1),
(6032, 603, '生成决议书', 'defense:score:resolution', 2, 2);

-- 成绩管理按钮权限
INSERT INTO permission (id, parent_id, name, code, type, sort_order) VALUES
(7001, 700, '录入指导分', 'score:advisor:input', 2, 1),
(7002, 700, '代录成绩', 'score:proxy:input', 2, 2),
(7003, 700, '成绩发布', 'score:publish', 2, 3),
(7004, 700, '成绩查询', 'score:list', 2, 4);

-- 流程异动按钮权限
INSERT INTO permission (id, parent_id, name, code, type, sort_order) VALUES
(8011, 801, '换导师申请', 'process:changeAdvisor:apply', 2, 1),
(8012, 801, '换导师确认', 'process:changeAdvisor:confirm', 2, 2),
(8013, 801, '换导师终审', 'process:changeAdvisor:final', 2, 3),
(8014, 801, '代理审批', 'process:changeAdvisor:proxy', 2, 4);

-- 系统配置按钮权限
INSERT INTO permission (id, parent_id, name, code, type, sort_order) VALUES
(9011, 901, '时间轴配置', 'config:timeline:edit', 2, 1),
(9012, 901, '锁定阶段', 'config:timeline:lock', 2, 2),
(9021, 902, '评分模板配置', 'config:scoreTemplate:edit', 2, 1),
(9031, 903, '集成配置', 'config:integration:edit', 2, 1),
(9032, 903, '审计日志导出', 'config:audit:export', 2, 2);

-- 审计日志按钮权限
INSERT INTO permission (id, parent_id, name, code, type, sort_order) VALUES
(1001, 1000, '审计日志查询', 'audit:list', 2, 1),
(1002, 1000, '审计日志导出', 'audit:export', 2, 2);

-- 统计报表按钮权限
INSERT INTO permission (id, parent_id, name, code, type, sort_order) VALUES
(1101, 1100, '进度看板', 'report:progress', 2, 1),
(1102, 1100, '抽检打包', 'report:archive', 2, 2),
(1103, 1100, '强制终止课题', 'report:topic:terminate', 2, 3);

-- 2.5 为 ADMIN 角色分配所有权限
INSERT INTO role_permission (role_id, permission_id)
SELECT 5, id FROM permission;

-- 2.6 为 INTEGRATION_ADMIN 角色分配集成配置和审计日志导出权限
INSERT INTO role_permission (role_id, permission_id) VALUES
(8, 903),
(8, 9031),
(8, 9032),
(8, 1000),
(8, 1001),
(8, 1002);

-- 2.7 初始化默认管理员账号
-- 密码：admin123
-- BCrypt 哈希值（cost=10）：$2a$10$XwzS1.LEeIKABW/JT7OXRe8mew2QI5dxeMFfePyE/tgYTDbK16Lyq
-- 注意：该哈希通过 BCryptPasswordEncoder.encode("admin123") 生成，可使用 BCryptPasswordEncoder.matches("admin123", hash) 验证
INSERT INTO user (id, username, password, real_name, gender, email, phone, dept_id, major_id, quota_remain, status) VALUES
(1, 'admin', '$2a$10$XwzS1.LEeIKABW/JT7OXRe8mew2QI5dxeMFfePyE/tgYTDbK16Lyq', '系统管理员', 1, 'admin@example.com', '13800000000', 1, NULL, 0, 1);

-- 2.8 关联管理员与 ADMIN 角色
INSERT INTO user_role (user_id, role_id) VALUES
(1, 5);

-- 2.9 初始化示例学生账号（便于测试，密码同为 admin123）
INSERT INTO user (id, username, password, real_name, gender, email, phone, dept_id, major_id, quota_remain, status) VALUES
(2, 'student001', '$2a$10$XwzS1.LEeIKABW/JT7OXRe8mew2QI5dxeMFfePyE/tgYTDbK16Lyq', '张三', 1, 'student001@example.com', '13800000001', 1, 1, 3, 1),
(3, 'teacher001', '$2a$10$XwzS1.LEeIKABW/JT7OXRe8mew2QI5dxeMFfePyE/tgYTDbK16Lyq', '李老师', 1, 'teacher001@example.com', '13800000002', 1, NULL, 0, 1);

INSERT INTO user_role (user_id, role_id) VALUES
(2, 1),
(3, 2);

-- 2.10 初始化示例用户的扩展属性
INSERT INTO user_profile (user_id, attr_key, attr_value) VALUES
(2, 'student_no', '20210001'),
(2, 'grade', '2021'),
(3, 'teacher_no', 'T20210001'),
(3, 'title', '副教授');

-- ============================================================
-- 初始化完成
-- ============================================================
-- 默认管理员账号：admin / admin123
-- 示例学生账号：student001 / admin123
-- 示例教师账号：teacher001 / admin123
-- ============================================================
