import { ModalForm, ProFormTextArea } from '@ant-design/pro-components';
import { Upload, message } from 'antd';
import { InboxOutlined } from '@ant-design/icons';
import { useUploadProps } from '../shared/useUploadProps';

export interface ModifyUploadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: { remark: string; file: File }) => Promise<boolean>;
}

const ModifyUploadModal: React.FC<ModifyUploadModalProps> = ({
  open,
  onOpenChange,
  onSubmit,
}) => {
  const { uploadProps, fileList, resetFileList } = useUploadProps();

  return (
    <ModalForm
      title="修改上传任务书"
      width={640}
      open={open}
      onOpenChange={(openVal) => {
        onOpenChange(openVal);
        if (!openVal) resetFileList();
      }}
      modalProps={{ destroyOnClose: true }}
      onFinish={async (values) => {
        const file = fileList[0]?.originFileObj;
        if (!file) {
          message.warning('请先选择文件');
          return false;
        }
        const success = await onSubmit({
          remark: values.modifyReason,
          file,
        });
        if (success) {
          resetFileList();
          return true;
        }
        return false;
      }}
    >
      <ProFormTextArea
        name="modifyReason"
        label="修改说明"
        placeholder="请简要说明本次修改内容，便于导师审核"
        fieldProps={{
          autoSize: { minRows: 3, maxRows: 6 },
          maxLength: 500,
          showCount: true,
        }}
      />
      <Upload.Dragger {...uploadProps}>
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">点击或拖拽文件到此区域上传</p>
        <p className="ant-upload-hint">支持 doc/docx/pdf 格式，单文件不超过 20MB</p>
      </Upload.Dragger>
    </ModalForm>
  );
};

export default ModifyUploadModal;
