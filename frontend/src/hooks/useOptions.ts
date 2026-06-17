import { useMemo } from 'react';
import { useDepartmentTree, useMajorList, useRoleList } from '@/hooks/useQueryHooks';
import { getMajorList } from '@/api/major';
import type { DepartmentTreeVO } from '@/types/department';

/** 通用选项类型（ProFormSelect / ProTable 搜索栏通用） */
export type SelectOption = { label: string; value: number };
/** 树形选项类型（ProFormTreeSelect 通用） */
export type TreeSelectOption = {
  title: string;
  value: number;
  children?: TreeSelectOption[];
};

/** 院系树 → TreeSelect treeData */
function deptTreeToTreeData(nodes: DepartmentTreeVO[]): TreeSelectOption[] {
  return nodes.map((n) => ({
    title: n.name,
    value: n.id,
    children: n.children ? deptTreeToTreeData(n.children) : undefined,
  }));
}

/** 院系树 → 扁平 select options（用于搜索栏） */
function deptTreeToOptions(nodes: DepartmentTreeVO[]): SelectOption[] {
  const result: SelectOption[] = [];
  const walk = (list: DepartmentTreeVO[]) => {
    for (const n of list) {
      result.push({ value: n.id, label: n.name });
      if (n.children) walk(n.children);
    }
  };
  walk(nodes);
  return result;
}

/**
 * 院系选项 Hook
 * - `treeData`：用于 ProFormTreeSelect
 * - `flatOptions`：用于 ProFormSelect / ProTable 搜索栏
 *
 * 使用 React Query 缓存数据，多个组件共享同一份缓存，避免重复请求。
 * 通过闭包返回 `request` 函数，直接传给 ProForm 组件的 `request` 属性即可。
 */
export function useDeptOptions() {
  const { data: tree } = useDepartmentTree();

  const fetchTreeData = async (): Promise<TreeSelectOption[]> => {
    return deptTreeToTreeData(tree ?? []);
  };
  const fetchFlatOptions = async (): Promise<SelectOption[]> => {
    return deptTreeToOptions(tree ?? []);
  };
  return { fetchTreeData, fetchFlatOptions };
}

/**
 * 专业选项 Hook
 * - 根据 `deptId` 联动加载专业列表
 * - `deptId` 为空时返回空数组
 */
export function useMajorOptions(deptId?: number) {
  const { data: list } = useMajorList(deptId);

  const fetchOptions = async (id?: number): Promise<SelectOption[]> => {
    if (!id) return [];
    // 如果传入的 id 与当前 hook 的 deptId 一致，直接使用缓存数据
    if (id === deptId && list) {
      return list.map((m) => ({ value: m.id, label: m.name }));
    }
    // 否则直接调用 API（fallback，实际场景中 deptId 应该动态变化）
    const freshList = await getMajorList(id);
    return freshList.map((m) => ({ value: m.id, label: m.name }));
  };
  return { fetchOptions };
}

/**
 * 角色选项 Hook
 * - 加载所有启用角色，转换为 select options
 */
export function useRoleOptions() {
  const { data: list } = useRoleList();

  const fetchOptions = async (): Promise<SelectOption[]> => {
    return (list ?? []).map((r) => ({ value: r.id, label: r.name }));
  };
  return { fetchOptions };
}

/** 同时获取院系/专业/角色三类选项（用户管理页常用组合） */
export function useUserFormOptions() {
  const dept = useDeptOptions();
  const major = useMajorOptions();
  const role = useRoleOptions();
  return useMemo(
    () => ({
      fetchDeptTreeData: dept.fetchTreeData,
      fetchDeptFlatOptions: dept.fetchFlatOptions,
      fetchMajorOptions: major.fetchOptions,
      fetchRoleOptions: role.fetchOptions,
    }),
    [dept, major, role],
  );
}
