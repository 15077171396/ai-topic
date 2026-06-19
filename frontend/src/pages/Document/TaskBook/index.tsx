import { Empty } from 'antd';
import { useUserStore } from '@/stores/userStore';
import StudentView from './components/StudentView';
import TeacherView from './components/TeacherView';

const TaskBook: React.FC = () => {
  const roles = useUserStore((s) => s.roles);
  const isStudent = roles.includes('STUDENT');
  const isTeacher = roles.includes('ADVISOR');

  if (isStudent) {
    return <StudentView />;
  }
  if (isTeacher) {
    return <TeacherView />;
  }
  return <Empty description="暂无可用功能" />;
};

export default TaskBook;
