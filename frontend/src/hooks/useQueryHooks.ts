import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as authApi from '@/api/auth';
import * as deptApi from '@/api/department';
import * as majorApi from '@/api/major';
import * as permApi from '@/api/permission';
import * as roleApi from '@/api/role';
import * as userApi from '@/api/user';
import * as topicApi from '@/api/topic';
import * as topicApplyApi from '@/api/topicApply';
import * as teacherStudentApi from '@/api/teacherStudent';
import * as documentApi from '@/api/document';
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
import type { TopicPageQuery, TopicDeclareRequest, TopicUpdateRequest, TopicReviewRequest } from '@/types/topic';
import type { TopicApplyPageQuery, TopicApplyRequest, TopicApplyReviewRequest, TopicApplyBatchReviewRequest, TopicCancelApplyRequest } from '@/types/topicApply';
import type {
  DocumentPageQuery,
  DocumentIssueRequest,
  DocumentUploadRequest,
  DocumentCancelRequest,
  DocumentReviewRequest,
  TaskBookConfirmRequest,
  UnlockApplyRequest,
  UnlockApproveRequest,
  ForceUnlockRequest,
  UrgeRequest,
} from '@/types/document';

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
  topic: {
    page: (params: TopicPageQuery) => ['topic', 'page', params] as const,
    library: (params: TopicPageQuery) => ['topic', 'library', params] as const,
    detail: (id: number) => ['topic', 'detail', id] as const,
  },
  topicApply: {
    page: (params: TopicApplyPageQuery) => ['topicApply', 'page', params] as const,
    myApplies: ['topicApply', 'myApplies'] as const,
  },
  teacherStudent: {
    myStudents: ['teacherStudent', 'myStudents'] as const,
    myAdvisor: ['teacherStudent', 'myAdvisor'] as const,
  },
  document: {
    page: (params: DocumentPageQuery) => ['document', 'page', params] as const,
    detail: (id: number) => ['document', 'detail', id] as const,
    history: (id: number) => ['document', 'history', id] as const,
    my: (type: string) => ['document', 'my', type] as const,
    guidanceLog: (id: number) => ['document', 'guidanceLog', id] as const,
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

// ==================== Topic Hooks ====================

export function useTopicPage(params: TopicPageQuery) {
  return useQuery({
    queryKey: queryKeys.topic.page(params),
    queryFn: () => topicApi.getTopicPage(params),
  });
}

export function useTopicLibrary(params: TopicPageQuery) {
  return useQuery({
    queryKey: queryKeys.topic.library(params),
    queryFn: () => topicApi.getTopicLibrary(params),
  });
}

export function useTopicDetail(id: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.topic.detail(id),
    queryFn: () => topicApi.getTopicDetail(id),
    enabled,
  });
}

export function useDeclareTopic() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: TopicDeclareRequest) => topicApi.declareTopic(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topic', 'page'] });
    },
  });
}

export function useUpdateTopic() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: TopicUpdateRequest) => topicApi.updateTopic(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topic', 'page'] });
      queryClient.invalidateQueries({ queryKey: ['topic', 'detail'] });
    },
  });
}

export function useDeleteTopic() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => topicApi.deleteTopic(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topic', 'page'] });
    },
  });
}

export function useSubmitTopic() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, version }: { id: number; version: number }) =>
      topicApi.submitTopicForReview(id, version),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topic', 'page'] });
    },
  });
}

export function useReviewTopic() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: TopicReviewRequest) => topicApi.reviewTopic(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topic', 'page'] });
    },
  });
}

// ==================== TopicApply Hooks ====================

export function useTopicApplyPage(params: TopicApplyPageQuery) {
  return useQuery({
    queryKey: queryKeys.topicApply.page(params),
    queryFn: () => topicApplyApi.getApplyPage(params),
  });
}

export function useMyTopicApplies() {
  return useQuery({
    queryKey: queryKeys.topicApply.myApplies,
    queryFn: () => topicApplyApi.getMyApplies(),
  });
}

export function useApplyTopic() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: TopicApplyRequest) => topicApplyApi.applyTopic(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topicApply'] });
      queryClient.invalidateQueries({ queryKey: ['topic', 'library'] });
    },
  });
}

export function useCancelApply() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: TopicCancelApplyRequest) => topicApplyApi.cancelApply(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topicApply'] });
    },
  });
}

export function useReviewApply() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: TopicApplyReviewRequest) => topicApplyApi.reviewApply(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topicApply'] });
    },
  });
}

export function useBatchReviewApply() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: TopicApplyBatchReviewRequest) => topicApplyApi.batchReviewApply(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topicApply'] });
    },
  });
}

// ==================== TeacherStudent Hooks ====================

export function useMyStudents() {
  return useQuery({
    queryKey: queryKeys.teacherStudent.myStudents,
    queryFn: () => teacherStudentApi.getMyStudents(),
  });
}

export function useMyAdvisor() {
  return useQuery({
    queryKey: queryKeys.teacherStudent.myAdvisor,
    queryFn: () => teacherStudentApi.getMyAdvisor(),
  });
}

// ==================== Document Hooks ====================

export function useDocumentPage(params: DocumentPageQuery) {
  return useQuery({
    queryKey: queryKeys.document.page(params),
    queryFn: () => documentApi.getDocumentPage(params),
  });
}

export function useDocumentDetail(id: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.document.detail(id),
    queryFn: () => documentApi.getDocumentDetail(id),
    enabled,
  });
}

export function useDocumentHistory(id: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.document.history(id),
    queryFn: () => documentApi.getDocumentHistory(id),
    enabled,
  });
}

export function useGuidanceLog(id: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.document.guidanceLog(id),
    queryFn: () => documentApi.getGuidanceLog(id),
    enabled,
  });
}

export function useMyDocument(type: string) {
  return useQuery({
    queryKey: queryKeys.document.my(type),
    queryFn: () => documentApi.getMyDocument(type),
  });
}

export function useIssueDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ data, file }: { data: DocumentIssueRequest; file?: File }) =>
      documentApi.issueDocument(data, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document'] });
    },
  });
}

export function useWithdrawDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (documentId: number) => documentApi.withdrawDocument(documentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document'] });
    },
  });
}

export function useStudentUploadDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ data, file }: { data: DocumentUploadRequest; file: File }) =>
      documentApi.studentUploadDocument(data, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document'] });
    },
  });
}

export function useCancelUpload() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: DocumentCancelRequest) => documentApi.cancelUpload(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document'] });
    },
  });
}

export function useReviewDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: DocumentReviewRequest) => documentApi.reviewDocument(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document'] });
    },
  });
}

export function useConfirmTaskBook() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: TaskBookConfirmRequest) => documentApi.confirmTaskBook(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document'] });
    },
  });
}

export function useFinalizeDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (documentId: number) => documentApi.finalizeDocument(documentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document'] });
    },
  });
}

export function useApplyUnlock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UnlockApplyRequest) => documentApi.applyUnlock(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document'] });
    },
  });
}

export function useApproveUnlock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UnlockApproveRequest) => documentApi.approveUnlock(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document'] });
    },
  });
}

export function useForceUnlock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ data, attachment }: { data: ForceUnlockRequest; attachment?: File }) =>
      documentApi.forceUnlock(data, attachment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document'] });
    },
  });
}

export function useUrgeSubmit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UrgeRequest) => documentApi.urgeSubmit(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['document'] });
    },
  });
}
