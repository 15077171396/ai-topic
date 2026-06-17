本文件为 AI 代理与开发者的统一工作指南，所有开发行为必须遵循此处约定。

# 高校AI智能毕设管理系统 AGENTS.md

> 适用范围：本仓库所有代码生成、重构、修复、测试、部署行为。AI 代理与人类开发者均须先阅读本文件，再开展任何开发工作。

---

## 1. 项目概述与目标

本系统旨在解决高校本科毕业设计（论文）管理过程中存在的流程不规范、过程监管缺失、沟通效率低、数据孤岛及学术不端检测滞后等问题。系统覆盖从课题申报、选题、过程指导、查重检测、盲审评阅到答辩归档的全生命周期管理。

四大核心目标：

| 目标 | 说明 |
| --- | --- |
| 全流程数字化 | 覆盖课题申报、选题、过程指导、查重检测、盲审评阅、答辩归档全生命周期 |
| 角色协同闭环 | 打通学生、导师、专业负责人、教学秘书、管理员、评审专家之间的数据壁垒，实现任务流转自动化 |
| AI 辅助赋能 | 提供选题推荐、文献推荐、智能润色、AI 预评阅等功能，提升教学与写作质量 |
| 合规与审计 | 严格遵循教育部门对毕业论文抽检、过程记录及数据安全的要求 |

---

## 2. 技术栈明细

| 层级 | 技术选型 | 说明 |
| --- | --- | --- |
| 前端框架 | React 18 + TypeScript + Vite | 构建工具，快速冷启动 |
| UI 框架 | Ant Design Pro + ProComponents | 企业级中后台模板，提供布局、表格、表单等高级组件 |
| 状态管理 | Zustand + React Query | 全局状态（用户信息、权限）+ 服务端状态缓存、自动刷新 |
| 路由 | React Router v6 | 权限路由懒加载 |
| HTTP 客户端 | Axios + React Query | 统一拦截 Token、错误处理 |
| 后端框架 | Spring Boot 3.5 | 基础框架 |
| 权限认证 | Sa-Token | 轻量级 RBAC，支持注解鉴权、数据范围过滤 |
| ORM | MyBatis Plus | 简化单表操作，提供分页、乐观锁插件 |
| 工作流 | Flowable | 处理选题审批、换导师等复杂流程（可选，简单状态机可自定义实现） |
| 定时任务 | Quartz | 超时自动驳回、定期归档、催交 |
| 参数校验 | Spring Validation + 自定义校验 | 业务规则校验 |
| 对象映射 | MapStruct | DTO 与 Entity 转换，性能优于反射 |
| 数据库 | MySQL 8.0 | 主库，支持事务、行锁 |
| 缓存 | Redis（单机/集群） | 分布式锁、会话存储、热点数据缓存 |
| 搜索 | Elasticsearch 8.x | 课题库全文检索、文档搜索 |
| 消息队列 | RabbitMQ | 异步处理（查重、AI 生成、邮件、报表导出） |
| 文件存储 | 腾讯云 COS / MinIO | 存储论文、报告、附件 |
| AI 集成 | DeepSeek API（官方 SDK） | 选题推荐、文献推荐、智能润色、AI 预评阅 |
| 容器化 | Docker + Kubernetes | 环境变量管理配置 |
| CI/CD | GitLab CI / Jenkins | 自动构建、单元测试、镜像推送 |
| 日志监控 | ELK（Elasticsearch + Logstash + Kibana） | 收集应用日志 |
| 指标监控 | Prometheus + Grafana | 监控 JVM、数据库、MQ 等指标 |

---

## 3. 五大架构原则

### 3.1 事务闭环

所有涉及名额变更、状态流转、资源消耗的操作必须包裹在数据库事务中，失败全量回滚。

实现要求：
- 所有涉及名额/状态/资金变更的 Service 方法必须加 `@Transactional(rollbackFor = Exception.class)`
- 必须包裹事务的场景：选题审核（名额变更）、换导师（多重更新）、成绩发布（状态变更）、查重扣费（次数+记录）

