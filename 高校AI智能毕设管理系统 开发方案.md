高校AI智能毕设管理系统 开发方案
________________________________________
1. 总体技术架构
1.1 架构风格
1.2 技术栈明细
层级	技术选型	说明
前端	React 18 + TypeScript + Vite	构建工具，快速冷启动
UI框架	Ant Design Pro + ProComponents	企业级中后台模板，提供布局、表格、表单等高级组件
状态管理	Zustand + React Query	全局状态（用户信息、权限）+ 服务端状态缓存、自动刷新
路由	React Router v6	权限路由懒加载
HTTP客户端	Axios + React Query	统一拦截Token、错误处理
后端	Spring Boot 3.5	基础框架
权限认证	Sa-Token	轻量级RBAC，支持注解鉴权、数据范围过滤
ORM	MyBatis Plus	简化单表操作，提供分页、乐观锁插件
工作流	Flowable	处理选题审批、换导师等复杂流程（可选，也可用状态机简化）
定时任务	Quartz	超时自动驳回、定期归档、催交
参数校验	Spring Validation + 自定义校验	业务规则校验
对象映射	MapStruct	DTO与Entity转换，性能优于反射
数据库	MySQL 8.0	主库，支持事务、行锁
缓存	Redis（单机/集群）	分布式锁、会话存储、热点数据缓存（如配置）
搜索	Elasticsearch 8.x	课题库全文检索、文档搜索
消息队列	RabbitMQ	异步处理（查重、AI生成、邮件、报表导出）
文件存储	腾讯云COS（或MinIO）	存储论文、报告、附件
AI集成	DeepSeek API（官方SDK）	选题推荐、文献推荐、智能润色、AI预评阅
1.3 部署与运维
•	容器化：Docker + Kubernetes（可选），环境变量管理配置。
•	CI/CD：GitLab CI / Jenkins，自动构建、单元测试、镜像推送。
•	日志监控：ELK（Elasticsearch + Logstash + Kibana）收集应用日志，Prometheus + Grafana监控JVM、数据库、MQ等指标。
________________________________________
2. 系统模块划分
按业务领域划分，每个模块包含Controller、Service、DAO、Model、DTO等，模块间通过Service接口交互，避免跨模块直接访问数据库。
模块名称	核心功能	依赖模块
用户权限模块	用户管理、角色权限、登录认证、数据范围过滤、操作日志	无
课题管理模块	课题申报、审核、入库、浏览、搜索（ES同步）、名额管理	用户模块、消息模块
选题管理模块	学生申请、导师审核、撤回、超时自动驳回、并发控制	课题模块、用户模块、消息模块
文档管理模块	文档提交、版本管理、批阅、定稿、解锁申请、文件存储（COS）	用户模块、消息模块、文件模块
查重/AIGC模块	查重提交、异步回调、报告存储、次数管理、退费处理	文档模块、消息模块、第三方API
评审答辩模块	盲审分组、在线盲评、答辩分组、答辩成绩录入、决议书生成	用户模块、文档模块、消息模块
成绩管理模块	指导分录入、评阅分、答辩分合成、权重配置、成绩发布	评审答辩模块、用户模块
流程管理模块	换导师流程、自主申报流程、异常干预（代理审批、强制解锁）	用户模块、选题模块、消息模块
系统配置模块	时间轴设置、评分模板配置、全局参数、第三方集成配置（仅集成管理员）	无
统计报表模块	进度看板、报表导出、抽检打包（异步）	各业务模块、ES、消息模块
消息通知模块	站内信、邮件、企业微信/短信发送（异步MQ）	用户模块、MQ
审计日志模块	操作日志记录（AOP拦截）、Diff生成、查询导出	无
AI集成模块	调用DeepSeek API提供智能功能，封装为公共服务	课题、文档模块
________________________________________
3. 数据库设计核心要点
3.1 ER图核心实体关系
User (用户) 
  ├─ Teacher_Student (师生绑定)
  ├─ Topic (课题) 1:N (教师发布)
  ├─ Topic_Apply (选题申请) N:1 (学生申请课题)
  ├─ Document (文档) 1:N (学生提交)
  ├─ Plagiarism_Record (查重记录) N:1 (文档)
  ├─ Defense_Group (答辩组) N:1 (秘书创建)
  ├─ Score (成绩) N:1 (学生)
  └─ Audit_Log (审计日志) N:1 (操作人)
