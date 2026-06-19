// 师生绑定 VO（对应后端 TeacherStudentVO）
export interface TeacherStudentVO {
  id: number;
  teacherId: number;
  teacherName: string;
  studentId: number;
  studentName: string;
  topicId: number;
  topicTitle: string;
  bindTime?: string;
  status: string;  // ACTIVE/CHANGED/GRADUATED
  createTime?: string;
}
