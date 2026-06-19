// 选题申请分页查询参数（对应后端 TopicApplyPageQuery）
export interface TopicApplyPageQuery {
  current?: number;
  size?: number;
  studentId?: number;
  topicId?: number;
  teacherId?: number;
  status?: string;  // PENDING/APPROVED/REJECTED/CANCELLED/TIMEOUT_REJECTED
}

// 选题申请分页 VO（对应后端 TopicApplyPageVO）
export interface TopicApplyPageVO {
  id: number;
  studentId: number;
  studentName: string;
  topicId: number;
  topicTitle: string;
  teacherId: number;
  teacherName: string;
  status: string;
  applyTime?: string;
  rejectReason?: string;
  version: number;
  createTime?: string;
  updateTime?: string;
}

// 选题申请详情 VO（对应后端 TopicApplyVO，继承 TopicApplyPageVO）
export type TopicApplyVO = TopicApplyPageVO;

// 选题申请请求（对应后端 TopicApplyRequest）
export interface TopicApplyRequest {
  topicId: number;
}

// 选题审核请求（对应后端 TopicApplyReviewRequest）
export interface TopicApplyReviewRequest {
  applyId: number;
  approved: boolean;
  rejectReason?: string;
}

// 选题批量审核请求（对应后端 TopicApplyBatchReviewRequest）
export interface TopicApplyBatchReviewRequest {
  applyIds: number[];
  approved: boolean;
  rejectReason?: string;
}

// 撤回选题申请请求（对应后端 TopicCancelApplyRequest）
export interface TopicCancelApplyRequest {
  applyId: number;
  reason?: string;
}
