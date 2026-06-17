export interface DepartmentSaveRequest {
  id?: number;
  code: string;
  name: string;
  parentId?: number;
  status?: number;
  sortOrder?: number;
  version?: number;
}

export interface DepartmentTreeVO {
  id: number;
  code: string;
  name: string;
  parentId?: number;
  status: number;
  sortOrder?: number;
  version?: number;
  children?: DepartmentTreeVO[];
}
