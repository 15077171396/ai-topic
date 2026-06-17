export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginVO {
  tokenName: string;
  tokenValue: string;
  userId: number;
  username: string;
  realName: string;
  roles: string[];
}

export interface LoginUserVO {
  userId: number;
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
  roles: string[];
  permissions: string[];
}