3.2 关键表结构设计（DDL示例片段）
课题表（topic）：
CREATE TABLE topic (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  teacher_id BIGINT NOT NULL COMMENT '指导教师ID',
  title VARCHAR(200) NOT NULL,
  description TEXT,
  quota_total INT DEFAULT 5,
  quota_used INT DEFAULT 0,
  quota_locked INT DEFAULT 0,
  status VARCHAR(20) DEFAULT 'DRAFT', -- DRAFT, PENDING_REVIEW, APPROVED, REJECTED, FULL
  dept_id BIGINT COMMENT '所属专业',
  version INT DEFAULT 0 COMMENT '乐观锁',
  create_time DATETIME,
  update_time DATETIME,
  INDEX idx_teacher (teacher_id),
  INDEX idx_status (status)
) ENGINE=InnoDB;
选题申请表（topic_apply）：
CREATE TABLE topic_apply (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  student_id BIGINT NOT NULL,
  topic_id BIGINT NOT NULL,
  status VARCHAR(20) DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED, CANCELLED, TIMEOUT_REJECTED
  apply_time DATETIME,
  process_instance_id VARCHAR(64) COMMENT 'Flowable流程实例ID（若用工作流）',
  version INT DEFAULT 0,
  UNIQUE KEY uk_student_active (student_id) WHERE status IN ('PENDING', 'APPROVED') -- 保证一个学生只有一个活跃申请
);
师生绑定表（teacher_student）：
CREATE TABLE teacher_student (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  teacher_id BIGINT NOT NULL,
  student_id BIGINT NOT NULL,
  topic_id BIGINT NOT NULL,
  bind_time DATETIME,
  status VARCHAR(20) DEFAULT 'ACTIVE', -- ACTIVE, CHANGED, GRADUATED
  UNIQUE KEY uk_student (student_id)
);
文档表（document）：
CREATE TABLE document (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  student_id BIGINT NOT NULL,
  type VARCHAR(20) NOT NULL, -- TASK_BOOK, PROPOSAL, MIDTERM, FINAL
  version INT DEFAULT 1,
  file_url VARCHAR(500),
  status VARCHAR(20) DEFAULT 'DRAFT', -- DRAFT, SUBMITTED, APPROVED, RETURNED, FINALIZED, UNLOCKED
  is_locked BOOLEAN DEFAULT FALSE,
  submit_time DATETIME,
  update_time DATETIME,
  parent_id BIGINT COMMENT '上一版本ID，用于追溯',
  INDEX idx_student_type (student_id, type)
);
查重记录表（plagiarism_record）：
CREATE TABLE plagiarism_record (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  student_id BIGINT NOT NULL,
  doc_id BIGINT NOT NULL,
  status VARCHAR(20) DEFAULT 'PROCESSING', -- PROCESSING, COMPLETED, FAILED_PENDING_REFUND
  similarity DECIMAL(5,2),
  report_url VARCHAR(500),
  supplier_order_id VARCHAR(100),
  retry_count INT DEFAULT 0,
  create_time DATETIME,
  callback_time DATETIME
);
审计日志表（audit_log）：
CREATE TABLE audit_log (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  operator_id BIGINT,
  operator_name VARCHAR(50),
  action VARCHAR(100),
  module VARCHAR(50),
  ip VARCHAR(45),
  user_agent VARCHAR(255),
  before_snapshot JSON,
  after_snapshot JSON,
  create_time DATETIME,
  INDEX idx_operator_time (operator_id, create_time)
);
注意：所有表均含version字段用于乐观锁，且开启MyBatis-Plus的@Version注解。
________________________________________
4. 核心业务流程实现方案
4.1 选题并发控制（重点）
技术组合：
•	数据库行锁：SELECT ... FOR UPDATE 锁定课题行，防止超卖。
•	乐观锁：更新时检查version字段，若被修改则重试。
•	Redis分布式锁：用户级别防重复提交（lock:apply:studentId，超时30秒）。
导师审核同样使用行锁更新quota_used和quota_locked，并绑定师生关系。
4.2 状态机驱动实现
采用 状态模式 + 策略工厂，每个实体（课题、选题、文档）的状态流转封装在独立的StateProcessor中，避免if-else泛滥。
状态流转时记录操作日志，并触发相关事件（发送通知、更新ES索引）。
4.3 异步任务与幂等性
•	查重流程：
a.	前端点击“提交查重”，后端扣减次数（UPDATE user SET quota = quota - 1 WHERE quota > 0，乐观锁），创建PlagiarismRecord状态PROCESSING，发送MQ消息（含record_id）。
b.	消费者接收消息，调用第三方API，成功则更新状态为COMPLETED并存储报告URL；失败则状态置为FAILED_PENDING_REFUND，并生成退费待办（另表）。
c.	为防止重复消费，消费者使用record_id作为幂等键，先查记录状态，若已处理则直接ACK。
d.	重试机制：消费失败（非业务异常）自动重试3次，间隔指数退避，仍失败则进入死信队列，人工介入。
•	邮件/消息发送：同样通过MQ，消费者内使用message_id去重。
4.4 盲审脱敏
在Service层封装一个DataMaskingService，在返回盲审数据时，对特定字段进行替换：
严禁前端依赖CSS隐藏，后端直接返回脱敏数据。
4.5 换导师流程（原子事务）
使用@Transactional包裹以下操作：
1.	解除旧师生绑定（teacher_student状态改为CHANGED）。
2.	释放旧导师名额（quota_used - 1）。
3.	创建新师生绑定（状态ACTIVE）。
4.	占用新导师名额（quota_used + 1）。
5.	更新相关文档、待办中的导师信息。
6.	记录换导师日志（触发审计）。
任何一步失败，整体回滚。
4.6 定时任务（Quartz）
•	超时自动驳回选题：每小时扫描topic_apply状态为PENDING且超时（超过导师审核时限），执行释放逻辑。
•	催交通知：每日扫描document状态为RETURNED或DRAFT且临近截止日期的，发送催交提醒。
•	归档锁定：答辩后窗口结束，自动锁定文档写权限。
•	数据备份：每日凌晨冷备。
________________________________________
5. 前端架构设计
5.1 项目结构
src/
├── api/                 # API请求定义（按模块）
├── assets/              # 静态资源
├── components/          # 通用组件（ProTable封装、文件上传等）
├── hooks/               # 自定义Hooks（useAuth、useQuery等）
├── layouts/             # 布局（BasicLayout、BlankLayout）
├── pages/               # 页面（按角色/功能划分）
│   ├── student/
│   ├── advisor/
│   ├── deptHead/
│   ├── secretary/
│   ├── admin/
│   └── common/
├── stores/              # Zustand store（userStore、appStore）
├── types/               # TypeScript类型定义
├── utils/               # 工具（axios拦截、权限校验、日期格式化等）
├── routes/              # 路由配置（动态加载、权限过滤）
└── App.tsx
5.2 状态管理策略
•	Zustand：管理全局状态（用户信息、权限、主题、全局配置），持久化到localStorage（敏感信息除外）。
•	React Query：管理服务端数据（列表、详情），启用缓存、自动重试、轮询（如查重状态轮询），通过useQuery和useMutation实现。
•	路由权限：从后端获取菜单/权限列表，动态生成路由，渲染<Route>。
5.3 前端性能优化
•	使用React.lazy + Suspense按需加载页面。
•	列表使用ProTable自带的虚拟滚动（大数据量）。
•	大文件上传采用分片上传（COS SDK），并显示进度条。
•	WebSocket（或SSE）用于实时通知（新消息、审批提醒）。
5.4 权限控制
•	路由级别：根据user.role过滤菜单，未授权页面重定向403。
•	组件级别：使用自定义<Auth>组件或useAuth hook控制按钮可见性。
•	数据范围：后端返回数据时已过滤，前端仅展示。
________________________________________
6. AI集成方案（DeepSeek）
6.1 集成方式
•	通过DeepSeek官方REST API（或SDK）进行调用，统一封装在AiService中。
•	使用RestTemplate或WebClient，配置连接池和超时。
•	异步调用，通过MQ发布任务，消费端调用AI并保存结果。
6.2 AI功能模块
功能	触发点	调用方式	结果处理
选题推荐	学生浏览课题库时	根据学生专业、兴趣标签、历史成绩，请求AI推荐	返回推荐课题列表，前端展示
文献推荐	学生提交开题报告时	提取报告关键词，请求AI推荐文献	生成参考文献建议，学生可一键导入
智能润色	学生在文档编辑页面	提交待润色片段，AI返回润色结果	预览并接受/拒绝
AI预评阅	学生提交终稿后（导师前）	上传论文全文，AI生成评分和评语	生成预评阅报告，学生和导师可见，辅助修改
课题质量评估	专业负责人审核课题时	分析课题描述，输出创新性/难度分数	展示评分，辅助审核决策
6.3 成本控制
•	缓存常用结果（如选题推荐，缓存1天）。
•	设置调用频率限制（学生每人每天限5次润色）。
•	超长文本分段处理（如全文预评阅，分章节调用）。
________________________________________
7. 开发计划与里程碑（建议）
采用敏捷迭代，分4个阶段，每阶段2-3周。



