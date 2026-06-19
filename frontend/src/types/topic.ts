// 课题分页查询参数（对应后端 TopicPageQuery）
export interface TopicPageQuery {
  current?: number;
  size?: number;
  keyword?: string;       // FULLTEXT 检索关键词
  status?: string;        // 课题状态：DRAFT/PENDING_REVIEW/APPROVED/REJECTED/FULL
  teacherId?: number;
  deptId?: number;
  majorId?: number;
  isCrossMajor?: number;
}

// 课题分页 VO（对应后端 TopicPageVO）
export interface TopicPageVO {
  id: number;
  teacherId: number;
  teacherName: string;
  deptId: number;
  deptName: string;
  majorId?: number;
  majorName?: string;
  title: string;
  description?: string;
  requirements?: string;
  quotaTotal: number;
  quotaUsed: number;
  quotaLocked: number;
  remainingQuota: number;
  status: string;
  source: string;         // TEACHER/STUDENT
  isCrossMajor: number;
  aiQualityScore?: number;
  similarityWarning: number;
  version?: number;
  createTime?: string;
  updateTime?: string;
}

// 课题详情 VO（对应后端 TopicVO，继承 TopicPageVO 并扩展）
export interface TopicVO extends TopicPageVO {
  similarityThreshold?: number;
  version: number;
}

// 课题申报请求（对应后端 TopicDeclareRequest）
export interface TopicDeclareRequest {
  title: string;
  description?: string;
  requirements?: string;
  quotaTotal: number;
  deptId: number;
  majorId?: number;
  isCrossMajor?: number;
  similarityThreshold?: number;
}

// 课题编辑请求（对应后端 TopicUpdateRequest）
export interface TopicUpdateRequest {
  id: number;
  title?: string;
  description?: string;
  requirements?: string;
  quotaTotal?: number;
  deptId?: number;
  majorId?: number;
  isCrossMajor?: number;
  similarityThreshold?: number;
  version: number;
}

// 课题审核请求（对应后端 TopicReviewRequest）
export interface TopicReviewRequest {
  id: number;
  approved: boolean;
  rejectReason?: string;
  version: number;
}
