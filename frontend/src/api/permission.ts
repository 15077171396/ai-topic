import request from '@/utils/request';
import type { PermissionSaveRequest, PermissionTreeVO } from '@/types/permission';

/** 查询权限树 */
export function getPermissionTree() {
  return request.get<unknown, PermissionTreeVO[]>('/permission/tree');
}

/** 新增权限 */
export function addPermission(data: PermissionSaveRequest) {
  return request.post<unknown, void>('/permission', data);
}

/** 编辑权限 */
export function updatePermission(data: PermissionSaveRequest) {
  return request.put<unknown, void>('/permission', data);
}

/** 删除权限 */
export function deletePermission(id: number) {
  return request.delete<unknown, void>(`/permission/${id}`);
}