```java
@Transactional(rollbackFor = Exception.class)
public void approveTopicApply(Long applyId) {
    // 1. 行锁锁定课题
    Topic topic = topicMapper.selectForUpdate(apply.getTopicId());
    // 2. 校验名额
    // 3. 物理扣减 quota_used+1, quota_locked-1
    // 4. 绑定师生关系
    // 5. 更新申请状态
    // 任何异常均回滚
}
```

### 3.2 状态机驱动

所有业务实体（课题、论文、流程）严格遵循预定义状态机，禁止非法跳跃或逆流转（除特定撤回边）。

实现要求：
- 采用状态模式 + 策略工厂，每个实体的状态流转封装在独立的 `StateProcessor` 中，避免 if-else 泛滥
- 状态流转时记录操作日志，并触发相关事件（发送通知、更新 ES 索引）
- 任何状态变更必须经过 StateProcessor 校验合法性

### 3.3 并发锁机制

涉及资源扣减（选题名额、查重次数）时强制使用数据库悲观锁配合乐观锁。

实现要求：
- 数据库行锁：`SELECT ... FOR UPDATE` 用于名额扣减，防止超卖
- 乐观锁：更新时携带 `version` 字段作为条件（`WHERE id = ? AND version = ?`），更新后 version+1
- Redis 分布式锁：用户级别防重复提交，Key 设计如 `lock:apply:{studentId}`，超时 30 秒

```sql
-- 行锁示例
SELECT id, quota_total, quota_used, quota_locked, version
FROM topic WHERE id = ? FOR UPDATE;

-- 乐观锁更新示例
UPDATE topic SET quota_locked = quota_locked + 1, version = version + 1
WHERE id = ? AND version = ?;
```

```java
// Redis 分布式锁示例
String lockKey = "lock:apply:" + studentId;
boolean locked = redisTemplate.opsForValue().setIfAbsent(lockKey, "1", 30, TimeUnit.SECONDS);
if (!locked) {
    throw new BusinessException("正在处理，请勿重复点击");
}
try {
    // 业务逻辑
} finally {
    redisTemplate.delete(lockKey);
}
```

### 3.4 异步幂等

查重、AI 生成、邮件发送等耗时操作必须通过消息队列异步处理，支持重试且保证幂等性（不重复扣费/生成）。

实现要求：
- RabbitMQ 手动 ACK
- 消费端通过 `record_id` / `message_id` 去重
- 指数退避重试，最大重试 3 次
- 仍失败进入死信队列（DLQ）人工处理
- 查重任务明确失败（非超时）时不自动回滚次数，通过生成"退费待办单"由系统集成管理员人工补偿

### 3.5 操作日志全埋点

所有增删改操作需记录 Before/After JSON 快照，存入 ELK 或审计库，满足高校合规要求。

实现要求：
- AOP 拦截 `@Service` 方法
- 通过 `@AuditLog(module="...", action="...")` 注解标记关键写操作
- 记录 before/after JSON 快照
- 异步写入 ELK
- 必录字段：操作人 ID、IP、时间戳、URL、请求参数、返回值状态、操作前后数据快照（Diff）
- 保留期限：所有数据（含软删除记录）物理保留至少 3 年

```java
@AuditLog(module = "选题管理", action = "导师审核通过")
@Transactional(rollbackFor = Exception.class)
public void approveTopicApply(Long applyId) {
    // 业务逻辑
}
```

---

## 4. 系统模块划分

按业务领域划分，每个模块包含 Controller、Service、DAO、Model、DTO 等。**模块间通过 Service 接口交互，禁止跨模块直接访问数据库。**

