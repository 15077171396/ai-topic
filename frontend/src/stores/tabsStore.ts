import { create } from 'zustand';

export interface TabItem {
  /** 路由路径，作为唯一标识 */
  path: string;
  /** 标签标题 */
  title: string;
  /** 是否可关闭，首页等固定标签为 false */
  closable: boolean;
}

interface TabsState {
  tabs: TabItem[];
  activePath: string;
  /** 添加标签（已存在则仅激活，不重复添加） */
  addTab: (tab: TabItem) => void;
  /** 关闭指定标签，返回需要跳转的目标路径（无跳转返回 undefined） */
  removeTab: (path: string) => string | undefined;
  /** 关闭除指定标签与固定标签外的其他标签 */
  removeOtherTabs: (path: string) => void;
  /** 关闭所有可关闭标签，返回需要跳转的目标路径 */
  removeAllTabs: () => string;
  /** 设置当前激活标签 */
  setActive: (path: string) => void;
  /** 重置（退出登录时调用） */
  reset: () => void;
}

/** 首页固定标签 */
const HOME_TAB: TabItem = { path: '/', title: '首页', closable: false };

export const useTabsStore = create<TabsState>((set, get) => ({
  tabs: [HOME_TAB],
  activePath: '/',
  addTab: (tab) =>
    set((state) => {
      const exists = state.tabs.some((t) => t.path === tab.path);
      return {
        // 已存在则更新标题（菜单数据异步加载后标题可能变化），否则新增
        tabs: exists
          ? state.tabs.map((t) => (t.path === tab.path ? { ...t, title: tab.title } : t))
          : [...state.tabs, tab],
        activePath: tab.path,
      };
    }),
  removeTab: (path) => {
    const { tabs, activePath } = get();
    const target = tabs.find((t) => t.path === path);
    // 固定标签不可关闭
    if (!target || !target.closable) return undefined;
    const idx = tabs.findIndex((t) => t.path === path);
    const nextTabs = tabs.filter((t) => t.path !== path);
    // 关闭的是当前激活标签，需要跳转到相邻标签并同步激活状态
    if (activePath === path) {
      const next = nextTabs[idx] ?? nextTabs[idx - 1] ?? nextTabs[0];
      set({ tabs: nextTabs, activePath: next?.path ?? '/' });
      return next?.path;
    }
    set({ tabs: nextTabs });
    return undefined;
  },
  removeOtherTabs: (path) =>
    set((state) => ({
      tabs: state.tabs.filter((t) => !t.closable || t.path === path),
      activePath: path,
    })),
  removeAllTabs: () => {
    set({ tabs: [HOME_TAB], activePath: HOME_TAB.path });
    return HOME_TAB.path;
  },
  setActive: (path) => set({ activePath: path }),
  reset: () => set({ tabs: [HOME_TAB], activePath: '/' }),
}));
