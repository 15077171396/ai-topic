import { useRef, useState } from 'react';
import {
  ProTable,
  ModalForm,
  ProFormText,
  ProFormSelect,
  ProFormDigit,
  ProFormRadio,
  type ActionType,
  type ProColumns,
} from '@ant-design/pro-components';
import { Button, Popconfirm, Tag, Tree, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import Access from '@/components/Access';
import {
  usePermissionTree,
  useAddRole,
  useUpdateRole,
  useDeleteRole,
  useAssignPermissions,
} from '@/hooks/useQueryHooks';
import { getRoleList } from '@/api/role';
import type { RoleSaveRequest, RoleVO } from '@/types/role';
import type { PermissionTreeVO } from '@/types/permission';

/** 数据范围枚举 */
const dataScopeValueEnum = {
  ALL: { text: '全校' },
  DEPT: { text: '本院系' },
  MAJOR: { text: '本专业' },
  SELF: { text: '仅本人' },
  ADVISOR_STUDENT: { text: '指导的学生' },
  ASSIGNED: { text: '被分配的任务' },
  CUSTOM: { text: '自定义' },
};

/** 数据范围下拉选项 */
const dataScopeOptions = [
  { label: '全校', value: 'ALL' },
  { label: '本院系', value: 'DEPT' },
  { label: '本专业', value: 'MAJOR' },
  { label: '仅本人', value: 'SELF' },
  { label: '指导的学生', value: 'ADVISOR_STUDENT' },
  { label: '被分配的任务', value: 'ASSIGNED' },
  { label: '自定义', value: 'CUSTOM' },
];

/** 权限树转 Tree 的 treeData 格式 */
function permTreeToTreeData(
  nodes: PermissionTreeVO[],
): { key: number; title: string; children?: any[] }[] {
  return nodes.map((n) => ({
    key: n.id,
    title: n.name,
    children: n.children ? permTreeToTreeData(n.children) : undefined,
  }));
}

const Role: React.FC = () => {
  const actionRef = useRef<ActionType>();
  const [editOpen, setEditOpen] = useState(false);
  const [currentRecord, setCurrentRecord] = useState<RoleVO | null>(null);
  const [permOpen, setPermOpen] = useState(false);
  const [checkedKeys, setCheckedKeys] = useState<React.Key[]>([]);

  const { data: permTree } = usePermissionTree();
  const addMutation = useAddRole();
  const updateMutation = useUpdateRole();
  const deleteMutation = useDeleteRole();
  const assignPermMutation = useAssignPermissions();

  const columns: ProColumns<RoleVO>[] = [
    { title: '角色名称', dataIndex: 'name' },
    { title: '角色编码', dataIndex: 'code', copyable: true },
    {
      title: '数据范围',
      dataIndex: 'dataScopeType',
      valueType: 'select',
      valueEnum: dataScopeValueEnum,
    },
    {
      title: '状态',
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: {
        1: { text: '正常' },
        0: { text: '禁用' },
      },
      render: (_, record) => (
        <Tag color={record.status === 1 ? 'green' : 'default'}>
          {record.status === 1 ? '正常' : '禁用'}
        </Tag>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      ellipsis: true,
      hideInSearch: true,
    },
    { title: '排序', dataIndex: 'sortOrder', hideInSearch: true },
    {
      title: '操作',
      valueType: 'option',
      fixed: 'right',
      width: 240,
      render: (_, record) => [
        <Access key="edit" access="role:edit">
          <a
            onClick={() => {
              setCurrentRecord(record);
              setEditOpen(true);
            }}
          >
            编辑
          </a>
        </Access>,
        <Access key="delete" access="role:delete">
          <Popconfirm
            key="delete"
            title="确认删除该角色？"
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
        <Access key="assignPermissions" access="role:assignPermissions">
          <a
            onClick={() => {
              setCurrentRecord(record);
              setCheckedKeys((record.permissionIds || []).map(String) as React.Key[]);
              setPermOpen(true);
            }}
          >
            分配权限
          </a>
        </Access>,
      ],
    },
  ];

  return (
    <>
      <ProTable<RoleVO>
        headerTitle="角色管理"
        actionRef={actionRef}
        rowKey="id"
        search={false}
        scroll={{ x: 1200 }}
        request={async () => {
          try {
            const res = await getRoleList();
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
          <Access key="add" access="role:add">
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

      {/* 新增/编辑角色 */}
      <ModalForm
        title={currentRecord ? '编辑角色' : '新增角色'}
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
                name: currentRecord.name,
                code: currentRecord.code,
                dataScopeType: currentRecord.dataScopeType,
                status: currentRecord.status,
                description: currentRecord.description,
                sortOrder: currentRecord.sortOrder,
                version: currentRecord.version,
              }
            : {
                status: 1,
                sortOrder: 0,
              }
        }
        onFinish={async (values) => {
          try {
            if (currentRecord) {
              await updateMutation.mutateAsync({
                ...(values as RoleSaveRequest),
                id: currentRecord.id,
                version: currentRecord.version,
              });
              message.success('编辑成功');
            } else {
              await addMutation.mutateAsync(values as RoleSaveRequest);
              message.success('新增成功');
            }
            actionRef.current?.reload();
            return true;
          } catch {
            return false;
          }
        }}
      >
        <ProFormText
          name="name"
          label="角色名称"
          rules={[{ required: true, message: '请输入角色名称' }]}
        />
        <ProFormText
          name="code"
          label="角色编码"
          rules={[{ required: true, message: '请输入角色编码' }]}
          disabled={!!currentRecord}
        />
        <ProFormSelect
          name="dataScopeType"
          label="数据范围"
          options={dataScopeOptions}
          rules={[{ required: true, message: '请选择数据范围' }]}
        />
        <ProFormRadio.Group
          name="status"
          label="状态"
          options={[
            { label: '正常', value: 1 },
            { label: '禁用', value: 0 },
          ]}
        />
        <ProFormText name="description" label="描述" />
        <ProFormDigit name="sortOrder" label="排序" min={0} />
        <ProFormText name="version" hidden />
      </ModalForm>

      {/* 分配权限 */}
      <ModalForm
        title="分配权限"
        width={640}
        open={permOpen}
        onOpenChange={(open) => {
          setPermOpen(open);
          if (!open) {
            setCurrentRecord(null);
            setCheckedKeys([]);
          }
        }}
        modalProps={{ destroyOnClose: true }}
        submitter={{ searchConfig: { submitText: '提交' } }}
        onFinish={async () => {
          if (!currentRecord) return false;
          try {
            await assignPermMutation.mutateAsync({
              roleId: currentRecord.id,
              permissionIds: checkedKeys.map((k) => Number(k)),
            });
            message.success('分配权限成功');
            actionRef.current?.reload();
            return true;
          } catch {
            return false;
          }
        }}
      >
        <div style={{ marginBottom: 12, color: 'rgba(0,0,0,0.65)' }}>
          请勾选该角色的全部权限
        </div>
        <Tree
          checkable
          defaultExpandAll
          treeData={permTreeToTreeData(permTree ?? [])}
          checkedKeys={checkedKeys}
          onCheck={(keys) => {
            setCheckedKeys(keys as React.Key[]);
          }}
        />
      </ModalForm>
    </>
  );
};

export default Role;
