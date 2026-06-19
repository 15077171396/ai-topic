-- =====================================================
-- 文档管理模块流程升级脚本
-- =====================================================
-- 背景：统一所有文档类型（任务书/开题报告/中期报告/最终论文）的流程为
--       导师下发模板 → 学生编写上传 → 导师审核 → 不通过则学生继续修改上传 → 循环直到通过
--
-- 变更内容：
--   1. 新增各文档类型的"导师下发"和"学生上传"权限码
--      - 开题报告：document:proposal:issue / document:proposal:upload
--      - 中期报告：document:midterm:issue / document:midterm:upload
--      - 最终论文：document:final:issue / document:final:upload
--      - 任务书：document:taskbook:upload（替代原 studentModify）
--   2. 任务书的 studentModify 权限码保留兼容，新流程统一使用 upload
--   3. 调整角色权限分配
-- =====================================================

-- 1. 新增权限码
INSERT INTO permission (id, parent_id, name, code, type, sort_order) VALUES
-- 任务书：学生上传（替代原 studentModify，语义统一）
(4016, 401, '学生上传任务书', 'document:taskbook:upload', 2, 4),
-- 开题报告：导师下发 + 学生上传
(4024, 402, '下发开题模板', 'document:proposal:issue', 2, 4),
(4025, 402, '上传开题报告', 'document:proposal:upload', 2, 5),
-- 中期报告：导师下发 + 学生上传
(4033, 403, '下发中期模板', 'document:midterm:issue', 2, 3),
(4034, 403, '上传中期报告', 'document:midterm:upload', 2, 4),
-- 最终论文：导师下发 + 学生上传
(4047, 404, '下发论文模板', 'document:final:issue', 2, 7),
(4048, 404, '上传论文', 'document:final:upload', 2, 8);

-- 2. 学生角色（role_id=1）权限分配
--    新增 upload 权限，保留原 submit 权限兼容
INSERT IGNORE INTO role_permission (role_id, permission_id) VALUES
(1, 4016), -- document:taskbook:upload
(1, 4025), -- document:proposal:upload
(1, 4034), -- document:midterm:upload
(1, 4048); -- document:final:upload

-- 3. 导师角色（role_id=2）权限分配
--    新增 issue 权限（下发模板）
INSERT IGNORE INTO role_permission (role_id, permission_id) VALUES
(2, 4024), -- document:proposal:issue
(2, 4033), -- document:midterm:issue
(2, 4047); -- document:final:issue

-- 4. 说明
--    - 导师审核权限复用现有的 document:proposal:review / document:midterm:review
--    - 任务书审核复用 document:taskbook:review
--    - 最终论文审核复用 document:final:finalize（定稿即审核通过）
--    - 导师撤回下发复用现有的 document:taskbook:withdraw，开题/中期/终稿的撤回使用 issue 权限校验
--    - 原 document:taskbook:studentModify 权限码保留，但新流程使用 document:taskbook:upload
