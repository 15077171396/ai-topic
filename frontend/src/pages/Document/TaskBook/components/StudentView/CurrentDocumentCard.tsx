import { Button, Collapse, Popconfirm, Space, Tag } from 'antd';
import {
  CheckCircleOutlined,
  DownloadOutlined,
  EditOutlined,
  FileWordOutlined,
} from '@ant-design/icons';
import Access from '@/components/Access';
import InlineDocumentViewer from '@/components/InlineDocumentViewer';
import type { DocumentVO } from '@/types/document';
import { buildDownloadUrl, formatFileSize } from '../shared/utils';

export interface CurrentDocumentCardProps {
  taskBook: DocumentVO;
  canConfirm: boolean;
  canModify: boolean;
  statusHint: string;
  confirmLoading: boolean;
  onConfirm: () => void;
  onModify: () => void;
}

const CurrentDocumentCard: React.FC<CurrentDocumentCardProps> = ({
  taskBook,
  canConfirm,
  canModify,
  statusHint,
  confirmLoading,
  onConfirm,
  onModify,
}) => {
  return (
    <div data-doc-collapse>
      <style>{`
        [data-doc-collapse] .ant-collapse-header {
          background: #fff;
        }
        [data-doc-collapse] .ant-collapse-header:hover {
          background: #f5f7fa;
        }
      `}</style>
      <Collapse
        defaultActiveKey={['doc']}
        items={[
          {
            key: 'doc',
            label: (
              <Space>
                <FileWordOutlined style={{ color: '#409eff' }} />
                <span style={{ fontSize: 15, fontWeight: 500 }}>
                  当前任务书（V{taskBook.docVersion}）
                </span>
              </Space>
            ),
            extra: <Tag color="success">当前版本</Tag>,
            children: (
              <>
                {/* File Bar */}
                {taskBook.fileUrl && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 14px',
                      background: '#fafafa',
                      border: '1px solid #f0f0f0',
                      borderRadius: 6,
                      marginBottom: 14,
                    }}
                  >
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 6,
                        background: '#409eff',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 14,
                        flexShrink: 0,
                      }}
                    >
                      <FileWordOutlined />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, color: '#303133' }}>
                        {taskBook.fileName || '任务书文件'}
                      </div>
                      <div style={{ fontSize: 12, color: '#909399' }}>
                        {formatFileSize(taskBook.fileSize)}
                      </div>
                    </div>
                  </div>
                )}

                {/* Document Preview - 直接加载附件预览 */}
                <InlineDocumentViewer
                  fileUrl={taskBook.fileUrl}
                  fileName={taskBook.fileName}
                  height="calc(100vh - 320px)"
                  style={{ marginBottom: 14, minHeight: 400 }}
                />

                {/* Action Buttons */}
                <Space wrap>
                  {canConfirm && (
                    <Popconfirm
                      title="确认签收该任务书？"
                      onConfirm={onConfirm}
                    >
                      <Button
                        type="primary"
                        icon={<CheckCircleOutlined />}
                        loading={confirmLoading}
                      >
                        确认签收
                      </Button>
                    </Popconfirm>
                  )}
                  {canModify && (
                    <Access access="document:taskbook:studentModify">
                      <Button
                        type="primary"
                        icon={<EditOutlined />}
                        onClick={onModify}
                      >
                        修改上传
                      </Button>
                    </Access>
                  )}
                  {taskBook.fileUrl && (
                    <Button
                      icon={<DownloadOutlined />}
                      onClick={() => {
                        window.open(
                          buildDownloadUrl(taskBook.fileUrl),
                          '_blank',
                        );
                      }}
                    >
                      下载
                    </Button>
                  )}
                </Space>
                {statusHint && (
                  <div style={{ marginTop: 8, color: '#999', fontSize: 12 }}>
                    {statusHint}
                  </div>
                )}
              </>
            ),
          },
        ]}
      />
    </div>
  );
};

export default CurrentDocumentCard;
