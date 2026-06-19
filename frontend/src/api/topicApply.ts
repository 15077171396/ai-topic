import request from '@/utils/request';
import type { IPage } from '@/types/common';
import type {
  TopicApplyPageQuery,
  TopicApplyPageVO,
  TopicApplyRequest,
  TopicApplyReviewRequest,
  TopicApplyBatchReviewRequest,
  TopicCancelApplyRequest,
} from '@/types/topicApply';

/** 学生申请选题 */
export function applyTopic(data: TopicApplyRequest) {
  return request.post<unknown, number>('/topicApply/apply', data);
}

/** 撤回选题申请 */
export function cancelApply(data: TopicCancelApplyRequest) {
  return request.put<unknown, void>('/topicApply/cancel', data);
}

/** 导师审核选题申请 */
export function reviewApply(data: TopicApplyReviewRequest) {
  return request.put<unknown, void>('/topicApply/review', data);
}

/** 批量审核选题申请（返回失败的申请ID列表） */
export function batchReviewApply(data: TopicApplyBatchReviewRequest) {
  return request.put<unknown, number[]>('/topicApply/batchReview', data);
}

/** 分页查询选题申请 */
export function getApplyPage(params: TopicApplyPageQuery) {
  return request.get<unknown, IPage<TopicApplyPageVO>>('/topicApply/page', { params });
}

/** 学生查询本人选题申请 */
export function getMyApplies() {
  return request.get<unknown, IPage<TopicApplyPageVO>>('/topicApply/myApplies');
}
