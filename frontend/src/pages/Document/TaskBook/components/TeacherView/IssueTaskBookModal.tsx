import { ModalForm, ProFormSelect, ProFormTextArea } from '@ant-design/pro-components';
import { Upload } from 'antd';
import { InboxOutlined } from '@ant-design/icons';
import { useUploadProps } from '../shared/useUploadProps';

interface IssueTaskBookModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  studentOptions: { label: string; value: number }[];
  onSubmit: (data: { studentId: number; content: string; file?: File }) => Promise<boolean>;
}

const IssueTaskBookModal: React.FC<IssueTaskBookModalProps> = ({
  open,
  onOpenChange,
  studentOptions,
  onSubmit,
}) => {
  const { uploadProps, fileList, resetFileList } = useUploadProps();

  return (
    <ModalForm
      title="下达任务书"
      width={640}
      open={open}
      onOpenChange={(open) => {
        onOpenChange(open);
        if (!open) resetFileList();
      }}
      modalProps={{ destroyOnClose: true }}
      onFinish={async (values) => {
        const file = fileList[0]?.originFileObj;
        const success = await onSubmit({
          studentId: values.studentId,
          content: values.content,
          file,
        });
        if (success) {
          resetFileList();
          return true;
        }
        return false;
      }}
    >
      <ProFormSelect
        name="studentId"
        label="选择学生"
        options={studentOptions}
        rules={[{ required: true, message: '请选择学生' }]}
        placeholder="请选择学生"
      />
      <ProFormTextArea
        name="content"
        label="任务书内容"
        rules={[{ required: true, message: '请输入任务书内容' }]}
        fieldProps={{
          autoSize: { minRows: 4, maxRows: 8 },
          maxLength: 2000,
          showCount: true,
        }}
      />
      <Upload.Dragger {...uploadProps}>
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">点击或拖拽文件到此区域上传</p>
        <p className="ant-upload-hint">支持 doc/docx/pdf 格式，单文件不超过 20MB（可选）</p>
      </Upload.Dragger>
    </ModalForm>
  );
};

export default IssueTaskBookModal;