| 模块名称 | 核心功能 | 依赖模块 |
| --- | --- | --- |
| 用户权限模块 | 用户管理、角色权限、登录认证、数据范围过滤、操作日志 | 无 |
| 课题管理模块 | 课题申报、审核、入库、浏览、搜索（ES 同步）、名额管理 | 用户模块、消息模块 |
| 选题管理模块 | 学生申请、导师审核、撤回、超时自动驳回、并发控制 | 课题模块、用户模块、消息模块 |
| 文档管理模块 | 文档提交、版本管理、批阅、定稿、解锁申请、文件存储（COS） | 用户模块、消息模块、文件模块 |
| 查重/AIGC 模块 | 查重提交、异步回调、报告存储、次数管理、退费处理 | 文档模块、消息模块、第三方 API |
| 评审答辩模块 | 盲审分组、在线盲评、答辩分组、答辩成绩录入、决议书生成 | 用户模块、文档模块、消息模块 |
| 成绩管理模块 | 指导分录入、评阅分、答辩分合成、权重配置、成绩发布 | 评审答辩模块、用户模块 |
| 流程管理模块 | 换导师流程、自主申报流程、异常干预（代理审批、强制解锁） | 用户模块、选题模块、消息模块 |
| 系统配置模块 | 时间轴设置、评分模板配置、全局参数、第三方集成配置（仅集成管理员） | 无 |
| 统计报表模块 | 进度看板、报表导出、抽检打包（异步） | 各业务模块、ES、消息模块 |
| 消息通知模块 | 站内信、邮件、企业微信/短信发送（异步 MQ） | 用户模块、MQ |
| 审计日志模块 | 操作日志记录（AOP 拦截）、Diff 生成、查询导出 | 无 |
| AI 集成模块 | 调用 DeepSeek API 提供智能功能，封装为公共服务 | 课题、文档模块 |

---

## 5. 数据库设计约定

### 5.1 全局约定

| 约定项 | 规范 |
| --- | --- |
| 数据库 | MySQL 8.0 |
| 存储引擎 | InnoDB（支持事务、行锁） |
| 字符集 | utf8mb4（支持 emoji 及生僻字） |
| 主键策略 | BIGINT AUTO_INCREMENT |
| 乐观锁 | 所有业务表均含 `version INT DEFAULT 0`，更新时作为条件（`WHERE id = ? AND version = ?`），开启 MyBatis-Plus 的 `@Version` 注解 |
| 审计字段 | 所有表均含 `create_time` 和 `update_time`（`ON UPDATE CURRENT_TIMESTAMP`） |
| 逻辑删除 | 根据业务需求酌情使用 `is_deleted`，设计时优先使用 `status` 状态字段 |
| 物理外键 | **不建物理外键**（影响性能及分库分表扩展），通过逻辑关联 + 索引保证查询效率 |

### 5.2 关键表清单（按模块分组）

| 模块 | 表名 | 说明 |
| --- | --- | --- |
| 基础数据 | department | 院系表 |
| 基础数据 | major | 专业表 |
| 用户权限（RBAC） | user | 用户表（不含角色字段） |
| 用户权限（RBAC） | role | 角色表（含数据范围策略） |
| 用户权限（RBAC） | permission | 权限资源表（菜单/按钮/API） |
| 用户权限（RBAC） | user_role | 用户-角色关联表 |
| 用户权限（RBAC） | role_permission | 角色-权限关联表 |
| 用户权限（RBAC） | user_profile | 用户扩展属性表（学号/工号/职称等） |
| 课题与选题 | topic | 课题表（含三段式名额） |
| 课题与选题 | topic_apply | 选题申请表 |
| 课题与选题 | teacher_student | 师生绑定关系表 |
| 文档管理 | document | 文档主表（含版本控制） |
| 文档管理 | document_history | 文档历史版本快照表 |
| 查重与 AI | plagiarism_record | 查重记录表（双账本） |
| 查重与 AI | supplier_ledger | 供应商流水表 |
| 查重与 AI | ai_call_log | AI 调用日志表 |
| 评审答辩 | defense_group | 答辩组表 |
| 评审答辩 | defense_group_student | 答辩组-学生关联表 |
| 评审答辩 | review_record | 盲审/评阅记录表 |
| 评审答辩 | defense_score | 答辩现场评分表 |
| 成绩管理 | score | 综合成绩表 |
| 成绩管理 | score_template | 评分模板表 |
| 成绩管理 | score_template_item | 模板明细项表 |
| 流程异动 | change_advisor_application | 换导师申请表 |
| 系统配置 | sys_config | 系统配置表（键值对） |
| 系统配置 | time_line | 时间轴阶段配置表 |
| 消息审计 | message | 站内信/通知表 |
| 消息审计 | audit_log | 操作审计日志表（含 Before/After JSON） |

### 5.3 并发控制落地

