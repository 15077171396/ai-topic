import { useEffect, useMemo } from 'react';
import { ProLayout, PageContainer, type MenuDataItem } from '@ant-design/pro-components';
import { Avatar, Dropdown, Spin, message } from 'antd';
import { LogoutOutlined, UserOutlined } from '@ant-design/icons';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { usePermissionTree, useCurrentUser } from '@/hooks/useQueryHooks';
import { logout } from '@/api/auth';
import { useUserStore } from '@/stores/userStore';
import type { PermissionTreeVO } from '@/types/permission';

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
      // icon 可选，ProLayout 支持字符串 icon 名（需配合 icon 图标库，这里暂用 name 首字符）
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

/** 根据当前 pathname 在菜单树中查找路径，用于生成面包屑与标题 */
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

  // 当前页对应的菜单路径，用于生成面包屑与标题
  const breadcrumbItems = useMemo(() => {
    const menus = filterMenus(menuTree ?? [], permissions);
    const path = findMenuPath(menus, location.pathname);
    return path.map((item) => ({ title: item.name as string }));
  }, [menuTree, permissions, location.pathname]);

  const currentTitle = useMemo(() => {
    if (breadcrumbItems.length === 0) return undefined;
    return breadcrumbItems[breadcrumbItems.length - 1].title;
  }, [breadcrumbItems]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // 忽略退出登录接口错误
    } finally {
      useUserStore.getState().clear();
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
      <PageContainer
        // 标题取自当前菜单项；首页不显示标题，更贴近 workplace 风格
        title={currentTitle}
        breadcrumb={breadcrumbItems.length > 0 ? { items: breadcrumbItems } : undefined}
        header={{ style: { paddingInline: 24 } }}
        childrenContentStyle={{ paddingInline: 24, paddingBlock: 24 }}
      >
        <Outlet />
      </PageContainer>
    </ProLayout>
  );
}
