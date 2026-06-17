export interface UserPageQuery {
  current?: number;
  size?: number;
  username?: string;
  realName?: string;
  deptId?: number;
  status?: number;
}

export interface UserPageVO {
  id: number;
  username: string;
  realName: string;
  gender?: number;
  email?: string;
  phone?: string;
  deptId?: number;
  deptName?: string;
  majorId?: number;
  majorName?: string;
  quotaRemain?: number;
  status: number;
  version?: number;
  lastLoginTime?: string;
  lastLoginIp?: string;
  createTime?: string;
  roleIds: number[];
  roleNames: string[];
}

export interface UserSaveRequest {
  username: string;
  password: string;
  realName: string;
  gender?: number;
  email?: string;
  phone?: string;
  deptId: number;
  majorId?: number;
  quotaRemain?: number;
  status?: number;
  roleIds?: number[];
  profiles?: Record<string, string>;
}

export interface UserUpdateRequest {
  id: number;
  realName?: string;
  gender?: number;
  email?: string;
  phone?: string;
  deptId?: number;
  majorId?: number;
  quotaRemain?: number;
  status?: number;
  version?: number;
  roleIds?: number[];
  profiles?: Record<string, string>;
}

export interface ResetPasswordRequest {
  newPassword: string;
}

export interface AssignRolesRequest {
  userId: number;
  roleIds: number[];
}
