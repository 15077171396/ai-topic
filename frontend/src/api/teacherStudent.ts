import request from '@/utils/request';
import type { TeacherStudentVO } from '@/types/teacherStudent';

/** 教师查询名下学生 */
export function getMyStudents() {
  return request.get<unknown, TeacherStudentVO[]>('/teacherStudent/myStudents');
}

/** 学生查询本人导师 */
export function getMyAdvisor() {
  return request.get<unknown, TeacherStudentVO>('/teacherStudent/myAdvisor');
}
