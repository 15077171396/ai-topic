import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { LoginVO, LoginUserVO } from '@/types/auth';

interface UserState {
  token: string | null;
  userId: number | null;
  username: string | null;
  realName: string | null;
  roles: string[];
  permissions: string[];
  // 扩展信息
  deptId?: number;
  deptName?: string;
  majorId?: number;
  majorName?: string;
  quotaRemain?: number;
  setLoginInfo: (login: LoginVO) => void;
  setCurrentUser: (user: LoginUserVO) => void;
  setPermissions: (permissions: string[]) => void;
  clear: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      token: null,
      userId: null,
      username: null,
      realName: null,
      roles: [],
      permissions: [],
      setLoginInfo: (login: LoginVO) =>
        set({
          token: login.tokenValue,
          userId: login.userId,
          username: login.username,
          realName: login.realName,
          roles: login.roles || [],
        }),
      setCurrentUser: (user: LoginUserVO) =>
        set({
          userId: user.userId,
          username: user.username,
          realName: user.realName,
          roles: user.roles || [],
          permissions: user.permissions || [],
          deptId: user.deptId,
          deptName: user.deptName,
          majorId: user.majorId,
          majorName: user.majorName,
          quotaRemain: user.quotaRemain,
        }),
      setPermissions: (permissions: string[]) => set({ permissions }),
      clear: () =>
        set({
          token: null,
          userId: null,
          username: null,
          realName: null,
          roles: [],
          permissions: [],
          deptId: undefined,
          deptName: undefined,
          majorId: undefined,
          majorName: undefined,
          quotaRemain: undefined,
        }),
    }),
    {
      name: 'ai_topic_user',
      partialize: (state) => ({
        token: state.token,
        userId: state.userId,
        username: state.username,
        realName: state.realName,
        roles: state.roles,
        permissions: state.permissions,
        deptId: state.deptId,
        deptName: state.deptName,
        majorId: state.majorId,
        majorName: state.majorName,
        quotaRemain: state.quotaRemain,
      }),
    },
  ),
);
