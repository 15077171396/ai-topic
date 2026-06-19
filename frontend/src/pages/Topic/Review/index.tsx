import { useRef, useState } from 'react';
import {
  ProTable,
  ModalForm,
  ProFormTextArea,
  ProFormText,
  type ActionType,
  type ProColumns,
} from '@ant-design/pro-components';
import { Popconfirm, message } from 'antd';
import Access from '@/components/Access';
import { useReviewTopic } from '@/hooks/useQueryHooks';
import { getTopicPage } from '@/api/topic';
import type { TopicPageVO, TopicReviewRequest } from '@/types/topic';

const TopicReview: React.FC = () => {
  const actionRef = useRef<ActionType>();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectRecord, setRejectRecord] = useState<TopicPageVO | null>(null);
  const reviewMutation = useReviewTopic();

  const columns: ProColumns<TopicPageVO>[] = [
    { title: '课题名称', dataIndex: 'title', copyable: true },
    { title: '教师姓名', dataIndex: 'teacherName', hideInSearch: true },
    { title: '院系', dataIndex: 'deptName', hideInSearch: true },
    { title: '专业', dataIndex: 'majorName', hideInSearch: true },
    { title: '总名额', dataIndex: 'quotaTotal', hideInSearch: true },
    {
      title: '是否跨专业',
      dataIndex: 'isCrossMajor',
      hideInSearch: true,
      valueEnum: {
        1: { text: '是', status: 'Warning' },
        0: { text: '否', status: 'Default' },
      },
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
      width: 160,
      render: (_, record) => [
        <Access key="approve" access="topic:review:approve">
          <Popconfirm
            title="确认审核通过该课题？"
            onConfirm={async () => {
              try {
                const payload: TopicReviewRequest = {
                  id: record.id,
                  approved: true,
                  version: record.version as number,
                };
                await reviewMutation.mutateAsync(payload);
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
        <Access key="reject" access="topic:review:approve">
          <a
            onClick={() => {
              setRejectRecord(record);
              setRejectOpen(true);
            }}
          >
            驳回
          </a>
        </Access>,
      ],
    },
  ];

  return (
    <>
      <ProTable<TopicPageVO>
        headerTitle="课题审核"
        actionRef={actionRef}
        rowKey="id"
        search={{ labelWidth: 80 }}
        scroll={{ x: 1200 }}
        request={async (params) => {
          try {
            const res = await getTopicPage({
              current: params.current,
              size: params.pageSize,
              keyword: params.keyword,
              status: 'PENDING_REVIEW',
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
        form={{ syncToUrl: false }}
      />

      {/* 审核驳回 */}
      <ModalForm
        title="审核驳回"
        width={520}
        open={rejectOpen}
        onOpenChange={(open) => {
          setRejectOpen(open);
          if (!open) setRejectRecord(null);
        }}
        modalProps={{ destroyOnClose: true }}
        onFinish={async (values) => {
          if (!rejectRecord) return false;
          try {
            const payload: TopicReviewRequest = {
              id: rejectRecord.id,
              approved: false,
              rejectReason: values.rejectReason,
              version: rejectRecord.version as number,
            };
            await reviewMutation.mutateAsync(payload);
            message.success('已驳回');
            actionRef.current?.reload();
            return true;
          } catch {
            return false;
          }
        }}
      >
        <ProFormText name="id" hidden />
        <ProFormText name="version" hidden />
        <ProFormTextArea
          name="rejectReason"
          label="驳回理由"
          rules={[{ required: true, message: '请输入驳回理由' }]}
          fieldProps={{ maxLength: 255, showCount: true, rows: 4 }}
          placeholder="请输入驳回理由，最多 255 字"
        />
      </ModalForm>
    </>
  );
};

export default TopicReview;
