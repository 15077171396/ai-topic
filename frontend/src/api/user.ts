import request from '@/utils/request';
import type { IPage } from '@/types/common';
import type {
  UserPageQuery,
  UserPageVO,
  UserSaveRequest,
  UserUpdateRequest,
  ResetPasswordRequest,
  AssignRolesRequest,
} from '@/types/user';

/** 分页查询用户 */
export function getUserPage(params: UserPageQuery) {
  return request.get<unknown, IPage<UserPageVO>>('/user/page', { params });
}

/** 新增用户 */
export function addUser(data: UserSaveRequest) {
  return request.post<unknown, void>('/user', data);
}

/** 编辑用户 */
export function updateUser(data: UserUpdateRequest) {
  return request.put<unknown, void>('/user', data);
}

/** 删除用户 */
export function deleteUser(id: number) {
  return request.delete<unknown, void>(`/user/${id}`);
}

/** 重置密码 */
export function resetPassword(id: number, data: ResetPasswordRequest) {
  return request.put<unknown, void>(`/user/resetPassword/${id}`, data);
}

/** 分配角色 */
export function assignRoles(data: AssignRolesRequest) {
  return request.put<unknown, void>('/user/assignRoles', data);
}
