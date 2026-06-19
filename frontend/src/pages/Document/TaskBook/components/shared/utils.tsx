import {
  CloseOutlined,
  DownloadOutlined,
  CheckCircleOutlined,
  UploadOutlined,
} from '@ant-design/icons';

// 构建文件下载 URL
export const buildDownloadUrl = (fileUrl: string): string =>
  fileUrl.startsWith('http') ? fileUrl : `/api/files/${fileUrl}`;

// 格式化文件大小
export const formatFileSize = (bytes: number): string => {
  if (!bytes) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

// 根据操作类型获取时间线节点图标
export const getActionIcon = (action: string) => {
  if (action.includes('RETURN') || action.includes('REJECT')) {
    return <CloseOutlined />;
  }
  if (action.includes('ISSUE') || action.includes('DOWNLOAD')) {
    return <DownloadOutlined />;
  }
  if (
    action.includes('PASS') ||
    action.includes('APPROVE') ||
    action.includes('CONFIRM') ||
    action.includes('FINALIZE')
  ) {
    return <CheckCircleOutlined />;
  }
  return <UploadOutlined />;
};
