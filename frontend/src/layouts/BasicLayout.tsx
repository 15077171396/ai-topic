import { useEffect, useMemo, useState } from 'react';
import { ProLayout, PageContainer, type MenuDataItem } from '@ant-design/pro-components';
import { Avatar, Dropdown, Spin, message } from 'antd';
import {
  LogoutOutlined,
  UserOutlined,
  SettingOutlined,
  TeamOutlined,
  SafetyOutlined,
  KeyOutlined,
  BankOutlined,
  AppstoreOutlined,
  BookOutlined,
  FormOutlined,
  AuditOutlined,
  DatabaseOutlined,
  CheckSquareOutlined,
  FolderOutlined,
  ProfileOutlined,
  FileTextOutlined,
  FieldTimeOutlined,
  ReadOutlined,
  SearchOutlined,
  SolutionOutlined,
  EyeOutlined,
  TrophyOutlined,
  BarChartOutlined,
  SwapOutlined,
  UserSwitchOutlined,
  ToolOutlined,
  ClockCircleOutlined,
  TableOutlined,
  ApiOutlined,
  FileSearchOutlined,
  PieChartOutlined,
} from '@ant-design/icons';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { usePermissionTree, useCurrentUser } from '@/hooks/useQueryHooks';
import { logout } from '@/api/auth';
import { useUserStore } from '@/stores/userStore';
import { useTabsStore } from '@/stores/tabsStore';
import TabsView from '@/components/TabsView';
import type { PermissionTreeVO } from '@/types/permission';

/** 菜单 path → 图标映射 */
const MENU_ICON_MAP: Record<string, React.ReactNode> = {
  '/system': <SettingOutlined />,
  '/system/user': <TeamOutlined />,
  '/system/role': <SafetyOutlined />,
  '/system/permission': <KeyOutlined />,
  '/system/department': <BankOutlined />,
  '/system/major': <AppstoreOutlined />,
  '/topic': <BookOutlined />,
  '/topic/declare': <FormOutlined />,
  '/topic/review': <AuditOutlined />,
  '/topic/library': <DatabaseOutlined />,
  '/topicApply': <CheckSquareOutlined />,
  '/document': <FolderOutlined />,
  '/document/taskbook': <ProfileOutlined />,
  '/document/proposal': <FileTextOutlined />,
  '/document/midterm': <FieldTimeOutlined />,
  '/document/final': <ReadOutlined />,
  '/plagiarism': <SearchOutlined />,
  '/defense': <SolutionOutlined />,
  '/defense/group': <TeamOutlined />,
  '/defense/review': <EyeOutlined />,
  '/defense/score': <TrophyOutlined />,
  '/score': <BarChartOutlined />,
  '/process': <SwapOutlined />,
  '/process/changeAdvisor': <UserSwitchOutlined />,
  '/config': <ToolOutlined />,
  '/config/timeline': <ClockCircleOutlined />,
  '/config/scoreTemplate': <TableOutlined />,
  '/config/integration': <ApiOutlined />,
  '/audit': <FileSearchOutlined />,
  '/report': <PieChartOutlined />,
};

/** 从权限树递归过滤出当前用户有权限的菜单（type=1 且有 path） */
function filterMenus(nodes: PermissionTreeVO[], permissions: string[]): MenuDataItem[] {
  const result: MenuDataItem[] = [];
  for (const node of nodes) {
    // 仅处理 type=1（菜单）且有 path 的节点
    if (node.type !== 1 || !node.path) continue;
    // 当前用户需拥有该菜单 code
    if (!permissions.includes(node.code)) continue;
    const children = node.children ? filterMenus(node.children, permissions) : [];
    const item: MenuDataItem = {
      path: node.path,
      name: node.name,
      icon: MENU_ICON_MAP[node.path],
    };
    if (children.length > 0) {
      item.children = children;
    }
    result.push(item);
  }
  // 按 sortOrder 升序（若存在）
  result.sort((a, b) => {
    const sa = nodes.find((n) => n.path === a.path)?.sortOrder ?? 0;
    const sb = nodes.find((n) => n.path === b.path)?.sortOrder ?? 0;
    return (sa ?? 0) - (sb ?? 0);
  });
  return result;
}

/** 根据当前 pathname 在菜单树中查找路径，用于生成 Tag 标签 */
function findMenuPath(menus: MenuDataItem[], pathname: string): MenuDataItem[] {
  for (const item of menus) {
    if (item.path === pathname) {
      return [item];
    }
    if (item.children && item.children.length > 0) {
      const sub = findMenuPath(item.children, pathname);
      if (sub.length > 0) {
        return [item, ...sub];
      }
    }
  }
  return [];
}