阶段	周期	核心交付
阶段0	第1-2周	- 技术架构搭建（Spring Boot初始化、前端脚手架）
- 数据库设计评审
- 基础权限模块开发（登录、角色、数据范围）
- 消息队列、Redis集成
阶段1	第3-5周	- 课题管理模块（申报、审核、搜索）
- 选题管理模块（申请、审核、并发控制）
- 文档提交与批阅基础功能
- 核心状态机实现
阶段2	第6-8周	- 查重/AIGC模块（异步调用、回调）
- 评审答辩模块（盲审、分组、打分）
- 成绩合成与发布
- 定时任务（超时、催交）
阶段3	第9-11周	- 换导师流程（Flowable集成）
- 系统配置管理（时间轴、权重）
- 报表与抽检打包
- AI集成（全部功能）
- 审计日志完善
阶段4	第12-13周	- 全面测试（单元、集成、压测）
- 文档编写
- 部署上线（预生产）
- 用户培训与试运行
________________________________________
8. 非功能性需求实现方案
8.1 性能保障
•	数据库：合理索引（根据查询分析器），读写分离（从库用于报表查询）。
•	缓存：热点数据（配置、课题列表）缓存Redis，有效期动态。
•	MQ异步：所有耗时操作（查重、邮件、导出）走MQ，削峰填谷。
•	限流：使用Guava RateLimiter或Sentinel对核心接口（选题申请）进行限流，防止突发流量。
•	压测：使用JMeter模拟100并发选题，确保TPS≥100。
8.2 高可用
•	Redis和RabbitMQ采用集群部署。
•	应用水平扩展（无状态），Nginx负载均衡。
•	数据库主从同步，定期备份。
8.3 安全合规
•	传输加密：全站HTTPS。
•	密码加密：BCrypt。
•	敏感数据加密：身份证号等使用AES。
•	SQL注入防护：MyBatis参数绑定。
•	XSS防护：前端输入过滤，后端输出转义。
•	审计日志：所有写操作记录before/after JSON快照，存储3年。
•	数据归档：归档后写锁定，仅可读。
8.4 审计实现
使用Spring AOP拦截所有@Service方法，通过注解@AuditLog(module = "...", action = "...")，记录操作前后对象Diff（使用BeanUtils或Jackson），异步发送到ELK。关键操作（如成绩发布、强制干预）记录日志且发送告警。
________________________________________
9. 风险与应对策略
风险	影响	应对措施
并发选课超卖	业务混乱	行锁+乐观锁+分布式锁三保险，压测验证
第三方查重接口不稳定	流程中断	MQ重试+死信队列人工补偿，失败退费待办
AI调用延迟或超时	用户体验下降	异步处理，前端轮询结果，设置合理超时（30s）
性能瓶颈（数据库）	响应慢	索引优化、读写分离、缓存热点数据，必要时分库分表（预留方案）
权限数据范围实现复杂	越权访问	自定义Sa-Token扩展，使用@SaCheckPermission结合SPEL表达式
前端权限控制绕过	安全风险	后端严格校验，前端仅作展示
Flowable学习成本高	开发进度延迟	仅将复杂流程（换导师）交予Flowable，简单状态机自定义实现
文件存储容量增长快	存储成本高	定期清理过期临时文件，归档历史数据到冷存储
________________________________________
10. 开发与测试规范
•	代码规范：前端ESLint + Prettier，后端CheckStyle + SonarQube。
•	单元测试：JUnit5 + Mockito（Service层覆盖率≥80%），前端Jest + React Testing Library。
•	集成测试：@SpringBootTest + Testcontainers（模拟MySQL、Redis、RabbitMQ）。
•	接口文档：使用Swagger 3（OpenAPI）自动生成，前端通过openapi-generator生成API客户端。
________________________________________

