import request from '@/utils/request';
import type { MajorSaveRequest, MajorVO } from '@/types/major';

/** 查询专业列表（可选按院系筛选） */
export function getMajorList(deptId?: number) {
  return request.get<unknown, MajorVO[]>('/major/list', { params: { deptId } });
}

/** 新增专业 */
export function addMajor(data: MajorSaveRequest) {
  return request.post<unknown, void>('/major', data);
}

/** 编辑专业 */
export function updateMajor(data: MajorSaveRequest) {
  return request.put<unknown, void>('/major', data);
}

/** 删除专业 */
export function deleteMajor(id: number) {
  return request.delete<unknown, void>(`/major/${id}`);
}
