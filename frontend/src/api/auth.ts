import request from '@/utils/request';
import type { LoginRequest, LoginVO, LoginUserVO } from '@/types/auth';

/** 账号密码登录 */
export function login(data: LoginRequest) {
  return request.post<unknown, LoginVO>('/user/login', data);
}

/** 获取当前登录用户信息 */
export function getCurrentUser() {
  return request.get<unknown, LoginUserVO>('/user/current');
}

/** 退出登录 */
export function logout() {
  return request.post<unknown, void>('/user/logout');
}