| 机制 | 适用场景 | 实现方式 |
| --- | --- | --- |
| 行锁（悲观锁） | topic 表名额扣减 | `SELECT ... FOR UPDATE` |
| 乐观锁 | 所有更新操作 | `WHERE version = ?`，更新后 version+1 |
| 分布式锁 | 用户级防重复提交（选题申请、提交文档、查重提交） | Redis 锁，Key 设计为 `lock:apply:{studentId}`，超时 30s |

### 5.4 脱敏实现

- 盲审场景：`review_record` 关联的 `doc_id` 在查询时，后端 Service 层直接替换 `student_name`、`tutor_name`、`student_id` 为 `***`，**严禁前端 CSS 隐藏**（防止 F12 查看原始数据）
- 审计日志：`before_snapshot` 和 `after_snapshot` 字段类型为 JSON，便于存储完整对象快照
- 盲审结束后，系统根据时间轴自动切换回实名（无需手动操作）

### 5.5 索引策略

- 高频查询：所有外键字段（`student_id`、`teacher_id`、`topic_id`）、状态字段（`status`）均已建立索引
- 全文检索：`topic` 表的 `title` 和 `description` 使用 MySQL 8.0 的 ngram 解析器支持中文分词

```sql
FULLTEXT INDEX ft_title_desc (title, description) WITH PARSER ngram
```

- 复合索引：如 `idx_student_type` 覆盖 `(student_id, type)`，避免回表

---

## 6. 角色与权限模型

### 6.1 角色总览

| 角色 | 数据范围 | 核心职责 | 权限边界 |
| --- | --- | --- | --- |
| 学生 | SELF | 完成个人毕设全流程 | 只读本人数据，提交/修改本人文档，消耗本人查重次数。不可查看他人数据 |
| 指导教师 | ADVISOR_STUDENT | 课题申报、批阅指导、进度监控 | 查看/操作本人名下学生的所有过程文档。不可跨专业操作（除非叠加权限） |
| 专业负责人 | MAJOR | 课题质量审核、专业进度监控 | 审核本专业课题，查看本专业报表。不可跨专业操作（除跨专业会签） |
| 教学秘书 | DEPT | 流程执行、分组、基础维护 | 管理本院系全部数据，不可修改全校配置（如时间轴、全局权重） |
| 校级管理员 | ALL | 系统全局配置、权限分配、抽检归档 | 全部数据读写（含审计日志） |
| 评审专家/答辩委员 | ASSIGNED | 盲评阅卷、答辩评分 | 仅查看已分配任务（脱敏数据），提交后不可修改 |
| 答辩秘书 | ASSIGNED | 记录答辩意见、录入分数 | 仅录入信息，无评分权 |
| 系统集成管理员 | ALL（仅技术运维） | 第三方对接、审计日志导出 | 管理 OAuth/LDAP/API Key 等敏感配置，与业务数据隔离 |

### 6.2 数据范围枚举

`data_scope_type` 枚举值：

| 枚举值 | 含义 |
| --- | --- |
| ALL | 全校 |
| DEPT | 本院系 |
| MAJOR | 本专业 |
| SELF | 仅本人 |
| ADVISOR_STUDENT | 指导的学生 |
| ASSIGNED | 被分配的盲评任务 |
| CUSTOM | 自定义 |

### 6.3 权限矩阵（功能 → 角色可见性）

