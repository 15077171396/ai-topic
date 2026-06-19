import { Drawer, Spin, Space, Descriptions, Button, Typography } from 'antd';
import { EyeOutlined } from '@ant-design/icons';
import GuidanceLogTimeline from '@/components/GuidanceLogTimeline';
import {
  documentStatusValueEnum,
  type DocumentVO,
} from '@/types/document';
import { buildDownloadUrl } from '../shared/utils';

const { Paragraph } = Typography;

interface TaskBookDetailDrawerProps {
  open: boolean;
  detail: DocumentVO | null;
  loading: boolean;
  onClose: () => void;
  onPreview: (fileUrl: string, fileName?: string) => void;
}

const TaskBookDetailDrawer: React.FC<TaskBookDetailDrawerProps> = ({
  open,
  detail,
  loading,
  onClose,
  onPreview,
}) => {
  return (
    <Drawer
      title="任务书详情"
      width={720}
      open={open}
      onClose={onClose}
      destroyOnClose
    >
      {loading ? (
        <Spin />
      ) : detail ? (
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="学生姓名">
              {detail.studentName}
            </Descriptions.Item>
            <Descriptions.Item label="课题名称">
              {detail.topicTitle || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="版本号">
              v{detail.docVersion}
            </Descriptions.Item>
            <Descriptions.Item label="状态">
              {documentStatusValueEnum[
                detail.status as keyof typeof documentStatusValueEnum
              ]?.text ?? detail.status}
              {detail.status === 'SUBMITTED' && detail.lastModifiedBy && (
                <span style={{ color: '#999', marginLeft: 8 }}>
                  （{detail.lastModifiedBy === 'STUDENT' ? '学生修改上传，待审核' : '已下达，待学生确认'}）
                </span>
              )}
            </Descriptions.Item>
            <Descriptions.Item label="任务书内容">
              <Paragraph style={{ marginBottom: 0, whiteSpace: 'pre-wrap' }}>
                {detail.comment || '无'}
              </Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="附件">
              {detail.fileUrl ? (
                <Space>
                  <a
                    href={buildDownloadUrl(detail.fileUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {detail.fileName || '下载附件'}
                  </a>
                  <Button
                    type="link"
                    size="small"
                    icon={<EyeOutlined />}
                    onClick={() =>
                      onPreview(detail.fileUrl, detail.fileName)
                    }
                  >
                    在线预览
                  </Button>
                </Space>
              ) : (
                '无'
              )}
            </Descriptions.Item>
            <Descriptions.Item label="创建时间">
              {detail.createTime || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="提交时间">
              {detail.submitTime || '-'}
            </Descriptions.Item>
          </Descriptions>
          {detail.id > 0 && <GuidanceLogTimeline documentId={detail.id} />}
        </Space>
      ) : null}
    </Drawer>
  );
};

export default TaskBookDetailDrawer;
