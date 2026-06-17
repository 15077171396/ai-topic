import { Button, Card, Form, Input, Typography } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams, Navigate } from 'react-router-dom';
import { useLogin } from '@/hooks/useQueryHooks';
import { getCurrentUser } from '@/api/auth';
import { useUserStore } from '@/stores/userStore';
import type { LoginRequest } from '@/types/auth';

const { Title, Text } = Typography;

export default function Login() {
  const [form] = Form.useForm<LoginRequest>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = useUserStore((s) => s.token);

  const loginMutation = useLogin();

  // 已登录则跳转首页
  if (token) {
    return <Navigate to="/" replace />;
  }

  const onFinish = async (values: LoginRequest) => {
    try {
      const result = await loginMutation.mutateAsync(values);
      useUserStore.getState().setLoginInfo(result);
      // 拉取完整用户信息（含 permissions）
      const user = await getCurrentUser();
      useUserStore.getState().setCurrentUser(user);
      const redirect = searchParams.get('redirect');
      navigate(redirect || '/', { replace: true });
    } catch {
      // 拦截器已处理错误提示
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', background: '#f0f2f5' }}>
      <Card style={{ width: 400, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <Title level={3} style={{ marginBottom: 4 }}>高校AI智能毕设管理系统</Title>
          <Text type="secondary">账号登录</Text>
        </div>
        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          autoComplete="off"
          initialValues={{ username: '', password: '' }}
        >
          <Form.Item
            name="username"
            label="用户名"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input prefix={<UserOutlined />} placeholder="请输入用户名" />
          </Form.Item>
          <Form.Item
            name="password"
            label="密码"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="请输入密码" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" block loading={loginMutation.isPending}>
              登录
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
