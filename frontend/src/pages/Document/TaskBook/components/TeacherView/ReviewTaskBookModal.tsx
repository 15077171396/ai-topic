import { ModalForm, ProFormSelect, ProFormTextArea } from '@ant-design/pro-components';
import type { DocumentPageVO } from '@/types/document';

interface ReviewTaskBookModalProps {
  open: boolean;
  record: DocumentPageVO | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: { documentId: number; approved: boolean; comment?: string }) => Promise<boolean>;
}

const ReviewTaskBookModal: React.FC<ReviewTaskBookModalProps> = ({
  open,
  record,
  onOpenChange,
  onSubmit,
}) => {
  return (
    <ModalForm
      title="审核任务书"
      width={520}
      open={open}
      onOpenChange={(open) => {
        onOpenChange(open);
      }}
      modalProps={{ destroyOnClose: true }}
      onFinish={async (values) => {
        if (!record) return false;
        return await onSubmit({
          documentId: record.id,
          approved: values.approved === true,
          comment: values.comment,
        });
      }}
      initialValues={{ approved: true }}
    >
      <ProFormSelect
        name="approved"
        label="审核结果"
        options={[
          { label: '通过', value: true },
          { label: '退回修改', value: false },
        ]}
        rules={[{ required: true, message: '请选择审核结果' }]}
      />
      <ProFormTextArea
        name="comment"
        label="审核意见"
        placeholder="退回时必填，通过时选填"
        fieldProps={{
          autoSize: { minRows: 3, maxRows: 6 },
          maxLength: 500,
          showCount: true,
        }}
      />
    </ModalForm>
  );
};

export default ReviewTaskBookModal;
