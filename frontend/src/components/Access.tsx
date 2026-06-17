import type { ReactNode } from 'react';
import { useUserStore } from '@/stores/userStore';

interface AccessProps {
  /** 权限 code，需在用户 permissions 列表中才显示 children */
  access: string;
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * 权限包裹组件：无权限时返回 fallback（默认 null）
 * 基于 zustand userStore 中的 permissions 进行判断
 */
export default function Access({ access, children, fallback = null }: AccessProps) {
  const permissions = useUserStore((s) => s.permissions);
  if (!permissions.includes(access)) return <>{fallback}</>;
  return <>{children}</>;
}