| 功能模块 | 学生 | 指导教师 | 专业负责人 | 教学秘书 | 校级管理员 | 评审专家 | 答辩秘书 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 课题库浏览 | 是 | 是 | 是 | 是 | 是 | 否 | 否 |
| 选题申请/撤回 | 是 | 否 | 否 | 否 | 否 | 否 | 否 |
| 课题申报/审核 | 否 | 是(申报) | 是(审核) | 否 | 是(终审) | 否 | 否 |
| 过程文档提交/批阅 | 是(提交) | 是(批阅) | 否(只读) | 否 | 是(只读) | 否 | 否 |
| AI 辅助工具 | 是 | 是(智评) | 否 | 否 | 否 | 否 | 否 |
| 查重/AIGC 检测 | 是(申请) | 是(查看报告) | 是(本专业) | 是(本院) | 是(全校) | 否 | 否 |
| 进度看板/催交 | 是(本人) | 是(指导学生) | 是(本专业) | 是(本院) | 是(全校) | 否 | 否 |
| 答辩分组管理 | 是(查看) | 否 | 否 | 是(创建) | 是(全校) | 是(查看任务) | 是(录入) |
| 盲评阅卷打分 | 否 | 否 | 否 | 否 | 否 | 是 | 否 |
| 成绩录入/合成/发布 | 否 | 是(指导分) | 否 | 是(代录) | 是(发布) | 是(答辩分) | 是(录入) |
| 换导师申请/审批 | 是(发起) | 是(确认) | 是(终审) | 是(代行) | 是(超期解锁) | 否 | 否 |
| 系统配置 | 否 | 否 | 否 | 否 | 是 | 否 | 否 |
| 用户/权限管理 | 否 | 否 | 否 | 是(本院) | 是(全校) | 否 | 否 |
| 抽检归档与报表 | 否 | 否 | 是(本专业) | 是(本院) | 是(全校) | 否 | 否 |
| 操作审计日志 | 否(仅本人) | 否(仅本人指导) | 否 | 否 | 是(全局) | 否 | 否 |

### 6.4 RBAC 五表结构

| 表名 | 说明 |
| --- | --- |
| user | 用户表（不含角色字段，权限和范围完全通过关联表动态获取） |
| role | 角色表（含 `data_scope_type` 数据范围策略，同一用户扮演不同角色时自动切换数据视野） |
| permission | 权限资源表（支持层级结构：菜单、按钮、API 接口统一管理，`code` 对应 Sa-Token 的 `@SaCheckPermission("topic:apply")`） |
| user_role | 用户-角色关联表 |
| role_permission | 角色-权限关联表 |

---

## 7. 核心业务规则

### 7.1 三段式名额锁

名额由三个字段组成，剩余名额 = `quota_total` - `quota_used` - `quota_locked`。

| 字段 | 含义 |
| --- | --- |
| quota_total | 总名额 |
| quota_used | 物理占用（已通过审核） |
| quota_locked | 逻辑锁定（待审核中） |

流转规则：

| 操作 | 名额变更 | 说明 |
| --- | --- | --- |
| 学生申请选题 | `quota_locked + 1`（行锁） | 暂扣一个名额，防止其他学生选择，但尚未最终绑定师生关系 |
| 导师审核通过 | `quota_used + 1`, `quota_locked - 1` | 名额正式消耗，建立师生绑定关系 |
| 导师审核驳回 | `quota_locked - 1` | 释放逻辑锁，状态回退 |
| 学生撤回申请 | `quota_locked - 1` | 释放逻辑锁，状态回退至未选题 |
| 超时自动驳回 | `quota_locked - 1` | 定时任务扫描，释放锁 |

```sql
-- 学生申请：行锁 + 逻辑锁定
SELECT id, quota_total, quota_used, quota_locked, version
FROM topic WHERE id = ? FOR UPDATE;
-- 校验 (quota_total - quota_used - quota_locked) > 0
UPDATE topic SET quota_locked = quota_locked + 1, version = version + 1
WHERE id = ? AND version = ?;

-- 导师通过：物理扣减
UPDATE topic SET quota_used = quota_used + 1, quota_locked = quota_locked - 1, version = version + 1
WHERE id = ? AND version = ?;
```

### 7.2 双账本（查重次数管理）

| 账本 | 说明 |
| --- | --- |
| 本地账本 | `user.quota_remain` 字段记录剩余查重次数 |
| 供应商流水账本 | `supplier_ledger` 表记录每次查重的供应商订单流水，用于对账和异常退费 |

规则：
- 提交查重时，事务内扣减本地次数（`UPDATE user SET quota = quota - 1 WHERE id = ? AND quota > 0`），创建 `plagiarism_record` 记录，发送 MQ 消息
- 查重成功：更新状态为 `COMPLETED`，存储报告 URL，记录供应商流水
- **查重失败（非超时）不自动回滚次数**，因为供应商可能已扣费
- 失败时状态置为 `FAILED_PENDING_REFUND`，生成"退费待办单"由系统集成管理员人工补偿
- 系统集成管理员核对供应商后台后，点击"人工补偿次数"：`UPDATE user SET quota = quota + 1 WHERE id = ?`，记录审计日志

