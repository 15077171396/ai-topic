import request from '@/utils/request';
import type { RoleSaveRequest, RoleVO, AssignPermissionsRequest } from '@/types/role';

/** 查询所有启用角色 */
export function getRoleList() {
  return request.get<unknown, RoleVO[]>('/role/list');
}

/** 新增角色 */
export function addRole(data: RoleSaveRequest) {
  return request.post<unknown, void>('/role', data);
}

/** 编辑角色 */
export function updateRole(data: RoleSaveRequest) {
  return request.put<unknown, void>('/role', data);
}

/** 删除角色 */
export function deleteRole(id: number) {
  return request.delete<unknown, void>(`/role/${id}`);
}

/** 分配权限 */
export function assignPermissions(data: AssignPermissionsRequest) {
  return request.put<unknown, void>('/role/assignPermissions', data);
}
