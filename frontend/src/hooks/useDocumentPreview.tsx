import { useCallback, useState } from 'react';
import DocumentViewer from '@/components/DocumentViewer';

interface PreviewState {
  open: boolean;
  fileUrl?: string;
  fileName?: string;
}

/**
 * 文档在线预览 Hook
 * <p>
 * 统一管理 DocumentViewer 弹窗状态，提供 openPreview / closePreview 方法，
 * 以及可直接渲染的 <DocumentViewer /> 元素。
 * </p>
 *
 * @example
 * const { previewState, openPreview, closePreview, viewer } = useDocumentPreview();
 * <Button onClick={() => openPreview(file.fileUrl, file.fileName)}>预览</Button>
 * {viewer}
 */
export function useDocumentPreview() {
  const [previewState, setPreviewState] = useState<PreviewState>({
    open: false,
  });

  const openPreview = useCallback(
    (fileUrl?: string, fileName?: string) => {
      if (!fileUrl) {
        return;
      }
      setPreviewState({ open: true, fileUrl, fileName });
    },
    [],
  );

  const closePreview = useCallback(() => {
    setPreviewState((prev) => ({ ...prev, open: false }));
  }, []);

  const viewer = (
    <DocumentViewer
      open={previewState.open}
      fileUrl={previewState.fileUrl}
      fileName={previewState.fileName}
      onClose={closePreview}
    />
  );

  return { previewState, openPreview, closePreview, viewer };
}

export default useDocumentPreview;
