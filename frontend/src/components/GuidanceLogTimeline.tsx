import { Button, Card, Empty, Space, Spin, Tag, Timeline, Typography } from 'antd';
import { EyeOutlined } from '@ant-design/icons';
import {
  useGuidanceLog,
} from '@/hooks/useQueryHooks';
import { useDocumentPreview } from '@/hooks/useDocumentPreview';
import {
  guidanceActionValueEnum,
  type GuidanceLogVO,
} from '@/types/document';

const { Paragraph, Text } = Typography;

/** 构造文件下载 URL */
const buildDownloadUrl = (fileUrl: string) =>
  fileUrl.startsWith('http') ? fileUrl : `/api/files/${fileUrl}`;

/** 根据操作类型映射时间线节点颜色 */
const getTimelineColor = (action: string): string => {
  const item = guidanceActionValueEnum[action as keyof typeof guidanceActionValueEnum];
  return item?.color ?? 'blue';
};

interface GuidanceLogTimelineProps {
  documentId: number;
  /** 是否启用查询（默认 true） */
  enabled?: boolean;
}

/**
 * 师生指导日志时间线
 * <p>
 * 用于在文档详情抽屉中展示师生围绕文档的所有交互历史，
 * 包括下达、提交、批阅、退回、定稿、解锁等操作。
 * </p>
 */
export default function GuidanceLogTimeline({
  documentId,
  enabled = true,
}: GuidanceLogTimelineProps) {
  const { data, isLoading } = useGuidanceLog(documentId, enabled && documentId > 0);
  const { openPreview, viewer } = useDocumentPreview();

  if (!enabled || documentId <= 0) {
    return null;
  }

  if (isLoading) {
    return (
      <Card title="师生指导日志" size="small">
        <Spin />
      </Card>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card title="师生指导日志" size="small">
        <Empty description="暂无指导记录" />
      </Card>
    );
  }

  return (
    <Card title="师生指导日志" size="small">
      <Timeline
        items={data.map((log: GuidanceLogVO) => {
          const actionInfo =
            guidanceActionValueEnum[
              log.action as keyof typeof guidanceActionValueEnum
            ];
          return {
            color: getTimelineColor(log.action),
            children: (
              <div>
                <div style={{ marginBottom: 4 }}>
                  <Tag color={actionInfo?.color ?? 'blue'}>
                    {actionInfo?.text ?? log.action}
                  </Tag>
                  <Text type="secondary" style={{ marginLeft: 8 }}>
                    {log.operatorName}
                    （{log.operatorRole === 'TEACHER' ? '导师' : log.operatorRole === 'STUDENT' ? '学生' : log.operatorRole}）
                  </Text>
                  <Text type="secondary" style={{ marginLeft: 8 }}>
                    v{log.docVersion}
                  </Text>
                  <Text type="secondary" style={{ marginLeft: 8 }}>
                    {log.createTime || '-'}
                  </Text>
                </div>
                {log.comment && (
                  <Paragraph
                    style={{ marginBottom: 4, whiteSpace: 'pre-wrap' }}
                    type="secondary"
                  >
                    {log.comment}
                  </Paragraph>
                )}
                {log.fileUrl && (
                  <Space>
                    <a
                      href={buildDownloadUrl(log.fileUrl)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {log.fileName || '下载附件'}
                    </a>
                    <Button
                      type="link"
                      size="small"
                      icon={<EyeOutlined />}
                      onClick={() => openPreview(log.fileUrl, log.fileName)}
                    >
                      预览
                    </Button>
                  </Space>
                )}
              </div>
            ),
          };
        })}
      />
      {viewer}
    </Card>
  );
}
