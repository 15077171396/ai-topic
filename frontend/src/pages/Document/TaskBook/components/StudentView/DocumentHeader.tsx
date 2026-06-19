import { Card, Steps, Tag, Typography } from 'antd';
import type { DocumentVO } from '@/types/document';

export interface DocumentHeaderProps {
  taskBook: DocumentVO;
  statusInfo: { text: string; status: string } | undefined;
  currentStep: number;
  stepsData: { title: string; description: string }[];
  majorName?: string;
  deptName?: string;
}

const DocumentHeader: React.FC<DocumentHeaderProps> = ({
  taskBook,
  statusInfo,
  currentStep,
  stepsData,
  majorName,
  deptName,
}) => {
  return (
    <Card bodyStyle={{ padding: '20px 32px' }}>
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            {taskBook.topicTitle || '任务书'}
          </Typography.Title>
          <Tag color="blue">任务书</Tag>
          {statusInfo && (
            <Tag
              color={
                taskBook.status === 'APPROVED'
                  ? 'success'
                  : taskBook.status === 'RETURNED'
                  ? 'error'
                  : 'processing'
              }
            >
              {statusInfo.text}
            </Tag>
          )}
        </div>
        <div style={{ display: 'flex', gap: 20, fontSize: 13, color: '#909399', flexWrap: 'wrap' }}>
          <span>指导教师：{taskBook.teacherName || '-'}</span>
          {majorName && <span>专业：{majorName}</span>}
          {deptName && <span>院系：{deptName}</span>}
          <span>版本：v{taskBook.docVersion}</span>
          <span style={{ marginLeft: 'auto' }}>
            更新时间：{taskBook.updateTime || taskBook.createTime || '-'}
          </span>
        </div>
      </div>
      <Steps
        current={currentStep}
        size="default"
        items={stepsData.map((step, idx) => ({
          title: step.title,
          description: step.description,
          status:
            idx < currentStep
              ? 'finish'
              : idx === currentStep
              ? 'process'
              : 'wait',
        }))}
      />
    </Card>
  );
};

export default DocumentHeader;
