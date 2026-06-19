import { useEffect, useRef, useState } from 'react';
import { Modal, Spin } from 'antd';
import { createViewer, type ViewerInstance, type FileSource } from 'jit-viewer';
import 'jit-viewer/style.css';
import { TOKEN_STORAGE_KEY } from '@/utils/request';

/** 构造文件下载/预览 URL（与各页面 buildDownloadUrl 保持一致） */
const buildFileUrl = (fileUrl: string): string =>
  fileUrl.startsWith('http') ? fileUrl : `/api/files/${fileUrl}`;

/** 从 localStorage 读取 satoken（与 request.ts 拦截器保持一致） */
function getToken(): string | null {
  try {
    const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.state?.token || null;
  } catch {
    return null;
  }
}

/**
 * 构造 jit-viewer 的 FileSource
 * 利用官方 API 的 { url, headers } 对象形式注入 satoken 鉴权头，
 * 无需手动 axios 拉取 Blob，由 jit-viewer 内部处理下载。
 */
function buildFileSource(fileUrl: string): FileSource {
  const url = buildFileUrl(fileUrl);
  const token = getToken();
  if (!token) {
    return url;
  }
  return {
    url,
    headers: { satoken: token },
    method: 'GET',
  };
}

export interface DocumentViewerProps {
  /** 是否显示 */
  open: boolean;
  /** 文件 URL（后端 fileUrl 字段，自动拼接 /api/files 前缀） */
  fileUrl?: string;
  /** 文件名（用于类型识别与展示） */
  fileName?: string;
  /** 关闭回调 */
  onClose: () => void;
}

/**
 * 文档在线预览弹窗
 * 基于 jit-viewer 渲染 PDF/Word/Excel/PPT 等多种格式。
 * 通过 FileSource 的 { url, headers } 形式注入 satoken 鉴权头，
 * 由 jit-viewer 内部完成文件下载与渲染。
 */
const DocumentViewer: React.FC<DocumentViewerProps> = ({
  open,
  fileUrl,
  fileName,
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<ViewerInstance | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 打开时创建实例、挂载并加载文件
  useEffect(() => {
    if (!open || !fileUrl) {
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);

    const init = async () => {
      try {
        if (!containerRef.current) {
          return;
        }
        // 销毁旧实例
        viewerRef.current?.destroy();
        viewerRef.current = null;

        // 创建实例并挂载
        const instance = createViewer({
          target: containerRef.current,
          theme: 'light',
          toolbar: true,
          locale: 'zh-CN',
          width: '100%',
          height: '100%',
          onError: (err: Error) => {
            console.error('[DocumentViewer] 渲染失败:', err);
            if (!cancelled) setError(err.message || '文件渲染失败');
          },
        });
        viewerRef.current = instance;
        await instance.mount();
        if (cancelled) return;

        // 通过 FileSource 对象形式注入鉴权头
        await instance.setFile(
          buildFileSource(fileUrl),
          fileName || '预览文件',
        );
        if (!cancelled) setLoading(false);
      } catch (e) {
        if (cancelled) return;
        const msg = e instanceof Error ? e.message : '文件加载失败';
        console.error('[DocumentViewer] 加载失败:', e);
        setError(msg);
        setLoading(false);
      }
    };

    void init();

    return () => {
      cancelled = true;
      viewerRef.current?.destroy();
      viewerRef.current = null;
    };
  }, [open, fileUrl, fileName]);

  // 关闭时清理
  const handleClose = () => {
    viewerRef.current?.destroy();
    viewerRef.current = null;
    setError(null);
    setLoading(false);
    onClose();
  };

  return (
    <Modal
      title={`文件预览${fileName ? ` - ${fileName}` : ''}`}
      open={open}
      onCancel={handleClose}
      footer={null}
      width="90%"
      style={{ top: 20 }}
      styles={{ body: { height: '80vh', padding: 0, overflow: 'hidden' } }}
      destroyOnClose
    >
      {loading && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <Spin size="large" />
          <span style={{ color: '#909399' }}>正在加载文件...</span>
        </div>
      )}
      {error && !loading && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            flexDirection: 'column',
            gap: 12,
            color: '#f56c6c',
          }}
        >
          <span>文件预览失败：{error}</span>
          <a
            href={fileUrl ? buildFileUrl(fileUrl) : '#'}
            target="_blank"
            rel="noreferrer"
          >
            点击下载查看
          </a>
        </div>
      )}
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: '100%',
          display: loading || error ? 'none' : 'block',
        }}
      />
    </Modal>
  );
};

export default DocumentViewer;
