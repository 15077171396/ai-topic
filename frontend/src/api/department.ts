import request from '@/utils/request';
import type { DepartmentSaveRequest, DepartmentTreeVO } from '@/types/department';

/** 查询院系树 */
export function getDepartmentTree() {
  return request.get<unknown, DepartmentTreeVO[]>('/department/tree');
}

/** 新增院系 */
export function addDepartment(data: DepartmentSaveRequest) {
  return request.post<unknown, void>('/department', data);
}

/** 编辑院系 */
export function updateDepartment(data: DepartmentSaveRequest) {
  return request.put<unknown, void>('/department', data);
}

/** 删除院系 */
export function deleteDepartment(id: number) {
  return request.delete<unknown, void>(`/department/${id}`);
}
