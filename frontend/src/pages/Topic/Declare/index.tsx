import { useRef, useState } from 'react';
import {
  ProTable,
  ModalForm,
  ProFormText,
  ProFormTextArea,
  ProFormSelect,
  ProFormTreeSelect,
  ProFormDigit,
  ProFormRadio,
  type ActionType,
  type ProColumns,
} from '@ant-design/pro-components';
import { Button, Popconfirm, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import Access from '@/components/Access';
import {
  useDeclareTopic,
  useUpdateTopic,
  useDeleteTopic,
  useSubmitTopic,
} from '@/hooks/useQueryHooks';
import { getTopicPage, getTopicDetail } from '@/api/topic';
import { useDeptOptions, useMajorOptions } from '@/hooks/useOptions';
import { useUserStore } from '@/stores/userStore';
import type {
  TopicPageVO,
  TopicVO,
  TopicDeclareRequest,
  TopicUpdateRequest,
} from '@/types/topic';

const statusValueEnum = {
  DRAFT: { text: '草稿', status: 'Default' },
  PENDING_REVIEW: { text: '待审核', status: 'Processing' },
  APPROVED: { text: '已通过', status: 'Success' },
  REJECTED: { text: '已驳回', status: 'Error' },
  FULL: { text: '已满', status: 'Warning' },
};

const crossMajorOptions = [
  { label: '是', value: 1 },
  { label: '否', value: 0 },
];

const TopicDeclare: React.FC = () => {
  const actionRef = useRef<ActionType>();
  const userId = useUserStore((s) => s.userId);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<TopicVO | null>(null);

  const { fetchTreeData: fetchDeptTreeData } = useDeptOptions();
  const { fetchOptions: fetchMajorOptions } = useMajorOptions();

  const declareMutation = useDeclareTopic();
  const updateMutation = useUpdateTopic();
  const deleteMutation = useDeleteTopic();
  const submitMutation = useSubmitTopic();

  const columns: ProColumns<TopicPageVO>[] = [
    {
      title: '课题名称',
      dataIndex: 'title',
      copyable: true,
    },
    {
      title: '状态',
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: statusValueEnum,
    },
    { title: '总名额', dataIndex: 'quotaTotal', hideInSearch: true },
    { title: '已用名额', dataIndex: 'quotaUsed', hideInSearch: true },
    { title: '锁定名额', dataIndex: 'quotaLocked', hideInSearch: true },
    { title: '剩余名额', dataIndex: 'remainingQuota', hideInSearch: true },
    {
      title: '是否跨专业',
      dataIndex: 'isCrossMajor',
      hideInSearch: true,
      valueEnum: { 1: { text: '是' }, 0: { text: '否' } },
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
      width: 220,
      render: (_, record) => {
        const editable =
          record.status === 'DRAFT' || record.status === 'REJECTED';
        const deletable = record.status === 'DRAFT';
        const submittable =
          record.status === 'DRAFT' || record.status === 'REJECTED';
        return [
          editable ? (
            <Access key="edit" access="topic:edit">
              <a
                onClick={async () => {
                  try {
                    const detail = await getTopicDetail(record.id);
                    setEditRecord(detail);
                    setEditOpen(true);
                  } catch {
                    // 拦截器已处理错误
                  }
                }}
              >
                编辑
              </a>
            </Access>
          ) : null,
          deletable ? (
            <Access key="delete" access="topic:delete">
              <Popconfirm
                title="确认删除该课题？"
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
            </Access>
          ) : null,
          submittable ? (
            <Access key="submit" access="topic:submit">
              <Popconfirm
                title="确认提交审核？提交后将无法修改。"
                onConfirm={async () => {
                  try {
                    // 拉取详情获取最新 version（乐观锁）
                    const detail = await getTopicDetail(record.id);
                    await submitMutation.mutateAsync({
                      id: detail.id,
                      version: detail.version,
                    });
                    message.success('提交成功');
                    actionRef.current?.reload();
                  } catch {
                    // 拦截器已处理错误
                  }
                }}
              >
                <a>提交审核</a>
              </Popconfirm>
            </Access>
          ) : null,
        ].filter(Boolean);
      },
    },
  ];

  return (
    <>
      <ProTable<TopicPageVO>
        headerTitle="课题申报管理"
        actionRef={actionRef}
        rowKey="id"
        search={{ labelWidth: 80 }}
        scroll={{ x: 1400 }}
        request={async (params) => {
          try {
            const res = await getTopicPage({
              current: params.current,
              size: params.pageSize,
              keyword: params.title,
              status: params.status,
              teacherId: userId ?? undefined,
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
          <Access key="add" access="topic:declare:submit">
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

      {/* 新增课题 */}
      <ModalForm
        title="新增课题"
        width={640}
        open={createOpen}
        onOpenChange={setCreateOpen}
        modalProps={{ destroyOnClose: true }}
        onFinish={async (values) => {
          try {
            await declareMutation.mutateAsync(values as TopicDeclareRequest);
            message.success('申报成功');
            actionRef.current?.reload();
            return true;
          } catch {
            return false;
          }
        }}
      >
        <ProFormText
          name="title"
          label="课题名称"
          rules={[
            { required: true, message: '请输入课题名称' },
            { max: 200, message: '课题名称不超过 200 字' },
          ]}
          fieldProps={{ maxLength: 200, showCount: true }}
        />
        <ProFormTextArea
          name="description"
          label="描述/背景"
          fieldProps={{ autoSize: { minRows: 3, maxRows: 6 } }}
        />
        <ProFormTextArea
          name="requirements"
          label="对学生要求"
          fieldProps={{ autoSize: { minRows: 3, maxRows: 6 } }}
        />
        <ProFormDigit
          name="quotaTotal"
          label="总名额"
          min={1}
          initialValue={1}
          rules={[{ required: true, message: '请输入总名额' }]}
          fieldProps={{ precision: 0 }}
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
        <ProFormRadio.Group
          name="isCrossMajor"
          label="是否跨专业"
          options={crossMajorOptions}
          initialValue={0}
        />
        <ProFormDigit
          name="similarityThreshold"
          label="相似度阈值(%)"
          min={0}
          max={100}
          initialValue={30}
          fieldProps={{ precision: 0 }}
        />
      </ModalForm>

      {/* 编辑课题 */}
      <ModalForm
        title="编辑课题"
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
            const updateData: TopicUpdateRequest = {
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
          name="title"
          label="课题名称"
          rules={[
            { required: true, message: '请输入课题名称' },
            { max: 200, message: '课题名称不超过 200 字' },
          ]}
          fieldProps={{ maxLength: 200, showCount: true }}
        />
        <ProFormTextArea
          name="description"
          label="描述/背景"
          fieldProps={{ autoSize: { minRows: 3, maxRows: 6 } }}
        />
        <ProFormTextArea
          name="requirements"
          label="对学生要求"
          fieldProps={{ autoSize: { minRows: 3, maxRows: 6 } }}
        />
        <ProFormDigit
          name="quotaTotal"
          label="总名额"
          min={1}
          rules={[{ required: true, message: '请输入总名额' }]}
          fieldProps={{ precision: 0 }}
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
        <ProFormRadio.Group
          name="isCrossMajor"
          label="是否跨专业"
          options={crossMajorOptions}
        />
        <ProFormDigit
          name="similarityThreshold"
          label="相似度阈值(%)"
          min={0}
          max={100}
          fieldProps={{ precision: 0 }}
        />
      </ModalForm>
    </>
  );
};

export default TopicDeclare;
