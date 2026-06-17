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
  useAddMajor,
  useUpdateMajor,
  useDeleteMajor,
} from '@/hooks/useQueryHooks';
import { getMajorList } from '@/api/major';
import type { MajorSaveRequest, MajorVO } from '@/types/major';
import type { DepartmentTreeVO } from '@/types/department';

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

const Major: React.FC = () => {
  const actionRef = useRef<ActionType>();
  const [editOpen, setEditOpen] = useState(false);
  const [currentRecord, setCurrentRecord] = useState<MajorVO | null>(null);

  const { data: deptTreeRaw } = useDepartmentTree();
  const deptTreeData = deptTreeToTreeSelectData(deptTreeRaw ?? []);
  const addMutation = useAddMajor();
  const updateMutation = useUpdateMajor();
  const deleteMutation = useDeleteMajor();

  const columns: ProColumns<MajorVO>[] = [
    { title: '所属院系', dataIndex: 'deptName', hideInSearch: true },
    { title: '专业编码', dataIndex: 'code', copyable: true },
    { title: '专业名称', dataIndex: 'name' },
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
      title: '院系',
      dataIndex: 'deptId',
      hideInTable: true,
      renderFormItem: () => (
        <TreeSelect
          allowClear
          treeDefaultExpandAll
          placeholder="请选择院系筛选"
          treeData={deptTreeData}
        />
      ),
    },
    {
      title: '操作',
      valueType: 'option',
      fixed: 'right',
      width: 160,
      render: (_, record) => [
        <Access key="edit" access="major:edit">
          <a
            onClick={() => {
              setCurrentRecord(record);
              setEditOpen(true);
            }}
          >
            编辑
          </a>
        </Access>,
        <Access key="delete" access="major:delete">
          <Popconfirm
            key="delete"
            title="确认删除该专业？"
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
      <ProTable<MajorVO>
        headerTitle="专业管理"
        actionRef={actionRef}
        rowKey="id"
        pagination={false}
        scroll={{ x: 1000 }}
        request={async (params) => {
          try {
            const res = await getMajorList(params.deptId as number | undefined);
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
          <Access key="add" access="major:add">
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

      {/* 新增/编辑专业 */}
      <ModalForm
        title={currentRecord ? '编辑专业' : '新增专业'}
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
                deptId: currentRecord.deptId,
                code: currentRecord.code,
                name: currentRecord.name,
                sortOrder: currentRecord.sortOrder ?? 0,
                status: currentRecord.status,
                version: currentRecord.version,
              }
            : {
                status: 1,
                sortOrder: 0,
              }
        }
        onFinish={async (values: any) => {
          try {
            const payload: MajorSaveRequest = {
              deptId: values.deptId,
              code: values.code,
              name: values.name,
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
        <ProForm.Item
          name="deptId"
          label="所属院系"
          rules={[{ required: true, message: '请选择所属院系' }]}
        >
          <TreeSelect
            allowClear
            treeDefaultExpandAll
            placeholder="请选择所属院系"
            treeData={deptTreeData}
          />
        </ProForm.Item>
        <ProFormText
          name="code"
          label="专业编码"
          rules={[{ required: true, message: '请输入专业编码' }]}
          disabled={!!currentRecord}
        />
        <ProFormText
          name="name"
          label="专业名称"
          rules={[{ required: true, message: '请输入专业名称' }]}
        />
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

export default Major;
