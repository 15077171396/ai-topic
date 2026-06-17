export interface PermissionSaveRequest {
  id?: number;
  parentId?: number;
  name: string;
  code: string;
  type: number;
  path?: string;
  icon?: string;
  component?: string;
  sortOrder?: number;
  status?: number;
  version?: number;
}

export interface PermissionTreeVO {
  id: number;
  parentId?: number;
  name: string;
  code: string;
  type: number;
  path?: string;
  icon?: string;
  component?: string;
  sortOrder?: number;
  status?: number;
  version?: number;
  children?: PermissionTreeVO[];
}