### 7.3 盲审脱敏

- **Service 层强制替换**：返回盲审数据时，将 `student_name`、`tutor_name`、`student_id` 替换为 `***`
- **严禁前端 CSS 隐藏**（防止 F12 查看原始数据）
- 后端直接返回脱敏数据，前端仅作展示
- 盲审结束后，系统根据时间轴自动切换回实名

```java
@Service
public class DataMaskingService {
    public ReviewRecordDTO maskForBlindReview(ReviewRecord record) {
        ReviewRecordDTO dto = mapStructMapper.toDTO(record);
        dto.setStudentName("***");
        dto.setTutorName("***");
        dto.setStudentId("***");
        return dto;
    }
}
```

### 7.4 换导师原子事务

单事务内完成以下操作，任一步失败全量回滚：

1. 解绑旧师生关系（`teacher_student` 状态改为 `CHANGED`）
2. 释放旧导师名额（`quota_used - 1`）
3. 绑定新师生关系（状态 `ACTIVE`）
4. 占用新导师名额（`quota_used + 1`）
5. 重定向所有未完成待办（任务书、批阅等）至新导师
6. 记录换导师日志（触发审计）

```java
@AuditLog(module = "流程管理", action = "换导师终审通过")
@Transactional(rollbackFor = Exception.class)
public void approveChangeAdvisor(Long applicationId) {
    // 1. 解绑旧师生关系
    // 2. 释放旧导师名额（行锁 + 乐观锁）
    // 3. 绑定新师生关系
    // 4. 占用新导师名额（行锁 + 乐观锁）
    // 5. 重定向待办
    // 6. 记录审计日志
}
```

代理审批规则：
- 原导师失联 48h 后（站内信+邮件+短信均无操作），自动生成代理审批待办给教学秘书
- 教学秘书点击"代理确认"（`is_proxy=true`），需填写特批意见
- 流程跳过原导师节点，流转至新导师确认
- 失联情况支持上传截图附件，计入审计

### 7.5 查重幂等

- MQ 异步处理，消费端手动 ACK
- 消费端用 `record_id` 去重，先查记录状态，若已处理则直接 ACK
- 重试 3 次指数退避，仍失败进死信队列人工处理
- 重复回调根据 `record_id` 去重，忽略重复

```java
@RabbitListener(queues = "plagiarism.queue")
public void consumePlagiarism(PlagiarismMessage msg, Channel channel) throws IOException {
    try {
        // 幂等校验
        PlagiarismRecord record = plagiarismRecordMapper.selectById(msg.getRecordId());
        if (!"PROCESSING".equals(record.getStatus())) {
            channel.basicAck(msg.getDeliveryTag(), false);
            return;
        }
        // 调用第三方 API
        // 成功：更新状态 COMPLETED，存储报告 URL，记录供应商流水
        // 失败：状态置为 FAILED_PENDING_REFUND，生成退费待办单
        channel.basicAck(msg.getDeliveryTag(), false);
    } catch (Exception e) {
        // 重试 3 次后进入死信队列
        channel.basicNack(msg.getDeliveryTag(), false, msg.getRetryCount() < 3);
    }
}
```

### 7.6 定稿锁定

- 导师定稿后 `is_locked=true`，锁定编辑权限
- 解锁需导师审批或教学秘书强制解锁
- 教学秘书强制解锁需上传特批附件（如院领导签字），记录 `is_force=true`，记入审计日志
- 导师超时 48h 未处理解锁申请，系统自动生成待办给教学秘书

### 7.7 时间敏感

- 所有截止时间以服务器北京时间为准，误差不超过 1 秒
- 超时 1 秒即算逾期，严格校验
- 前端倒计时结束即禁用上传按钮（后端同样校验时间，双重保障）

---

## 8. 状态字典

### 8.1 课题状态（Topic Status）

| 状态值 | 含义 |
| --- | --- |
| DRAFT | 草稿 |
| PENDING_REVIEW | 待专业审核 |
| APPROVED | 已入库/可选 |
| REJECTED | 已驳回 |
| FULL | 名额已满（自动计算） |

### 8.2 选题申请状态（TopicApply Status）

