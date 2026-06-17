export interface MajorSaveRequest {
  id?: number;
  deptId: number;
  code: string;
  name: string;
  status?: number;
  sortOrder?: number;
  version?: number;
}

export interface MajorVO {
  id: number;
  deptId: number;
  deptName?: string;
  code: string;
  name: string;
  status: number;
  sortOrder?: number;
  version?: number;
}
