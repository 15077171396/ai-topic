import { Navigate, useLocation } from 'react-router-dom';
import { useUserStore } from '@/stores/userStore';
import type { ReactNode } from 'react';

interface RequireAuthProps {
  children: ReactNode;
}

/** 路由守卫：未登录跳转登录页（带 redirect 参数） */
export default function RequireAuth({ children }: RequireAuthProps) {
  const token = useUserStore((s) => s.token);
  const location = useLocation();
  if (!token) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  return <>{children}</>;
}