| 状态值 | 含义 |
| --- | --- |
| PENDING | 待导师审核 |
| APPROVED | 已通过 |
| REJECTED | 已驳回 |
| CANCELLED | 已撤回 |
| TIMEOUT_REJECTED | 超时自动驳回 |

### 8.3 文档状态（Document Status）

| 状态值 | 含义 |
| --- | --- |
| DRAFT | 草稿 |
| SUBMITTED | 待批阅 |
| APPROVED | 已通过 |
| RETURNED | 退回修改 |
| FINALIZED | 已定稿 |
| UNLOCKED | 解锁修改中 |

### 8.4 查重记录状态（PlagiarismRecord Status）

| 状态值 | 含义 |
| --- | --- |
| PROCESSING | 检测中 |
| COMPLETED | 已完成 |
| FAILED | 已失败 |
| FAILED_PENDING_REFUND | 失败待退费 |

### 8.5 换导师申请状态（ChangeAdvisorApplication Status）

| 状态值 | 含义 |
| --- | --- |
| PENDING_OLD | 原导师确认中 |
| PENDING_NEW | 新导师确认中 |
| PENDING_FINAL | 终审中 |
| APPROVED | 已批准 |
| REJECTED | 已驳回 |

### 8.6 答辩组状态（DefenseGroup Status）

| 状态值 | 含义 |
| --- | --- |
| PENDING | 待开始 |
| ONGOING | 进行中 |
| FINISHED | 已结束 |

### 8.7 盲审记录状态（ReviewRecord Status）

| 状态值 | 含义 |
| --- | --- |
| PENDING | 待评阅 |
| SUBMITTED | 已提交 |
| LOCKED | 已锁定入档 |

### 8.8 成绩状态（Score Status）

| 状态值 | 含义 |
| --- | --- |
| DRAFT | 草稿/暂存 |
| PUBLISHED | 已发布 |

### 8.9 师生绑定状态（TeacherStudent Status）

| 状态值 | 含义 |
| --- | --- |
| ACTIVE | 有效绑定 |
| CHANGED | 已换导师 |
| GRADUATED | 已毕业 |

---

## 9. 编码规范

### 9.1 前端规范

- ESLint + Prettier
- TypeScript 严格模式
- 命名约定：组件 PascalCase、变量/函数 camelCase、常量 UPPER_SNAKE_CASE
- 路由级别权限：根据 `user.role` 过滤菜单，未授权页面重定向 403
- 组件级别权限：使用自定义 `<Auth>` 组件或 `useAuth` hook 控制按钮可见性
- 数据范围：后端返回数据时已过滤，前端仅展示

### 9.2 后端规范

- CheckStyle + SonarQube
- 遵循阿里巴巴 Java 开发手册
- 命名约定：类名 PascalCase、方法/变量 camelCase、常量 UPPER_SNAKE_CASE
- 数据库表/字段 snake_case
- 状态枚举全大写

### 9.3 事务注解

所有涉及名额/状态/资金变更的 Service 方法必须加：

```java
@Transactional(rollbackFor = Exception.class)
```

### 9.4 审计注解

关键写操作方法加 `@AuditLog`，由 AOP 拦截记录 before/after JSON：

```java
@AuditLog(module = "选题管理", action = "导师审核通过")
public void approveTopicApply(Long applyId) { ... }
```

### 9.5 权限注解

使用 Sa-Token 的 `@SaCheckPermission("code")` 结合数据范围过滤：

```java
@SaCheckPermission("topic:apply")
public Result<Void> applyTopic(Long topicId) { ... }
```

### 9.6 DTO 转换

使用 MapStruct，**禁止手动 `BeanUtils.copyProperties` 处理复杂转换**：

```java
@Mapper
public interface TopicMapper {
    TopicDTO toDTO(Topic topic);
    Topic toEntity(TopicDTO dto);
}
```

---

## 10. 测试规范

| 测试类型 | 工具/框架 | 覆盖率要求 |
| --- | --- | --- |
| 后端单元测试 | JUnit5 + Mockito | Service 层覆盖率 ≥ 80% |
| 前端单元测试 | Jest + React Testing Library | - |
| 集成测试 | @SpringBootTest + Testcontainers（模拟 MySQL/Redis/RabbitMQ） | - |
| 接口文档 | Swagger 3 (OpenAPI) 自动生成，前端通过 openapi-generator 生成 API 客户端 | - |
| 压测 | JMeter 模拟 100 并发选题，确保 TPS ≥ 100 | - |

