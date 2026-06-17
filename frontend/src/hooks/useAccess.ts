import { useUserStore } from '@/stores/userStore';

/** 判断当前用户是否拥有指定权限 code */
export function useAccess(code: string): boolean {
  const permissions = useUserStore((s) => s.permissions);
  return permissions.includes(code);
}

/** 判断当前用户是否拥有任意一个权限 */
export function useAnyAccess(codes: string[]): boolean {
  const permissions = useUserStore((s) => s.permissions);
  return codes.some((c) => permissions.includes(c));
}
