export interface RoleSaveRequest {
  id?: number;
  name: string;
  code: string;
  dataScopeType: string;
  status?: number;
  description?: string;
  sortOrder?: number;
  version?: number;
}

export interface RoleVO {
  id: number;
  name: string;
  code: string;
  dataScopeType: string;
  status: number;
  description?: string;
  sortOrder?: number;
  version?: number;
  permissionIds?: number[];
}

export interface AssignPermissionsRequest {
  roleId: number;
  permissionIds: number[];
}
