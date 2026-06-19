import request from '@/utils/request';
import type { IPage } from '@/types/common';
import type {
  TopicPageQuery,
  TopicPageVO,
  TopicVO,
  TopicDeclareRequest,
  TopicUpdateRequest,
  TopicReviewRequest,
} from '@/types/topic';

/** 教师申报课题 */
export function declareTopic(data: TopicDeclareRequest) {
  return request.post<unknown, number>('/topic/declare', data);
}

/** 编辑课题 */
export function updateTopic(data: TopicUpdateRequest) {
  return request.put<unknown, void>('/topic', data);
}

/** 删除课题 */
export function deleteTopic(id: number) {
  return request.delete<unknown, void>(`/topic/${id}`);
}

/** 提交审核（version 作为 query 参数） */
export function submitTopicForReview(id: number, version: number) {
  return request.put<unknown, void>(`/topic/submit/${id}`, null, {
    params: { version },
  });
}

/** 专业负责人审核课题 */
export function reviewTopic(data: TopicReviewRequest) {
  return request.put<unknown, void>('/topic/review', data);
}

/** 分页查询课题 */
export function getTopicPage(params: TopicPageQuery) {
  return request.get<unknown, IPage<TopicPageVO>>('/topic/page', { params });
}

/** 课题库浏览（仅 APPROVED） */
export function getTopicLibrary(params: TopicPageQuery) {
  return request.get<unknown, IPage<TopicPageVO>>('/topic/library', { params });
}

/** 课题详情 */
export function getTopicDetail(id: number) {
  return request.get<unknown, TopicVO>(`/topic/${id}`);
}
