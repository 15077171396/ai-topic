import { useRef, useState } from 'react';
import {
  ProTable,
  ModalForm,
  ProFormText,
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
  useDepartmentTree,
  useAddDepartment,
  useUpdateDepartment,
  useDeleteDepartment,
} from '@/hooks/useQueryHooks';
import { getDepartmentTree } from '@/api/department';
import type { DepartmentSaveRequest, DepartmentTreeVO } from '@/types/department';

/** 院系树转 TreeSelect 的 treeData 格式 */
function deptTreeToTreeSelectData(
  nodes: DepartmentTreeVO[],
): { title: string; value: number; children?: any[] }[] {
  return nodes.map((n) => ({
    title: n.name,
    value: n.id,
    children: n.children ? deptTreeToTreeSelectData(n.children) : undefined,
  }));
}

const Department: React.FC = () => {
  const actionRef = useRef<ActionType>();
  const [editOpen, setEditOpen] = useState(false);
  const [currentRecord, setCurrentRecord] = useState<DepartmentTreeVO | null>(
    null,
  );

  const { data: treeData } = useDepartmentTree();
  const addMutation = useAddDepartment();
  const updateMutation = useUpdateDepartment();
  const deleteMutation = useDeleteDepartment();

  const columns: ProColumns<DepartmentTreeVO>[] = [
    { title: '院系编码', dataIndex: 'code', copyable: true },
    { title: '院系名称', dataIndex: 'name' },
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
    { title: '排序', dataIndex: 'sortOrder', hideInSearch: true },
    {
      title: '操作',
      valueType: 'option',
      fixed: 'right',
      width: 160,
      render: (_, record) => [
        <Access key="edit" access="department:edit">
          <a
            onClick={() => {
              setCurrentRecord(record);
              setEditOpen(true);
            }}
          >
            编辑
          </a>
        </Access>,
        <Access key="delete" access="department:delete">
          <Popconfirm
            key="delete"
            title="确认删除该院系？"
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
      <ProTable<DepartmentTreeVO>
        headerTitle="院系管理"
        actionRef={actionRef}
        rowKey="id"
        search={false}
        pagination={false}
        scroll={{ x: 1000 }}
        request={async () => {
          try {
            const res = await getDepartmentTree();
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
          <Access key="add" access="department:add">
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

      {/* 新增/编辑院系 */}
      <ModalForm
        title={currentRecord ? '编辑院系' : '新增院系'}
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
                code: currentRecord.code,
                name: currentRecord.name,
                parentId: currentRecord.parentId ?? 0,
                sortOrder: currentRecord.sortOrder ?? 0,
                status: currentRecord.status,
                version: currentRecord.version,
              }
            : {
                status: 1,
                sortOrder: 0,
                parentId: 0,
              }
        }
        onFinish={async (values: any) => {
          try {
            const parentId =
              values.parentId === 0 || values.parentId === undefined
                ? undefined
                : values.parentId;
            const payload: DepartmentSaveRequest = {
              code: values.code,
              name: values.name,
              parentId,
              status: values.status,
              sortOrder: values.sortOrder,
              version: values.version,
            };
            if (currentRecord) {
              await updateMutation.mutateAsync({
                ...payload,
                id: currentRecord.id,
                version: currentRecord.version,
              });
              message.success('编辑成功');
            } else {
              await addMutation.mutateAsync(payload);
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
          name="code"
          label="院系编码"
          rules={[{ required: true, message: '请输入院系编码' }]}
          disabled={!!currentRecord}
        />
        <ProFormText
          name="name"
          label="院系名称"
          rules={[{ required: true, message: '请输入院系名称' }]}
        />
        <ProForm.Item
          name="parentId"
          label="父级院系"
          tooltip='留空或选择"顶级院系"表示新增顶级院系'
        >
          <TreeSelect
            allowClear
            treeDefaultExpandAll
            placeholder="请选择父级院系（留空为顶级院系）"
            treeData={[
              { title: '顶级院系', value: 0 },
              ...deptTreeToTreeSelectData(treeData ?? []),
            ]}
          />
        </ProForm.Item>
        <ProFormDigit
          name="sortOrder"
          label="排序"
          min={0}
          fieldProps={{ precision: 0 }}
        />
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

export default Department;
