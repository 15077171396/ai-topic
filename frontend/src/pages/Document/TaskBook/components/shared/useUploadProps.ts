import { useState } from 'react';
import { Upload, message, type UploadFile, type UploadProps } from 'antd';
import { MAX_FILE_SIZE, ALLOWED_EXTENSIONS } from './constants';

export interface UseUploadPropsResult {
  uploadProps: UploadProps;
  fileList: UploadFile[];
  setFileList: React.Dispatch<React.SetStateAction<UploadFile[]>>;
  resetFileList: () => void;
}

export const useUploadProps = (): UseUploadPropsResult => {
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const uploadProps: UploadProps = {
    fileList,
    maxCount: 1,
    beforeUpload: (file) => {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        message.error('仅支持 doc/docx/pdf 格式文件');
        return Upload.LIST_IGNORE;
      }
      if (file.size > MAX_FILE_SIZE) {
        message.error('文件大小不能超过 20MB');
        return Upload.LIST_IGNORE;
      }
      setFileList([
        {
          uid: file.uid,
          name: file.name,
          status: 'done' as const,
          originFileObj: file,
        },
      ]);
      return false;
    },
    onRemove: () => {
      setFileList([]);
    },
  };

  const resetFileList = () => setFileList([]);

  return { uploadProps, fileList, setFileList, resetFileList };
};
