import { useRef, useState } from 'react';
import { ProTable, type ActionType, type ProColumns } from '@ant-design/pro-components';
import {
  Drawer,
  Descriptions,
  Tag,
  Popconfirm,
  message,
  Spin,
  Typography,
  Space,
} from 'antd';
import Access from '@/components/Access';
import { useTopicDetail, useApplyTopic } from '@/hooks/useQueryHooks';
import { getTopicLibrary } from '@/api/topic';
import { useUserStore } from '@/stores/userStore';
import type { TopicPageVO } from '@/types/topic';

const { Paragraph } = Typography;

const TopicLibrary: React.FC = () => {
  const actionRef = useRef<ActionType>();
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const roles = useUserStore((s) => s.roles);
  const isStudent = roles.includes('STUDENT');
  const applyMutation = useApplyTopic();
  const { data: detail, isLoading: detailLoading } = useTopicDetail(
    detailId ?? 0,
    detailOpen && detailId !== null,
  );

  const handleApply = async (record: TopicPageVO) => {
    try {
      await applyMutation.mutateAsync({ topicId: record.id });
      message.success('申请成功，请等待导师审核');
      actionRef.current?.reload();
    } catch {
      // 拦截器已处理错误提示
    }
  };

  const columns: ProColumns<TopicPageVO>[] = [
    { title: '课题名称', dataIndex: 'title', copyable: true, ellipsis: true },
    { title: '教师姓名', dataIndex: 'teacherName', hideInSearch: true },
    { title: '院系', dataIndex: 'deptName', hideInSearch: true },
    { title: '专业', dataIndex: 'majorName', hideInSearch: true },
    { title: '总名额', dataIndex: 'quotaTotal', hideInSearch: true, width: 80 },
    { title: '已用', dataIndex: 'quotaUsed', hideInSearch: true, width: 80 },
    { title: '锁定', dataIndex: 'quotaLocked', hideInSearch: true, width: 80 },
    {
      title: '剩余名额',
      dataIndex: 'remainingQuota',
      hideInSearch: true,
      width: 100,
      render: (_, record) =>
        record.remainingQuota > 0 ? (
          <Tag color="green">{record.remainingQuota}</Tag>
        ) : (
          <Tag color="red">已满</Tag>
        ),
    },
    {
      title: '操作',
      valueType: 'option',
      fixed: 'right',
      width: 180,
      render: (_, record) => [
        <a
          key="detail"
          onClick={() => {
            setDetailId(record.id);
            setDetailOpen(true);
          }}
        >
          查看详情
        </a>,
        isStudent && record.remainingQuota > 0 ? (
          <Access key="apply" access="topicApply:apply">
            <Popconfirm
              title="确认申请该课题？"
              onConfirm={() => handleApply(record)}
            >
              <a>申请选题</a>
            </Popconfirm>
          </Access>
        ) : null,
      ],
    },
  ];

  return (
    <>
      <ProTable<TopicPageVO>
        headerTitle="课题库"
        actionRef={actionRef}
        rowKey="id"
        search={{ labelWidth: 80 }}
        scroll={{ x: 1200 }}
        request={async (params) => {
          try {
            const res = await getTopicLibrary({
              current: params.current,
              size: params.pageSize,
              keyword: params.keyword,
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

      <Drawer
        title="课题详情"
        width={640}
        open={detailOpen}
        onClose={() => {
          setDetailOpen(false);
          setDetailId(null);
        }}
        destroyOnClose
      >
        {detailLoading ? (
          <Spin />
        ) : detail ? (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="课题名称">
              {detail.title}
            </Descriptions.Item>
            <Descriptions.Item label="教师姓名">
              {detail.teacherName}
            </Descriptions.Item>
            <Descriptions.Item label="院系/专业">
              <Space>
                <span>{detail.deptName}</span>
                <span>/</span>
                <span>{detail.majorName || '-'}</span>
              </Space>
            </Descriptions.Item>
            <Descriptions.Item label="课题描述">
              <Paragraph style={{ marginBottom: 0 }}>
                {detail.description || '-'}
              </Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="学生要求">
              <Paragraph style={{ marginBottom: 0 }}>
                {detail.requirements || '-'}
              </Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="名额使用情况">
              <Space>
                <span>总名额：{detail.quotaTotal}</span>
                <span>已用：{detail.quotaUsed}</span>
                <span>锁定：{detail.quotaLocked}</span>
                <span>剩余：{detail.remainingQuota}</span>
              </Space>
            </Descriptions.Item>
            <Descriptions.Item label="是否跨专业">
              {detail.isCrossMajor === 1 ? (
                <Tag color="blue">是</Tag>
              ) : (
                <Tag>否</Tag>
              )}
            </Descriptions.Item>
            <Descriptions.Item label="AI 质量评分">
              {detail.aiQualityScore != null
                ? detail.aiQualityScore
                : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="相似度预警">
              {detail.similarityWarning === 1 ? (
                <Tag color="red">预警</Tag>
              ) : (
                <Tag color="green">正常</Tag>
              )}
            </Descriptions.Item>
            <Descriptions.Item label="创建时间">
              {detail.createTime || '-'}
            </Descriptions.Item>
          </Descriptions>
        ) : null}
      </Drawer>
    </>
  );
};

export default TopicLibrary;
