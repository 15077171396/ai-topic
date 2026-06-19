import { useRef, useState } from 'react';
import {
  ProTable,
  ModalForm,
  ProFormTextArea,
  type ActionType,
  type ProColumns,
} from '@ant-design/pro-components';
import {
  Tabs,
  Button,
  Popconfirm,
  message,
  Descriptions,
  Empty,
  Card,
} from 'antd';
import Access from '@/components/Access';
import {
  useMyTopicApplies,
  useCancelApply,
  useMyAdvisor,
  useReviewApply,
  useBatchReviewApply,
  useMyStudents,
} from '@/hooks/useQueryHooks';
import { getApplyPage } from '@/api/topicApply';
import { useUserStore } from '@/stores/userStore';
import type {
  TopicApplyPageVO,
  TopicCancelApplyRequest,
  TopicApplyReviewRequest,
  TopicApplyBatchReviewRequest,
} from '@/types/topicApply';
import type { TeacherStudentVO } from '@/types/teacherStudent';

const statusValueEnum = {
  PENDING: { text: '待审核', status: 'Processing' },
  APPROVED: { text: '已通过', status: 'Success' },
  REJECTED: { text: '已驳回', status: 'Error' },
  CANCELLED: { text: '已撤回', status: 'Default' },
  TIMEOUT_REJECTED: { text: '超时驳回', status: 'Warning' },
};

const teacherStudentStatusValueEnum = {
  ACTIVE: { text: '有效', status: 'Success' },
  CHANGED: { text: '已换导师', status: 'Default' },
  GRADUATED: { text: '已毕业', status: 'Warning' },
};

// 学生 Tab 1：我的申请
const MyAppliesTab: React.FC = () => {
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelRecord, setCancelRecord] = useState<TopicApplyPageVO | null>(
    null,
  );
  const cancelMutation = useCancelApply();
  const { data: myAppliesData, isLoading } = useMyTopicApplies();

  const columns: ProColumns<TopicApplyPageVO>[] = [
    { title: '课题名称', dataIndex: 'topicTitle', ellipsis: true },
    { title: '导师姓名', dataIndex: 'teacherName' },
    {
      title: '状态',
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: statusValueEnum,
    },
    {
      title: '申请时间',
      dataIndex: 'applyTime',
      valueType: 'dateTime',
    },
    {
      title: '驳回理由',
      dataIndex: 'rejectReason',
      ellipsis: true,
    },
    {
      title: '操作',
      valueType: 'option',
      width: 100,
      render: (_, record) =>
        record.status === 'PENDING'
          ? [
              <Access key="cancel" access="topicApply:cancel">
                <a
                  onClick={() => {
                    setCancelRecord(record);
                    setCancelOpen(true);
                  }}
                >
                  撤回
                </a>
              </Access>,
            ]
          : [],
    },
  ];

  return (
    <>
      <ProTable<TopicApplyPageVO>
        headerTitle="我的选题申请"
        rowKey="id"
        search={false}
        loading={isLoading}
        dataSource={myAppliesData?.records ?? []}
        pagination={{
          total: myAppliesData?.total ?? 0,
          pageSize: myAppliesData?.size ?? 10,
        }}
        columns={columns}
        toolBarRender={false}
        options={false}
      />

      <ModalForm
        title="撤回选题申请"
        width={480}
        open={cancelOpen}
        onOpenChange={(open) => {
          setCancelOpen(open);
          if (!open) setCancelRecord(null);
        }}
        modalProps={{ destroyOnClose: true }}
        onFinish={async (values) => {
          if (!cancelRecord) return false;
          try {
            const data: TopicCancelApplyRequest = {
              applyId: cancelRecord.id,
              reason: values.reason,
            };
            await cancelMutation.mutateAsync(data);
            message.success('撤回成功');
            return true;
          } catch {
            return false;
          }
        }}
      >
        <ProFormTextArea
          name="reason"
          label="撤回理由"
          placeholder="请输入撤回理由（选填）"
          fieldProps={{ maxLength: 200, showCount: true }}
        />
      </ModalForm>
    </>
  );
};

