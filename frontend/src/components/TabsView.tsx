import { useMemo } from 'react';
import { Tabs, Dropdown, Button } from 'antd';
import type { MenuProps } from 'antd';
import { ReloadOutlined, CloseOutlined, ColumnWidthOutlined, DownOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useTabsStore } from '@/stores/tabsStore';

interface TabsViewProps {
  /** 刷新当前页：由父组件通过改变 key 重新挂载 Outlet 实现 */
  onRefresh: () => void;
}

export default function TabsView({ onRefresh }: TabsViewProps) {
  const navigate = useNavigate();
  const tabs = useTabsStore((s) => s.tabs);
  const activePath = useTabsStore((s) => s.activePath);
  const removeTab = useTabsStore((s) => s.removeTab);
  const removeOtherTabs = useTabsStore((s) => s.removeOtherTabs);
  const removeAllTabs = useTabsStore((s) => s.removeAllTabs);
  const setActive = useTabsStore((s) => s.setActive);

  const items = useMemo(
    () =>
      tabs.map((tab) => ({
        key: tab.path,
        label: <span>{tab.title}</span>,
        closable: tab.closable,
      })),
    [tabs],
  );

  const handleClose = (path: string) => {
    const next = removeTab(path);
    if (next) navigate(next);
  };

  const handleRefresh = () => {
    onRefresh();
  };

  const handleCloseOthers = () => {
    removeOtherTabs(activePath);
  };

  const handleCloseAll = () => {
    const next = removeAllTabs();
    navigate(next);
  };

  // 右侧操作下拉菜单
  const actionMenuItems: MenuProps['items'] = [
    { key: 'refresh', icon: <ReloadOutlined />, label: '刷新当前', onClick: handleRefresh },
    { key: 'closeOthers', icon: <ColumnWidthOutlined />, label: '关闭其他', onClick: handleCloseOthers },
    { key: 'closeAll', icon: <CloseOutlined />, label: '关闭全部', onClick: handleCloseAll },
  ];

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        paddingInline: 16,
        paddingTop: 6,
        paddingBottom: 0,
        background: '#fff',
        borderBottom: '1px solid #f0f0f0',
        position: 'sticky',
        top: 56,
        zIndex: 21,
      }}
    >
      <div style={{ flex: 1, overflow: 'hidden' }}>
        <Tabs
          type="editable-card"
          hideAdd
          size="small"
          activeKey={activePath}
          onChange={(key) => {
            setActive(key);
            navigate(key);
          }}
          onEdit={(targetKey, action) => {
            if (action === 'remove') handleClose(targetKey as string);
          }}
          items={items}
          style={{ marginBottom: 0 }}
          tabBarStyle={{ marginBottom: 0, border: 'none' }}
        />
      </div>
      <Dropdown menu={{ items: actionMenuItems }} placement="bottomRight">
        <Button type="text" size="small" icon={<DownOutlined style={{ fontSize: 12 }} />} />
      </Dropdown>
    </div>
  );
}