---

## 11. 开发命令

> ⚠️ **项目尚未初始化**：以下为脚手架搭建与未来常用命令模板。项目尚未创建任何代码，需先执行初始化命令。

### 11.1 前端脚手架初始化（占位）

```bash
# 创建前端项目（React + TypeScript + Vite）
npm create vite@latest frontend -- --template react-ts

# 进入前端目录
cd frontend

# 安装核心依赖
npm install antd @ant-design/pro-components @ant-design/icons
npm install zustand @tanstack/react-query react-router-dom axios
npm install -D @types/node eslint prettier
```

### 11.2 后端脚手架初始化（占位）

```bash
# 方式一：Spring Initializr（推荐）
# 访问 https://start.spring.io/ 选择：
#   - Spring Boot 3.5
#   - Java 17+
#   - 依赖：Spring Web, Spring Validation, Spring Data Redis, Spring AMQP, MyBatis Plus, MySQL Driver, Lombok

# 方式二：手写 pom.xml（略）
```

### 11.3 未来常用命令模板

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 前端开发服务器启动 |
| `npm run build` | 前端生产构建 |
| `npm run lint` | 前端代码检查 |
| `npm run typecheck` | 前端 TypeScript 类型检查 |
| `npm test` | 前端单元测试 |
| `mvn spring-boot:run` | 后端开发服务器启动 |
| `mvn clean package` | 后端打包 |
| `mvn test` | 后端单元测试 |
| `mvn checkstyle:check` | 后端代码规范检查 |

---

## 12. 文档索引

| 文档 | 相对路径 | 用途 |
| --- | --- | --- |
| 需求文档 | `高校AI智能毕设管理系统 需求文档.md` | 需求规格说明书（SRS），含角色权限矩阵、功能详细说明、状态字典 |
| 开发方案 | `高校AI智能毕设管理系统 开发方案.md` | 技术架构、模块划分、数据库设计要点、核心流程实现方案、AI 集成方案、开发计划 |
| 数据库设计 | `数据库.md` | 完整数据库 DDL、ER 关系、初始化数据脚本、设计要点 |
| 操作手册 | `高校AI智能毕设管理系统操作.md` | 全角色操作手册，含状态机视图、异常处理、四大技术保障机制 |

---

## 附录：开发行为检查清单

AI 代理与开发者在提交代码前，须逐项确认：

- [ ] 涉及名额/状态/资金变更的 Service 方法是否加了 `@Transactional(rollbackFor = Exception.class)`
- [ ] 名额扣减是否使用了行锁 `SELECT ... FOR UPDATE` + 乐观锁 `WHERE version = ?`
- [ ] 用户级防重复提交是否加了 Redis 分布式锁（Key 设计如 `lock:apply:{studentId}`，超时 30s）
- [ ] 异步任务（查重、AI、邮件）是否走 MQ，消费端是否做了幂等去重（`record_id`/`message_id`）
- [ ] MQ 消费失败是否重试 3 次指数退避，仍失败是否进入死信队列
- [ ] 盲审数据是否在 Service 层强制脱敏（`student_name`/`tutor_name`/`student_id` → `***`），严禁前端 CSS 隐藏
- [ ] 换导师操作是否在单事务内完成 6 步原子操作
- [ ] 关键写操作是否加了 `@AuditLog(module="...", action="...")` 注解
- [ ] 权限校验是否使用了 `@SaCheckPermission("code")` 结合数据范围过滤
- [ ] DTO 转换是否使用了 MapStruct，未使用 `BeanUtils.copyProperties` 处理复杂转换
- [ ] 状态流转是否经过 StateProcessor 校验合法性，无非法跳跃
- [ ] 截止时间是否以服务器北京时间为准，误差不超过 1 秒
- [ ] 数据库表是否含 `version`、`create_time`、`update_time` 字段，未建物理外键
- [ ] Service 层单元测试覆盖率是否 ≥ 80%
