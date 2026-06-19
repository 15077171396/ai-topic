import { useState } from 'react';
import { message } from 'antd';
import {
  useDocumentPage,
  useDocumentDetail,
  useIssueDocument,
  useWithdrawDocument,
  useReviewDocument,
  useMyStudents,
} from '@/hooks/useQueryHooks';
import { useDocumentPreview } from '@/hooks/useDocumentPreview';
import { useUserStore } from '@/stores/userStore';
import {
  type DocumentPageVO,
  type DocumentIssueRequest,
  type DocumentReviewRequest,
} from '@/types/document';
import StudentDocumentTable from './StudentDocumentTable';
import IssueTaskBookModal from './IssueTaskBookModal';
import ReviewTaskBookModal from './ReviewTaskBookModal';
import TaskBookDetailDrawer from './TaskBookDetailDrawer';

const TeacherView: React.FC = () => {
  const userId = useUserStore((s) => s.userId);
  const [current, setCurrent] = useState(1);
  const [size, setSize] = useState(10);
  const [issueOpen, setIssueOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewRecord, setReviewRecord] = useState<DocumentPageVO | null>(null);

  const { data: pageData, isLoading } = useDocumentPage({
    current,
    size,
    teacherId: userId ?? undefined,
    type: 'TASK_BOOK',
  });
  const { data: myStudents } = useMyStudents();
  const { data: detail, isLoading: detailLoading } = useDocumentDetail(
    detailId ?? 0,
    detailOpen && detailId !== null,
  );
  const issueMutation = useIssueDocument();
  const withdrawMutation = useWithdrawDocument();
  const reviewMutation = useReviewDocument();
  const { openPreview, viewer } = useDocumentPreview();

  const studentOptions = (myStudents ?? []).map((s) => ({
    label: s.studentName,
    value: s.studentId,
  }));

  const handleIssueSubmit = async (data: {
    studentId: number;
    content: string;
    file?: File;
  }): Promise<boolean> => {
    try {
      const issueData: DocumentIssueRequest = {
        studentId: data.studentId,
        type: 'TASK_BOOK',
        content: data.content,
      };
      await issueMutation.mutateAsync({ data: issueData, file: data.file });
      message.success('下达成功');
      setCurrent(1);
      return true;
    } catch {
      return false;
    }
  };

  const handleWithdraw = async (record: DocumentPageVO) => {
    try {
      await withdrawMutation.mutateAsync(record.id);
      message.success('撤回成功');
    } catch {
      // 拦截器已处理错误
    }
  };

  const handleReviewSubmit = async (data: {
    documentId: number;
    approved: boolean;
    comment?: string;
  }): Promise<boolean> => {
    try {
      const reviewData: DocumentReviewRequest = {
        documentId: data.documentId,
        approved: data.approved,
        comment: data.comment,
      };
      await reviewMutation.mutateAsync(reviewData);
      message.success(data.approved ? '已通过' : '已退回');
      return true;
    } catch {
      return false;
    }
  };

  return (
    <>
      <StudentDocumentTable
        dataSource={pageData?.records ?? []}
        loading={isLoading}
        current={current}
        size={size}
        total={pageData?.total ?? 0}
        onPageChange={(page, pageSize) => {
          setCurrent(page);
          setSize(pageSize);
        }}
        onIssue={() => setIssueOpen(true)}
        onDetail={(record) => {
          setDetailId(record.id);
          setDetailOpen(true);
        }}
        onReview={(record) => {
          setReviewRecord(record);
          setReviewOpen(true);
        }}
        onWithdraw={handleWithdraw}
      />

      <IssueTaskBookModal
        open={issueOpen}
        onOpenChange={setIssueOpen}
        studentOptions={studentOptions}
        onSubmit={handleIssueSubmit}
      />

      <ReviewTaskBookModal
        open={reviewOpen}
        record={reviewRecord}
        onOpenChange={(open) => {
          setReviewOpen(open);
          if (!open) setReviewRecord(null);
        }}
        onSubmit={handleReviewSubmit}
      />

      <TaskBookDetailDrawer
        open={detailOpen}
        detail={detail ?? null}
        loading={detailLoading}
        onClose={() => {
          setDetailOpen(false);
          setDetailId(null);
        }}
        onPreview={openPreview}
      />
      {viewer}
    </>
  );
};

export default TeacherView;
