// 文档分页查询参数（对应后端 DocumentPageQuery）
export interface DocumentPageQuery {
  current?: number;
  size?: number;
  studentId?: number;
  teacherId?: number;
  type?: string;        // 文档类型：TASK_BOOK/PROPOSAL/MIDTERM/FINAL
  status?: string;      // 文档状态：DRAFT/SUBMITTED/APPROVED/RETURNED/FINALIZED/UNLOCKED
}

// 文档分页 VO（对应后端 DocumentPageVO）
export interface DocumentPageVO {
  id: number;
  studentId: number;
  studentName: string;
  teacherId: number;
  teacherName: string;
  type: string;
  docVersion: number;
  fileName: string;
  fileSize: number;
  status: string;
  isLocked: number;
  submitTime?: string;
  approvalTime?: string;
  /** 最后修改人角色：TEACHER/STUDENT（区分导师下发待确认/学生上传待审核） */
  lastModifiedBy?: string;
  createTime?: string;
}

// 文档详情 VO（对应后端 DocumentVO）
export interface DocumentVO {
  id: number;
  studentId: number;
  studentName: string;
  teacherId: number;
  teacherName: string;
  topicId: number;
  topicTitle: string;
  type: string;
  docVersion: number;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  status: string;
  isLocked: number;
  submitTime?: string;
  approvalTime?: string;
  comment?: string;
  parentId?: number;
  /** 最后修改人角色：TEACHER/STUDENT（任务书场景区分待确认/待审核） */
  lastModifiedBy?: string;
  createTime?: string;
  updateTime?: string;
}

// 师生指导日志 VO（对应后端 GuidanceLogVO）
export interface GuidanceLogVO {
  id: number;
  docId: number;
  studentId: number;
  studentName: string;
  teacherId: number;
  teacherName: string;
  docType: string;
  docVersion: number;
  operatorId: number;
  operatorName: string;
  operatorRole: string;       // TEACHER/STUDENT/ADMIN
  action: string;             // GuidanceActionEnum code
  comment?: string;
  fileUrl?: string;
  fileName?: string;
  createTime?: string;
}

// 文档历史版本（对应后端 DocumentHistory，继承 BaseEntity）
export interface DocumentHistory {
  id: number;
  docId: number;
  docVersion: number;
  fileUrl: string;
  fileName: string;
  fileSize: number;
  status: string;
  submitTime?: string;
  createTime?: string;
  updateTime?: string;
  version: number;
}

// 导师下发文档请求（通用，支持所有文档类型）
export interface DocumentIssueRequest {
  studentId: number;
  type: string;         // TASK_BOOK/PROPOSAL/MIDTERM/FINAL
  content?: string;     // 富文本内容（与文件二选一或同时提供）
}

// 学生上传文档请求（基于导师下发的模板编写后上传）
export interface DocumentUploadRequest {
  documentId: number;
  remark?: string;      // 修改说明
}

// 撤回文档请求（对应后端 DocumentCancelRequest，用于学生撤回上传）
export interface DocumentCancelRequest {
  documentId: number;
  reason?: string;
}

// 导师审核文档请求（通用，支持所有文档类型）
export interface DocumentReviewRequest {
  documentId: number;
  approved: boolean;
  comment?: string;
}

// 学生确认任务书请求（对应后端 TaskBookConfirmRequest）
export interface TaskBookConfirmRequest {
  documentId: number;
}

// 申请解锁请求（对应后端 UnlockApplyRequest）
export interface UnlockApplyRequest {
  documentId: number;
  reason: string;
}

// 审批解锁请求（对应后端 UnlockApproveRequest）
export interface UnlockApproveRequest {
  documentId: number;
  approved: boolean;
  opinion?: string;
}

// 强制解锁请求（对应后端 ForceUnlockRequest）
export interface ForceUnlockRequest {
  documentId: number;
  reason: string;
}

// 一键催交请求（对应后端 UrgeRequest）
export interface UrgeRequest {
  studentIds: number[];
  type: string;
  content?: string;
}

// 文档类型枚举
export const DocumentTypeEnum = {
  TASK_BOOK: 'TASK_BOOK',
  PROPOSAL: 'PROPOSAL',
  MIDTERM: 'MIDTERM',
  FINAL: 'FINAL',
} as const;

// 文档状态枚举
export const DocumentStatusEnum = {
  DRAFT: 'DRAFT',
  SUBMITTED: 'SUBMITTED',
  APPROVED: 'APPROVED',
  RETURNED: 'RETURNED',
  FINALIZED: 'FINALIZED',
  UNLOCKED: 'UNLOCKED',
} as const;

// 文档状态中文映射（ProTable valueEnum 格式）
export const documentStatusValueEnum = {
  DRAFT: { text: '草稿', status: 'Default' },
  SUBMITTED: { text: '待批阅', status: 'Processing' },
  APPROVED: { text: '已通过', status: 'Success' },
  RETURNED: { text: '退回修改', status: 'Warning' },
  FINALIZED: { text: '已定稿', status: 'Success' },
  UNLOCKED: { text: '解锁中', status: 'Processing' },
} as const;

// 文档类型中文映射（ProTable valueEnum 格式）
export const documentTypeValueEnum = {
  TASK_BOOK: { text: '任务书' },
  PROPOSAL: { text: '开题报告' },
  MIDTERM: { text: '中期报告' },
  FINAL: { text: '毕业论文' },
} as const;

// 指导日志操作类型中文映射（对应后端 GuidanceActionEnum）
export const guidanceActionValueEnum = {
  // 任务书相关（保留兼容）
  TASK_BOOK_ISSUE: { text: '导师下达任务书', color: 'blue' },
  TASK_BOOK_WITHDRAW: { text: '导师撤回任务书', color: 'orange' },
  TASK_BOOK_STUDENT_MODIFY: { text: '学生修改上传任务书', color: 'cyan' },
  TASK_BOOK_REVIEW_PASS: { text: '导师审核任务书通过', color: 'green' },
  TASK_BOOK_REVIEW_RETURN: { text: '导师审核任务书退回', color: 'red' },
  TASK_BOOK_CONFIRM: { text: '学生确认任务书', color: 'green' },
  // 通用文档流程（统一支持所有文档类型）
  DOCUMENT_ISSUE: { text: '导师下发文档', color: 'blue' },
  DOCUMENT_WITHDRAW: { text: '导师撤回文档', color: 'orange' },
  STUDENT_UPLOAD: { text: '学生上传文档', color: 'cyan' },
  DOCUMENT_REVIEW_PASS: { text: '导师审核通过', color: 'green' },
  DOCUMENT_REVIEW_RETURN: { text: '导师审核退回', color: 'red' },
  // 开题/中期/论文相关（保留兼容）
  SUBMIT: { text: '学生提交文档', color: 'blue' },
  CANCEL: { text: '学生撤回文档', color: 'orange' },
  REVIEW_PASS: { text: '导师批阅通过', color: 'green' },
  REVIEW_RETURN: { text: '导师批阅退回', color: 'red' },
  FINALIZE: { text: '导师定稿确认', color: 'green' },
  // 解锁相关
  UNLOCK_APPLY: { text: '学生申请解锁', color: 'orange' },
  UNLOCK_APPROVE: { text: '导师同意解锁', color: 'green' },
  UNLOCK_REJECT: { text: '导师驳回解锁', color: 'red' },
  FORCE_UNLOCK: { text: '教学秘书强制解锁', color: 'purple' },
} as const;
