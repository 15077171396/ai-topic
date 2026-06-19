import { useEffect, useRef, useState } from 'react';
import { Empty, Spin } from 'antd';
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

export interface InlineDocumentViewerProps {
  /** 文件 URL（后端 fileUrl 字段，自动拼接 /api/files 前缀） */
  fileUrl?: string;
  /** 文件名（用于类型识别与展示） */
  fileName?: string;
  /** 容器高度，默认 600。支持数字（px）或 CSS 字符串（如 'calc(100vh - 200px)'） */
  height?: number | string;
  /** 容器样式 */
  style?: React.CSSProperties;
}

/**
 * 内联文档预览组件
 * 基于 jit-viewer 直接在页面内渲染 PDF/Word/Excel/PPT 等多种格式。
 * 通过 FileSource 的 { url, headers } 形式注入 satoken 鉴权头，
 * 由 jit-viewer 内部完成文件下载与渲染。
 *
 * 响应式：通过 ResizeObserver 监听容器尺寸变化，调用 setOptions 触发内部重排，
 * 确保窗口缩放、抽屉开合等场景下预览内容自适应。
 *
 * 适用于需要直接在页面中展示文件内容的场景（如任务书预览区）。
 */
const InlineDocumentViewer: React.FC<InlineDocumentViewerProps> = ({
  fileUrl,
  fileName,
  height = 600,
  style,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<ViewerInstance | null>(null);
  const resizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 初始化 jit-viewer 实例并加载文件
  useEffect(() => {
    if (!fileUrl) {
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
            console.error('[InlineDocumentViewer] 渲染失败:', err);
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
        console.error('[InlineDocumentViewer] 加载失败:', e);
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
  }, [fileUrl, fileName]);

  // 响应式：监听容器尺寸变化，触发 jit-viewer 内部重排
  useEffect(() => {
    if (!wrapperRef.current) return;
    const wrapper = wrapperRef.current;

    const handleResize = () => {
      // 防抖：避免频繁触发
      if (resizeTimerRef.current) {
        clearTimeout(resizeTimerRef.current);
      }
      resizeTimerRef.current = setTimeout(() => {
        if (viewerRef.current) {
          // 通过 setOptions 触发 jit-viewer 重新计算布局
          viewerRef.current.setOptions({ width: '100%', height: '100%' });
        }
      }, 200);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(wrapper);

    // 窗口缩放也触发
    window.addEventListener('resize', handleResize);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      if (resizeTimerRef.current) {
        clearTimeout(resizeTimerRef.current);
      }
    };
  }, []);

  if (!fileUrl) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height,
          border: '1px solid #e4e7ed',
          borderRadius: 6,
          background: '#fafafa',
          ...style,
        }}
      >
        <Empty description="暂无可预览文件" />
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      data-jv-container
      style={{
        position: 'relative',
        border: '1px solid #e4e7ed',
        borderRadius: 6,
        background: 'white',
        overflow: 'hidden',
        height,
        ...style,
      }}
    >
      {/* 响应式覆盖：强制 jit-viewer 内部文档页面适配容器宽度，消除横向滚动条 */}
      <style>{`
        [data-jv-container] .jv-file-render--docx { padding: 10px !important; }
        [data-jv-container] .vue-office-docx .docx-wrapper { padding: 0 !important; }
        [data-jv-container] .vue-office-docx .docx-wrapper > section.docx {
          width: 100% !important;
          max-width: 100% !important;
          padding: 20px !important;
          box-sizing: border-box !important;
        }
        [data-jv-container] .jv-file-render--pptx .pptx-wrapper { padding: 10px !important; }
        [data-jv-container] .jv-file-render--pptx .pptx-slide { max-width: 100% !important; }
        [data-jv-container] .jv-pdf-scroll { padding: 10px 0 !important; }
        [data-jv-container] .jv-pdf-page-wrapper { max-width: calc(100% - 24px) !important; }
        [data-jv-container] .jv-pdf-canvas { max-width: 100% !important; height: auto !important; }
      `}</style>
      {loading && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column',
            gap: 12,
            background: 'rgba(255, 255, 255, 0.8)',
            zIndex: 1,
          }}
        >
          <Spin size="large" />
          <span style={{ color: '#909399' }}>正在加载文件...</span>
        </div>
      )}
      {error && !loading && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column',
            gap: 12,
            color: '#f56c6c',
            zIndex: 1,
          }}
        >
          <span>文件预览失败：{error}</span>
          <a
            href={buildFileUrl(fileUrl)}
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
    </div>
  );
};

export default InlineDocumentViewer;
