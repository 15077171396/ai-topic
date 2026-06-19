import { Button, Descriptions, Drawer, Space, Tag, Typography } from 'antd';
import { DownloadOutlined, FileTextOutlined } from '@ant-design/icons';
import InlineDocumentViewer from '@/components/InlineDocumentViewer';
import { guidanceActionValueEnum, type GuidanceLogVO } from '@/types/document';
import { buildDownloadUrl } from '../shared/utils';

const { Paragraph } = Typography;

export interface GuidanceLogDrawerProps {
  log: GuidanceLogVO | null;
  onClose: () => void;
}

const GuidanceLogDrawer: React.FC<GuidanceLogDrawerProps> = ({
  log,
  onClose,
}) => {
  return (
    <Drawer
      title="指导详情"
      width={720}
      open={!!log}
      onClose={onClose}
      destroyOnClose
    >
      {log && (
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="操作人">
              {log.operatorName}（
              {log.operatorRole === 'TEACHER'
                ? '导师'
                : log.operatorRole === 'STUDENT'
                ? '学生'
                : log.operatorRole}
              ）
            </Descriptions.Item>
            <Descriptions.Item label="操作时间">
              {log.createTime || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="操作类型">
              <Tag
                color={
                  log.action.includes('RETURN') ||
                  log.action.includes('REJECT')
                    ? 'error'
                    : log.action.includes('ISSUE') ||
                      log.action.includes('DOWNLOAD')
                    ? 'default'
                    : 'blue'
                }
              >
                {guidanceActionValueEnum[
                  log.action as keyof typeof guidanceActionValueEnum
                ]?.text ?? log.action}
              </Tag>
            </Descriptions.Item>
            {log.docVersion > 0 && (
              <Descriptions.Item label="文档版本">
                v{log.docVersion}
              </Descriptions.Item>
            )}
            <Descriptions.Item label="指导内容">
              <Paragraph style={{ marginBottom: 0, whiteSpace: 'pre-wrap' }}>
                {log.comment || '无'}
              </Paragraph>
            </Descriptions.Item>
          </Descriptions>

          {log.fileUrl && (
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                }}
              >
                <Space>
                  <FileTextOutlined style={{ color: '#409eff' }} />
                  <span style={{ fontWeight: 500 }}>
                    {log.fileName || '附件'}
                  </span>
                </Space>
                <Button
                  icon={<DownloadOutlined />}
                  size="small"
                  onClick={() =>
                    window.open(
                      buildDownloadUrl(log.fileUrl!),
                      '_blank',
                    )
                  }
                >
                  下载
                </Button>
              </div>
              <InlineDocumentViewer
                fileUrl={log.fileUrl}
                fileName={log.fileName}
                height="calc(100vh - 280px)"
              />
            </div>
          )}
        </Space>
      )}
    </Drawer>
  );
};

export default GuidanceLogDrawer;
