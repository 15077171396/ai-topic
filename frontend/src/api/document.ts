import request from '@/utils/request';
import type { IPage } from '@/types/common';
import type {
  DocumentPageQuery,
  DocumentPageVO,
  DocumentVO,
  DocumentHistory,
  GuidanceLogVO,
  DocumentIssueRequest,
  DocumentUploadRequest,
  DocumentCancelRequest,
  DocumentReviewRequest,
  TaskBookConfirmRequest,
  UnlockApplyRequest,
  UnlockApproveRequest,
  ForceUnlockRequest,
  UrgeRequest,
} from '@/types/document';

/**
 * 导师下发文档（通用，支持所有类型：任务书/开题/中期/终稿）
 * multipart/form-data，由浏览器自动设置 boundary
 */
export function issueDocument(data: DocumentIssueRequest, file?: File) {
  const formData = new FormData();
  formData.append('studentId', String(data.studentId));
  formData.append('type', data.type);
  if (data.content) formData.append('content', data.content);
  if (file) formData.append('file', file);
  return request.post<unknown, number>('/document/issue', formData);
}

/** 导师撤回下发文档（documentId 作为 query 参数） */
export function withdrawDocument(documentId: number) {
  return request.put<unknown, void>('/document/withdraw', null, {
    params: { documentId },
  });
}

/**
 * 学生上传文档（基于导师下发的模板编写后上传）
 * multipart/form-data，由浏览器自动设置 boundary
 */
export function studentUploadDocument(data: DocumentUploadRequest, file: File) {
  const formData = new FormData();
  formData.append('documentId', String(data.documentId));
  if (data.remark) formData.append('remark', data.remark);
  formData.append('file', file);
  return request.post<unknown, void>('/document/upload', formData);
}

/** 学生撤回上传（导师审核前） */
export function cancelUpload(data: DocumentCancelRequest) {
  return request.put<unknown, void>('/document/cancel', data);
}

/** 导师审核文档（通用，支持所有类型） */
export function reviewDocument(data: DocumentReviewRequest) {
  return request.put<unknown, void>('/document/review', data);
}

/** 学生确认任务书签收 */
export function confirmTaskBook(data: TaskBookConfirmRequest) {
  return request.put<unknown, void>('/document/taskbook/confirm', data);
}

/** 定稿确认（documentId 作为 query 参数，仅最终论文） */
export function finalizeDocument(documentId: number) {
  return request.put<unknown, void>('/document/finalize', null, {
    params: { documentId },
  });
}

/** 申请解锁 */
export function applyUnlock(data: UnlockApplyRequest) {
  return request.post<unknown, void>('/document/unlock/apply', data);
}

/** 审批解锁 */
export function approveUnlock(data: UnlockApproveRequest) {
  return request.put<unknown, void>('/document/unlock/approve', data);
}

/** 强制解锁（multipart/form-data，可选附件，由浏览器自动设置 boundary） */
export function forceUnlock(data: ForceUnlockRequest, attachment?: File) {
  const formData = new FormData();
  formData.append('documentId', String(data.documentId));
  formData.append('reason', data.reason);
  if (attachment) formData.append('attachment', attachment);
  return request.put<unknown, void>('/document/unlock/force', formData);
}

/** 一键催交 */
export function urgeSubmit(data: UrgeRequest) {
  return request.post<unknown, void>('/document/urge', data);
}

/** 分页查询文档 */
export function getDocumentPage(params: DocumentPageQuery) {
  return request.get<unknown, IPage<DocumentPageVO>>('/document/page', { params });
}

/** 文档详情（documentId 作为 query 参数） */
export function getDocumentDetail(documentId: number) {
  return request.get<unknown, DocumentVO>('/document/detail', {
    params: { documentId },
  });
}

/** 历史版本（documentId 作为 query 参数） */
export function getDocumentHistory(documentId: number) {
  return request.get<unknown, DocumentHistory[]>('/document/history', {
    params: { documentId },
  });
}

/** 查询文档师生指导日志（documentId 作为 query 参数） */
export function getGuidanceLog(documentId: number) {
  return request.get<unknown, GuidanceLogVO[]>('/document/guidance-log', {
    params: { documentId },
  });
}

/** 查询本人文档（type 作为 query 参数） */
export function getMyDocument(type: string) {
  return request.get<unknown, DocumentVO>('/document/my', {
    params: { type },
  });
}
