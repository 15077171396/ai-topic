import { useRef, useState } from 'react';
import {
  ProTable,
  ModalForm,
  ProFormText,
  ProFormSelect,
  ProFormTreeSelect,
  ProFormDigit,
  ProFormRadio,
  type ActionType,
  type ProColumns,
} from '@ant-design/pro-components';
import { Button, Popconfirm, Tag, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import Access from '@/components/Access';
import {
  useAddUser,
  useUpdateUser,
  useDeleteUser,
  useResetPassword,
  useAssignRoles,
} from '@/hooks/useQueryHooks';
import { getUserPage } from '@/api/user';
import { useUserFormOptions } from '@/hooks/useOptions';
import type {
  UserPageVO,
  UserSaveRequest,
  UserUpdateRequest,
} from '@/types/user';

const genderOptions = [
  { label: '男', value: 1 },
  { label: '女', value: 2 },
];

const statusOptions = [
  { label: '正常', value: 1 },
  { label: '禁用', value: 0 },
  { label: '锁定', value: 2 },
];

const statusValueEnum = {
  1: { text: '正常', status: 'Success' },
  0: { text: '禁用', status: 'Default' },
  2: { text: '锁定', status: 'Error' },
};

const User: React.FC = () => {
  const actionRef = useRef<ActionType>();
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<UserPageVO | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetRecord, setResetRecord] = useState<UserPageVO | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignRecord, setAssignRecord] = useState<UserPageVO | null>(null);

  // 统一管理院系/专业/角色选项的请求逻辑，避免在多个 ModalForm 中重复
  const {
    fetchDeptTreeData,
    fetchDeptFlatOptions,
    fetchMajorOptions,
    fetchRoleOptions,
  } = useUserFormOptions();

  const addMutation = useAddUser();
  const updateMutation = useUpdateUser();
  const deleteMutation = useDeleteUser();
  const resetPasswordMutation = useResetPassword();
  const assignRolesMutation = useAssignRoles();

  const columns: ProColumns<UserPageVO>[] = [
    { title: '用户名', dataIndex: 'username', copyable: true },
    { title: '真实姓名', dataIndex: 'realName' },
    {
      title: '性别',
      dataIndex: 'gender',
      valueType: 'select',
      valueEnum: { 1: { text: '男' }, 2: { text: '女' } },
      hideInSearch: true,
    },
    { title: '邮箱', dataIndex: 'email', hideInSearch: true },
    { title: '手机号', dataIndex: 'phone', hideInSearch: true },
    { title: '院系', dataIndex: 'deptName', hideInSearch: true },
    {
      title: '院系',
      dataIndex: 'deptId',
      hideInTable: true,
      valueType: 'select',
      request: fetchDeptFlatOptions,
    },
    { title: '专业', dataIndex: 'majorName', hideInSearch: true },
    { title: '查重剩余次数', dataIndex: 'quotaRemain', hideInSearch: true },
    {
      title: '状态',
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: statusValueEnum,
    },
    {
      title: '角色',
      dataIndex: 'roleNames',
      hideInSearch: true,
      render: (_, record) =>
        (record.roleNames || []).map((name: string) => (
          <Tag key={name} color="blue">
            {name}
          </Tag>
        )),
    },
    {
      title: '最后登录时间',
      dataIndex: 'lastLoginTime',
      valueType: 'dateTime',
      hideInSearch: true,
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      valueType: 'dateTime',
      hideInSearch: true,
    },
    {
      title: '操作',
      valueType: 'option',
      fixed: 'right',
      width: 240,
      render: (_, record) => [
        <Access key="edit" access="user:edit">
          <a
            onClick={() => {
              setEditRecord(record);
              setEditOpen(true);
            }}
          >
            编辑
          </a>
        </Access>,
        <Access key="delete" access="user:delete">
          <Popconfirm
            key="delete"
            title="确认删除该用户？"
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
        <Access key="resetPassword" access="user:resetPassword">
          <a
            onClick={() => {
              setResetRecord(record);
              setResetOpen(true);
            }}
          >
            重置密码
          </a>
        </Access>,
        <Access key="assignRoles" access="user:assignRoles">
          <a
            onClick={() => {
              setAssignRecord(record);
              setAssignOpen(true);
            }}
          >
            分配角色
          </a>
        </Access>,
      ],
    },
  ];

  return (
    <>
      <ProTable<UserPageVO>
        headerTitle="用户管理"
        actionRef={actionRef}
        rowKey="id"
        search={{ labelWidth: 80 }}
        scroll={{ x: 1600 }}
        request={async (params) => {
          try {
            const res = await getUserPage({
              current: params.current,
              size: params.pageSize,
              username: params.username,
              realName: params.realName,
              deptId: params.deptId,
              status: params.status,
            });
            return {
              data: res.records,
              success: true,
              total: res.total,
            };
          } catch {
            return { data: [], success: false, total: 0 };
          }
        }}
        columns={columns}
        toolBarRender={() => [
          <Access key="add" access="user:add">
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setCreateOpen(true)}
            >
              新增
            </Button>
          </Access>,
        ]}
        form={{ syncToUrl: false }}
      />

      {/* 新增用户 */}
      <ModalForm
        title="新增用户"
        width={640}
        open={createOpen}
        onOpenChange={setCreateOpen}
        modalProps={{ destroyOnClose: true }}
        onFinish={async (values) => {
          try {
            await addMutation.mutateAsync(values as UserSaveRequest);
            message.success('新增成功');
            actionRef.current?.reload();
            return true;
          } catch {
            return false;
          }
        }}
      >
        <ProFormText
          name="username"
          label="用户名"
          rules={[{ required: true, message: '请输入用户名' }]}
        />
        <ProFormText.Password
          name="password"
          label="密码"
          rules={[{ required: true, message: '请输入密码' }]}
        />
        <ProFormText
          name="realName"
          label="真实姓名"
          rules={[{ required: true, message: '请输入真实姓名' }]}
        />
        <ProFormRadio.Group
          name="gender"
          label="性别"
          options={genderOptions}
          initialValue={1}
        />
        <ProFormText
          name="email"
          label="邮箱"
          rules={[{ type: 'email', message: '邮箱格式不正确' }]}
        />
        <ProFormText
          name="phone"
          label="手机号"
          rules={[{ pattern: /^$|^1[3-9]\d{9}$/, message: '手机号格式不正确' }]}
        />
        <ProFormTreeSelect
          name="deptId"
          label="院系"
          rules={[{ required: true, message: '请选择院系' }]}
          request={fetchDeptTreeData}
          fieldProps={{
            treeDefaultExpandAll: true,
            placeholder: '请选择院系',
          }}
        />
        <ProFormSelect
          name="majorId"
          label="专业"
          dependencies={['deptId']}
          request={async ({ deptId }) => fetchMajorOptions(deptId)}
          placeholder="请先选择院系"
        />
        <ProFormDigit
          name="quotaRemain"
          label="查重剩余次数"
          min={0}
          initialValue={0}
        />
        <ProFormRadio.Group
          name="status"
          label="状态"
          options={[
            { label: '正常', value: 1 },
            { label: '禁用', value: 0 },
          ]}
          initialValue={1}
        />
        <ProFormSelect
          name="roleIds"
          label="角色"
          mode="multiple"
          request={fetchRoleOptions}
          placeholder="请选择角色"
        />
      </ModalForm>

      {/* 编辑用户 */}
      <ModalForm
        title="编辑用户"
        width={640}
        open={editOpen}
        onOpenChange={(open) => {
          setEditOpen(open);
          if (!open) setEditRecord(null);
        }}
        modalProps={{ destroyOnClose: true }}
        initialValues={editRecord ?? undefined}
        onFinish={async (values) => {
          if (!editRecord) return false;
          try {
            const updateData: UserUpdateRequest = {
              ...values,
              id: editRecord.id,
              version: editRecord.version,
            };
            await updateMutation.mutateAsync(updateData);
            message.success('编辑成功');
            actionRef.current?.reload();
            return true;
          } catch {
            return false;
          }
        }}
      >
        <ProFormText name="version" hidden />
        <ProFormText
          name="realName"
          label="真实姓名"
          rules={[{ required: true, message: '请输入真实姓名' }]}
        />
        <ProFormRadio.Group name="gender" label="性别" options={genderOptions} />
        <ProFormText
          name="email"
          label="邮箱"
          rules={[{ type: 'email', message: '邮箱格式不正确' }]}
        />
        <ProFormText
          name="phone"
          label="手机号"
          rules={[{ pattern: /^$|^1[3-9]\d{9}$/, message: '手机号格式不正确' }]}
        />
        <ProFormTreeSelect
          name="deptId"
          label="院系"
          rules={[{ required: true, message: '请选择院系' }]}
          request={fetchDeptTreeData}
          fieldProps={{
            treeDefaultExpandAll: true,
            placeholder: '请选择院系',
          }}
        />
        <ProFormSelect
          name="majorId"
          label="专业"
          dependencies={['deptId']}
          request={async ({ deptId }) => fetchMajorOptions(deptId)}
          placeholder="请先选择院系"
        />
        <ProFormDigit name="quotaRemain" label="查重剩余次数" min={0} />
        <ProFormRadio.Group name="status" label="状态" options={statusOptions} />
        <ProFormSelect
          name="roleIds"
          label="角色"
          mode="multiple"
          request={fetchRoleOptions}
          placeholder="请选择角色"
        />
      </ModalForm>

      {/* 重置密码 */}
      <ModalForm
        title="重置密码"
        width={480}
        open={resetOpen}
        onOpenChange={(open) => {
          setResetOpen(open);
          if (!open) setResetRecord(null);
        }}
        modalProps={{ destroyOnClose: true }}
        onFinish={async (values) => {
          if (!resetRecord) return false;
          try {
            await resetPasswordMutation.mutateAsync({
              id: resetRecord.id,
              data: { newPassword: values.newPassword },
            });
            message.success('重置密码成功');
            return true;
          } catch {
            return false;
          }
        }}
      >
        <ProFormText.Password
          name="newPassword"
          label="新密码"
          rules={[{ required: true, message: '请输入新密码' }]}
        />
      </ModalForm>

      {/* 分配角色 */}
      <ModalForm
        title="分配角色"
        width={480}
        open={assignOpen}
        onOpenChange={(open) => {
          setAssignOpen(open);
          if (!open) setAssignRecord(null);
        }}
        modalProps={{ destroyOnClose: true }}
        initialValues={
          assignRecord ? { roleIds: assignRecord.roleIds } : undefined
        }
        onFinish={async (values) => {
          if (!assignRecord) return false;
          try {
            await assignRolesMutation.mutateAsync({
              userId: assignRecord.id,
              roleIds: values.roleIds,
            });
            message.success('分配角色成功');
            actionRef.current?.reload();
            return true;
          } catch {
            return false;
          }
        }}
      >
        <ProFormSelect
          name="roleIds"
          label="角色"
          mode="multiple"
          request={fetchRoleOptions}
          placeholder="请选择角色"
        />
      </ModalForm>
    </>
  );
};

export default User;