export default function BasicLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const realName = useUserStore((s) => s.realName);
  const permissions = useUserStore((s) => s.permissions);

  const { data: menuTree, isLoading: permLoading } = usePermissionTree();
  const { data: currentUser, isLoading: userLoading } = useCurrentUser();

  // 首次加载时同步用户信息到 store
  const loading = permLoading || userLoading;

  // 同步 currentUser 到 store
  useEffect(() => {
    if (currentUser && permissions.length === 0) {
      useUserStore.getState().setCurrentUser(currentUser);
    }
  }, [currentUser, permissions.length]);

  const route = useMemo(() => {
    const menus = filterMenus(menuTree ?? [], permissions);
    return { path: '/', routes: menus };
  }, [menuTree, permissions]);

  const addTab = useTabsStore((s) => s.addTab);
  const resetTabs = useTabsStore((s) => s.reset);

  // 刷新当前页：通过改变 key 强制重新挂载 Outlet
  const [outletKey, setOutletKey] = useState(0);
  const handleRefresh = () => setOutletKey((k) => k + 1);

  // 监听路由变化，自动添加标签页
  useEffect(() => {
    const pathname = location.pathname;
    if (pathname === '/') {
      addTab({ path: '/', title: '首页', closable: false });
      return;
    }
    const menus = filterMenus(menuTree ?? [], permissions);
    const path = findMenuPath(menus, pathname);
    const title = path.length > 0 ? (path[path.length - 1].name as string) : pathname;
    addTab({ path: pathname, title, closable: true });
  }, [location.pathname, menuTree, permissions, addTab]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // 忽略退出登录接口错误
    } finally {
      useUserStore.getState().clear();
      resetTabs();
      message.success('已退出登录');
      navigate('/login', { replace: true });
    }
  };

  if (loading && !menuTree) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center' }}>
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  return (
    <ProLayout
      title="高校AI智能毕设管理系统"
      // mix 布局：顶部 header + 侧边栏，对齐 Ant Design Pro workplace 风格
      // 顶部 header 承载 logo/标题与右侧头像，侧边栏承载二级菜单
      layout="mix"
      splitMenus={false}
      logo={false}
      route={route}
      location={{ pathname: location.pathname }}
      // 侧边栏使用浅色主题（白底黑字）
      navTheme="light"
      // 通过 token 强制 header 与 sider 背景为白色、文字为黑色
      token={{
        header: {
          colorBgHeader: '#ffffff',
          colorHeaderTitle: '#000000',
          colorTextMenu: '#000000',
          colorTextMenuSecondary: '#000000',
        },
        sider: {
          colorMenuBackground: '#ffffff',
          colorTextMenu: '#000000',
          colorTextMenuSecondary: '#000000',
        },
      }}
      // 对齐 Ant Design Pro 默认布局：固定头部 + 固定侧边栏 + 流式内容宽度
      fixedHeader
      fixSiderbar
      contentWidth="Fluid"
      // 内容区贴合 Pro 默认间距
      contentStyle={{ padding: 0 }}
      menuItemRender={(item, dom) => (
        <a
          onClick={() => {
            if (item.path) navigate(item.path);
          }}
        >
          {dom}
        </a>
      )}
      // mix 布局下 avatarProps 渲染到顶部 header 右侧
      avatarProps={{
        render: () => (
          <Dropdown
            menu={{
              items: [
                {
                  key: 'logout',
                  icon: <LogoutOutlined />,
                  label: '退出登录',
                  onClick: handleLogout,
                },
              ],
            }}
          >
            <span style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Avatar size="small" icon={<UserOutlined />} />
              <span>{realName || '用户'}</span>
            </span>
          </Dropdown>
        ),
      }}
      footerRender={() => (
        <div style={{ textAlign: 'center', color: 'rgba(0,0,0,0.45)', fontSize: 14, padding: '16px 0' }}>
          高校AI智能毕设管理系统 ©{new Date().getFullYear()}
        </div>
      )}
    >
      <TabsView onRefresh={handleRefresh} />
      <PageContainer
        // 各业务页面已自带标题区，此处隐藏 PageContainer 标题与面包屑，标签导航由 TabsView 承载
        title={false}
        breadcrumbRender={false}
        header={{ style: { display: 'none' } }}
        childrenContentStyle={{ paddingInline: 24, paddingBlock: 24 }}
      >
        <Outlet key={outletKey} />
      </PageContainer>
    </ProLayout>
  );
}
