import { useRef, useState } from 'react';
import {
  ProTable,
  ModalForm,
  ProFormText,
  ProFormSelect,
  ProFormDigit,
  ProFormRadio,
  ProForm,
  type ActionType,
  type ProColumns,
} from '@ant-design/pro-components';
import { Button, Popconfirm, TreeSelect, Tag, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import Access from '@/components/Access';
import {
  usePermissionTree,
  useAddPermission,
  useUpdatePermission,
  useDeletePermission,
} from '@/hooks/useQueryHooks';
import { getPermissionTree } from '@/api/permission';
import type { PermissionSaveRequest, PermissionTreeVO } from '@/types/permission';

/** 权限树转 TreeSelect 的 treeData 格式 */
function permTreeToTreeSelectData(
  nodes: PermissionTreeVO[],
): { title: string; value: number; children?: any[] }[] {
  return nodes.map((n) => ({
    title: n.name,
    value: n.id,
    children: n.children ? permTreeToTreeSelectData(n.children) : undefined,
  }));
}

/** 类型下拉选项 */
const typeOptions = [
  { label: '菜单', value: 1 },
  { label: '按钮', value: 2 },
  { label: 'API', value: 3 },
];

const Permission: React.FC = () => {
  const actionRef = useRef<ActionType>();
  const [editOpen, setEditOpen] = useState(false);
  const [currentRecord, setCurrentRecord] = useState<PermissionTreeVO | null>(
    null,
  );

  const { data: permTreeRaw } = usePermissionTree();
  const treeSelectData = permTreeToTreeSelectData(permTreeRaw ?? []);
  const addMutation = useAddPermission();
  const updateMutation = useUpdatePermission();
  const deleteMutation = useDeletePermission();

  const columns: ProColumns<PermissionTreeVO>[] = [
    { title: '权限名称', dataIndex: 'name', width: 220 },
    { title: '权限编码', dataIndex: 'code', copyable: true, width: 220 },
    {
      title: '类型',
      dataIndex: 'type',
      valueType: 'select',
      valueEnum: {
        1: { text: '菜单' },
        2: { text: '按钮' },
        3: { text: 'API' },
      },
      width: 100,
      render: (_, record) => {
        const map: Record<number, { text: string; color: string }> = {
          1: { text: '菜单', color: 'blue' },
          2: { text: '按钮', color: 'orange' },
          3: { text: 'API', color: 'purple' },
        };
        const item = map[record.type];
        return item ? <Tag color={item.color}>{item.text}</Tag> : '-';
      },
    },
    {
      title: '路由路径',
      dataIndex: 'path',
      hideInSearch: true,
      ellipsis: true,
      width: 200,
    },
    {
      title: '组件路径',
      dataIndex: 'component',
      hideInSearch: true,
      ellipsis: true,
      width: 200,
    },
    { title: '排序', dataIndex: 'sortOrder', hideInSearch: true, width: 80 },
    {
      title: '状态',
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: {
        1: { text: '正常' },
        0: { text: '禁用' },
      },
      width: 100,
      render: (_, record) => (
        <Tag color={record.status === 1 ? 'green' : 'default'}>
          {record.status === 1 ? '正常' : '禁用'}
        </Tag>
      ),
    },
    {
      title: '操作',
      valueType: 'option',
      fixed: 'right',
      width: 140,
      render: (_, record) => [
        <Access key="edit" access="permission:edit">
          <a
            onClick={() => {
              setCurrentRecord(record as PermissionTreeVO);
              setEditOpen(true);
            }}
          >
            编辑
          </a>
        </Access>,
        <Access key="delete" access="permission:delete">
          <Popconfirm
            key="delete"
            title="确认删除该权限？"
            onConfirm={async () => {
              try {
                await deleteMutation.mutateAsync(record.id);
                message.success('删除成功');
                actionRef.current?.reload();
              } catch {
                // 拦截器已处理错误
              }
            }}
          >
            <a>删除</a>
          </Popconfirm>
        </Access>,
      ],
    },
  ];

  return (
    <>
      <ProTable<PermissionTreeVO>
        headerTitle="权限管理"
        actionRef={actionRef}
        rowKey="id"
        search={false}
        pagination={false}
        scroll={{ x: 1200 }}
        expandable={{ defaultExpandAllRows: false }}
        request={async () => {
          try {
            const res = await getPermissionTree();
            return {
              data: res,
              success: true,
              total: res.length,
            };
          } catch {
            return { data: [], success: false, total: 0 };
          }
        }}
        columns={columns}
        toolBarRender={() => [
          <Access key="add" access="permission:add">
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setCurrentRecord(null);
                setEditOpen(true);
              }}
            >
              新增
            </Button>
          </Access>,
        ]}
      />

      {/* 新增/编辑权限 */}
      <ModalForm
        title={currentRecord ? '编辑权限' : '新增权限'}
        width={640}
        open={editOpen}
        onOpenChange={(open) => {
          setEditOpen(open);
          if (!open) setCurrentRecord(null);
        }}
        modalProps={{ destroyOnClose: true }}
        initialValues={
          currentRecord
            ? {
                parentId: currentRecord.parentId ?? undefined,
                name: currentRecord.name,
                code: currentRecord.code,
                type: currentRecord.type,
                path: currentRecord.path,
                icon: currentRecord.icon,
                component: currentRecord.component,
                sortOrder: currentRecord.sortOrder ?? 0,
                status: currentRecord.status ?? 1,
                version: currentRecord.version,
              }
            : {
                parentId: undefined,
                sortOrder: 0,
                status: 1,
              }
        }
        onFinish={async (values) => {
          try {
            const payload = values as PermissionSaveRequest;
            const parentId =
              payload.parentId === 0 || payload.parentId === undefined
                ? undefined
                : payload.parentId;
            const submitData: PermissionSaveRequest = {
              ...payload,
              parentId,
            };
            if (currentRecord) {
              await updateMutation.mutateAsync({
                ...submitData,
                id: currentRecord.id,
                version: currentRecord.version,
              });
              message.success('编辑成功');
            } else {
              await addMutation.mutateAsync(submitData);
              message.success('新增成功');
            }
            actionRef.current?.reload();
            return true;
          } catch {
            return false;
          }
        }}
      >
        <ProForm.Item name="parentId" label="父级权限" tooltip="留空表示顶级权限">
          <TreeSelect
            allowClear
            treeDefaultExpandAll
            placeholder="请选择父级权限（留空为顶级权限）"
            treeData={[{ title: '顶级权限', value: 0 }, ...treeSelectData]}
          />
        </ProForm.Item>
        <ProFormText
          name="name"
          label="权限名称"
          rules={[{ required: true, message: '请输入权限名称' }]}
        />
        <ProFormText
          name="code"
          label="权限编码"
          rules={[{ required: true, message: '请输入权限编码' }]}
          disabled={!!currentRecord}
        />
        <ProFormSelect
          name="type"
          label="类型"
          options={typeOptions}
          rules={[{ required: true, message: '请选择类型' }]}
        />
        <ProFormText name="path" label="路由路径" placeholder="仅菜单类型需填写" />
        <ProFormText name="icon" label="图标" />
        <ProFormText
          name="component"
          label="组件路径"
          placeholder="仅菜单类型需填写"
        />
        <ProFormDigit name="sortOrder" label="排序" min={0} />
        <ProFormRadio.Group
          name="status"
          label="状态"
          options={[
            { label: '正常', value: 1 },
            { label: '禁用', value: 0 },
          ]}
        />
        <ProFormText name="version" hidden />
      </ModalForm>
    </>
  );
};

export default Permission;
