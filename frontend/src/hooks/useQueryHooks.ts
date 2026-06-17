import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as authApi from '@/api/auth';
import * as deptApi from '@/api/department';
import * as majorApi from '@/api/major';
import * as permApi from '@/api/permission';
import * as roleApi from '@/api/role';
import * as userApi from '@/api/user';
import type { LoginRequest } from '@/types/auth';
import type { DepartmentSaveRequest } from '@/types/department';
import type { MajorSaveRequest } from '@/types/major';
import type { PermissionSaveRequest } from '@/types/permission';
import type { RoleSaveRequest, AssignPermissionsRequest } from '@/types/role';
import type {
  UserPageQuery,
  UserSaveRequest,
  UserUpdateRequest,
  ResetPasswordRequest,
  AssignRolesRequest,
} from '@/types/user';

// ==================== Query Key Factory ====================

export const queryKeys = {
  auth: {
    currentUser: ['auth', 'currentUser'] as const,
  },
  department: {
    tree: ['department', 'tree'] as const,
  },
  major: {
    list: (deptId?: number) => ['major', 'list', deptId] as const,
  },
  permission: {
    tree: ['permission', 'tree'] as const,
  },
  role: {
    list: ['role', 'list'] as const,
  },
  user: {
    page: (params: UserPageQuery) => ['user', 'page', params] as const,
  },
};

// ==================== Auth Hooks ====================

export function useCurrentUser() {
  return useQuery({
    queryKey: queryKeys.auth.currentUser,
    queryFn: authApi.getCurrentUser,
  });
}

export function useLogin() {
  return useMutation({
    mutationFn: (data: LoginRequest) => authApi.login(data),
  });
}

export function useLogout() {
  return useMutation({
    mutationFn: authApi.logout,
  });
}

// ==================== Department Hooks ====================

export function useDepartmentTree() {
  return useQuery({
    queryKey: queryKeys.department.tree,
    queryFn: deptApi.getDepartmentTree,
    staleTime: 5 * 60 * 1000,
  });
}

export function useAddDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: DepartmentSaveRequest) => deptApi.addDepartment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.department.tree });
    },
  });
}

export function useUpdateDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: DepartmentSaveRequest) => deptApi.updateDepartment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.department.tree });
    },
  });
}

export function useDeleteDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deptApi.deleteDepartment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.department.tree });
    },
  });
}

// ==================== Major Hooks ====================

export function useMajorList(deptId?: number) {
  return useQuery({
    queryKey: queryKeys.major.list(deptId),
    queryFn: () => majorApi.getMajorList(deptId),
  });
}

export function useAddMajor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: MajorSaveRequest) => majorApi.addMajor(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['major', 'list'] });
    },
  });
}

export function useUpdateMajor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: MajorSaveRequest) => majorApi.updateMajor(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['major', 'list'] });
    },
  });
}

export function useDeleteMajor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => majorApi.deleteMajor(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['major', 'list'] });
    },
  });
}

// ==================== Permission Hooks ====================

export function usePermissionTree() {
  return useQuery({
    queryKey: queryKeys.permission.tree,
    queryFn: permApi.getPermissionTree,
    staleTime: 5 * 60 * 1000,
  });
}

export function useAddPermission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: PermissionSaveRequest) => permApi.addPermission(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.permission.tree });
    },
  });
}

export function useUpdatePermission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: PermissionSaveRequest) => permApi.updatePermission(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.permission.tree });
    },
  });
}

export function useDeletePermission() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => permApi.deletePermission(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.permission.tree });
    },
  });
}

// ==================== Role Hooks ====================

export function useRoleList() {
  return useQuery({
    queryKey: queryKeys.role.list,
    queryFn: roleApi.getRoleList,
    staleTime: 5 * 60 * 1000,
  });
}

export function useAddRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: RoleSaveRequest) => roleApi.addRole(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.role.list });
    },
  });
}

export function useUpdateRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: RoleSaveRequest) => roleApi.updateRole(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.role.list });
    },
  });
}

export function useDeleteRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => roleApi.deleteRole(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.role.list });
    },
  });
}

export function useAssignPermissions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: AssignPermissionsRequest) => roleApi.assignPermissions(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.role.list });
    },
  });
}

// ==================== User Hooks ====================

export function useUserPage(params: UserPageQuery) {
  return useQuery({
    queryKey: queryKeys.user.page(params),
    queryFn: () => userApi.getUserPage(params),
  });
}

export function useAddUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UserSaveRequest) => userApi.addUser(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'page'] });
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UserUpdateRequest) => userApi.updateUser(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'page'] });
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => userApi.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'page'] });
    },
  });
}

export function useResetPassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ResetPasswordRequest }) =>
      userApi.resetPassword(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'page'] });
    },
  });
}

export function useAssignRoles() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: AssignRolesRequest) => userApi.assignRoles(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'page'] });
    },
  });
}