// 学生 Tab 2：我的导师
const MyAdvisorTab: React.FC = () => {
  const { data: myAdvisor, isLoading } = useMyAdvisor();

  if (isLoading) {
    return <Card loading />;
  }

  if (!myAdvisor) {
    return (
      <Card>
        <Empty description="暂无导师信息" />
      </Card>
    );
  }

  const statusText =
    teacherStudentStatusValueEnum[
      myAdvisor.status as keyof typeof teacherStudentStatusValueEnum
    ]?.text ?? myAdvisor.status;

  return (
    <Card title="我的导师">
      <Descriptions bordered column={2}>
        <Descriptions.Item label="导师姓名">
          {myAdvisor.teacherName}
        </Descriptions.Item>
        <Descriptions.Item label="课题名称">
          {myAdvisor.topicTitle}
        </Descriptions.Item>
        <Descriptions.Item label="绑定时间">
          {myAdvisor.bindTime || '-'}
        </Descriptions.Item>
        <Descriptions.Item label="状态">{statusText}</Descriptions.Item>
      </Descriptions>
    </Card>
  );
};

// 教师 Tab 1：申请审核
const ReviewTab: React.FC = () => {
  const actionRef = useRef<ActionType>();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectRecord, setRejectRecord] = useState<TopicApplyPageVO | null>(
    null,
  );
  const [batchRejectOpen, setBatchRejectOpen] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState<number[]>([]);
  const userId = useUserStore((s) => s.userId);
  const reviewMutation = useReviewApply();
  const batchReviewMutation = useBatchReviewApply();

  const columns: ProColumns<TopicApplyPageVO>[] = [
    { title: '学生姓名', dataIndex: 'studentName' },
    {
      title: '课题名称',
      dataIndex: 'topicTitle',
      ellipsis: true,
    },
    {
      title: '状态',
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: statusValueEnum,
    },
    {
      title: '申请时间',
      dataIndex: 'applyTime',
      valueType: 'dateTime',
    },
    {
      title: '驳回理由',
      dataIndex: 'rejectReason',
      ellipsis: true,
    },
    {
      title: '操作',
      valueType: 'option',
      fixed: 'right',
      width: 160,
      render: (_, record) =>
        record.status === 'PENDING'
          ? [
              <Access key="approve" access="topicApply:approve">
                <Popconfirm
                  title="确认通过该申请？"
                  onConfirm={async () => {
                    try {
                      const data: TopicApplyReviewRequest = {
                        applyId: record.id,
                        approved: true,
                      };
                      await reviewMutation.mutateAsync(data);
                      message.success('审核通过');
                      actionRef.current?.reload();
                    } catch {
                      // 拦截器已处理错误
                    }
                  }}
                >
                  <a>通过</a>
                </Popconfirm>
              </Access>,
              <Access key="reject" access="topicApply:approve">
                <a
                  onClick={() => {
                    setRejectRecord(record);
                    setRejectOpen(true);
                  }}
                >
                  驳回
                </a>
              </Access>,
            ]
          : [],
    },
  ];

  const handleBatchReview = async (
    approved: boolean,
    rejectReason?: string,
  ) => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先勾选要审核的申请');
      return;
    }
    const data: TopicApplyBatchReviewRequest = {
      applyIds: selectedRowKeys,
      approved,
      rejectReason,
    };
    const failedIds = await batchReviewMutation.mutateAsync(data);
    if (failedIds && failedIds.length > 0) {
      message.warning(
        `部分申请审核失败，失败ID：${failedIds.join(', ')}`,
      );
    } else {
      message.success('批量审核成功');
    }
    setSelectedRowKeys([]);
    actionRef.current?.reload();
  };

  return (
    <>
      <ProTable<TopicApplyPageVO>
        headerTitle="申请审核"
        actionRef={actionRef}
        rowKey="id"
        search={{ labelWidth: 80 }}
        scroll={{ x: 1200 }}
        rowSelection={{
          selectedRowKeys,
          onChange: (keys) => setSelectedRowKeys(keys as number[]),
        }}
        request={async (params) => {
          if (!userId) {
            return { data: [], success: true, total: 0 };
          }
          try {
            const res = await getApplyPage({
              current: params.current,
              size: params.pageSize,
              teacherId: userId,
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
          <Access key="batchApprove" access="topicApply:batchApprove">
            <Popconfirm
              title={`确认批量通过 ${selectedRowKeys.length} 条申请？`}
              disabled={selectedRowKeys.length === 0}
              onConfirm={async () => {
                try {
                  await handleBatchReview(true);
                } catch {
                  // 拦截器已处理错误
                }
              }}
            >
              <Button type="primary" disabled={selectedRowKeys.length === 0}>
                批量通过
              </Button>
            </Popconfirm>
          </Access>,
          <Access key="batchReject" access="topicApply:batchApprove">
            <Button
              danger
              disabled={selectedRowKeys.length === 0}
              onClick={() => setBatchRejectOpen(true)}
            >
              批量驳回
            </Button>
          </Access>,
        ]}
        form={{ syncToUrl: false }}
      />

      {/* 单个驳回 */}
      <ModalForm
        title="驳回申请"
        width={480}
        open={rejectOpen}
        onOpenChange={(open) => {
          setRejectOpen(open);
          if (!open) setRejectRecord(null);
        }}
        modalProps={{ destroyOnClose: true }}
        onFinish={async (values) => {
          if (!rejectRecord) return false;
          try {
            const data: TopicApplyReviewRequest = {
              applyId: rejectRecord.id,
              approved: false,
              rejectReason: values.rejectReason,
            };
            await reviewMutation.mutateAsync(data);
            message.success('已驳回');
            actionRef.current?.reload();
            return true;
          } catch {
            return false;
          }
        }}
      >
        <ProFormTextArea
          name="rejectReason"
          label="驳回理由"
          placeholder="请输入驳回理由"
          rules={[{ required: true, message: '请输入驳回理由' }]}
          fieldProps={{ maxLength: 200, showCount: true }}
        />
      </ModalForm>

      {/* 批量驳回 */}
      <ModalForm
        title={`批量驳回 ${selectedRowKeys.length} 条申请`}
        width={480}
        open={batchRejectOpen}
        onOpenChange={setBatchRejectOpen}
        modalProps={{ destroyOnClose: true }}
        onFinish={async (values) => {
          try {
            await handleBatchReview(false, values.rejectReason);
            return true;
          } catch {
            return false;
          }
        }}
      >
        <ProFormTextArea
          name="rejectReason"
          label="驳回理由"
          placeholder="请输入驳回理由"
          rules={[{ required: true, message: '请输入驳回理由' }]}
          fieldProps={{ maxLength: 200, showCount: true }}
        />
      </ModalForm>
    </>
  );
};

// 教师 Tab 2：我的学生
const MyStudentsTab: React.FC = () => {
  const { data: myStudents, isLoading } = useMyStudents();

  const columns: ProColumns<TeacherStudentVO>[] = [
    { title: '学生姓名', dataIndex: 'studentName' },
    { title: '课题名称', dataIndex: 'topicTitle', ellipsis: true },
    {
      title: '绑定时间',
      dataIndex: 'bindTime',
      valueType: 'dateTime',
    },
    {
      title: '状态',
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: teacherStudentStatusValueEnum,
    },
  ];

  return (
    <ProTable<TeacherStudentVO>
      headerTitle="我的学生"
      rowKey="id"
      search={false}
      loading={isLoading}
      dataSource={myStudents ?? []}
      columns={columns}
      toolBarRender={false}
      options={false}
    />
  );
};

const TopicApply: React.FC = () => {
  const roles = useUserStore((s) => s.roles);
  const isStudent = roles.includes('STUDENT');
  const isTeacher = roles.includes('ADVISOR');

  const tabItems: Array<{ key: string; label: string; children: React.ReactNode }> = [];
  if (isStudent) {
    tabItems.push({
      key: 'myApplies',
      label: '我的申请',
      children: <MyAppliesTab />,
    });
    tabItems.push({
      key: 'myAdvisor',
      label: '我的导师',
      children: <MyAdvisorTab />,
    });
  }
  if (isTeacher) {
    tabItems.push({
      key: 'review',
      label: '申请审核',
      children: <ReviewTab />,
    });
    tabItems.push({
      key: 'myStudents',
      label: '我的学生',
      children: <MyStudentsTab />,
    });
  }

  if (tabItems.length === 0) {
    return <Empty description="暂无可用功能" />;
  }

  return <Tabs defaultActiveKey={tabItems[0].key} items={tabItems} />;
};

export default TopicApply;
