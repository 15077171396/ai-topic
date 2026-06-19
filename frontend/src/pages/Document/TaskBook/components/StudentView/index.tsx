import { useMemo, useState } from 'react';
import { Card, Col, Empty, Row, Space, message } from 'antd';
import {
  useMyDocument,
  useGuidanceLog,
  useConfirmTaskBook,
  useStudentUploadDocument,
} from '@/hooks/useQueryHooks';
import { useUserStore } from '@/stores/userStore';
import {
  documentStatusValueEnum,
  type DocumentUploadRequest,
  type TaskBookConfirmRequest,
  type GuidanceLogVO,
} from '@/types/document';
import DocumentHeader from './DocumentHeader';
import CurrentDocumentCard from './CurrentDocumentCard';
import GuidanceLogList from './GuidanceLogList';
import AIAnalysisCard from './AIAnalysisCard';
import AIWritingAssistant from './AIWritingAssistant';
import ModifyUploadModal from './ModifyUploadModal';
import GuidanceLogDrawer from './GuidanceLogDrawer';

const LOG_PAGE_SIZE = 5;

const StudentView: React.FC = () => {
  const { data: taskBook, isLoading } = useMyDocument('TASK_BOOK');
  const { data: guidanceLogs } = useGuidanceLog(
    taskBook?.id ?? 0,
    !!taskBook?.id,
  );
  const confirmMutation = useConfirmTaskBook();
  const uploadMutation = useStudentUploadDocument();
  const [modifyOpen, setModifyOpen] = useState(false);
  const [logFilter, setLogFilter] = useState<string>('ALL');
  const [logDetail, setLogDetail] = useState<GuidanceLogVO | null>(null);
  const [logPage, setLogPage] = useState(1);

  const majorName = useUserStore((s) => s.majorName);
  const deptName = useUserStore((s) => s.deptName);

  // 计算进度步骤
  const { currentStep, stepsData } = useMemo(() => {
    if (!taskBook) {
      return {
        currentStep: 0,
        stepsData: [
          { title: '已下发', description: '待导师下发' },
          { title: '已签收', description: '待签收' },
          { title: '已提交', description: '待提交' },
          { title: '审核通过', description: '待完成' },
        ],
      };
    }
    const steps = [
      { title: '已下发', description: '导师已下发' },
      { title: '已签收', description: '学生已签收' },
      { title: '已提交', description: '学生已提交' },
      { title: '审核通过', description: '导师已通过' },
    ];
    let step = 0;
    // 任务书已下发（存在即表示已下发）
    if (taskBook.createTime) step = 1;
    // 学生已签收或学生已上传过（版本号>1 或 lastModifiedBy=STUDENT）
    if (
      taskBook.status === 'APPROVED' ||
      taskBook.docVersion > 1 ||
      taskBook.lastModifiedBy === 'STUDENT'
    ) {
      step = 2;
    }
    // 导师审核通过
    if (taskBook.status === 'APPROVED') {
      step = 4;
    }
    // 被退回，回到提交步骤
    if (taskBook.status === 'RETURNED') {
      step = 2;
    }
    return { currentStep: step, stepsData: steps };
  }, [taskBook]);

  // 过滤指导日志
  const filteredLogs = useMemo(() => {
    if (!guidanceLogs) return [];
    let result = guidanceLogs;
    if (logFilter === 'SUBMIT') {
      result = result.filter(
        (log) =>
          log.action.includes('UPLOAD') ||
          log.action.includes('MODIFY') ||
          log.action.includes('SUBMIT'),
      );
    } else if (logFilter === 'PASS') {
      result = result.filter(
        (log) =>
          log.action.includes('PASS') ||
          log.action.includes('APPROVE') ||
          log.action.includes('CONFIRM') ||
          log.action.includes('FINALIZE'),
      );
    } else if (logFilter === 'REJECT') {
      result = result.filter(
        (log) =>
          log.action.includes('RETURN') || log.action.includes('REJECT'),
      );
    } else if (logFilter === 'ISSUE') {
      result = result.filter(
        (log) => log.action.includes('ISSUE') || log.action.includes('DOWNLOAD'),
      );
    }
    // 按创建时间倒序：新的在前，旧的在后
    return [...result].sort((a, b) => {
      const ta = a.createTime ? new Date(a.createTime).getTime() : 0;
      const tb = b.createTime ? new Date(b.createTime).getTime() : 0;
      return tb - ta;
    });
  }, [guidanceLogs, logFilter]);

  // 当前页的日志（分页）
  const paginatedLogs = useMemo(() => {
    const start = (logPage - 1) * LOG_PAGE_SIZE;
    return filteredLogs.slice(start, start + LOG_PAGE_SIZE);
  }, [filteredLogs, logPage]);

  if (isLoading) {
    return <Card loading />;
  }

  if (!taskBook) {
    return (
      <Card>
        <Empty description="暂无任务书" />
      </Card>
    );
  }

  const statusInfo =
    documentStatusValueEnum[
      taskBook.status as keyof typeof documentStatusValueEnum
    ];

  // 学生可修改上传：导师已下达待确认（SUBMITTED + lastModifiedBy=TEACHER）或被导师退回（RETURNED）
  const canModify =
    (taskBook.status === 'SUBMITTED' &&
      taskBook.lastModifiedBy === 'TEACHER') ||
    taskBook.status === 'RETURNED';
  // 学生可签收：导师已下达待确认（SUBMITTED + lastModifiedBy=TEACHER）
  const canConfirm =
    taskBook.status === 'SUBMITTED' && taskBook.lastModifiedBy === 'TEACHER';
  // 状态提示文案
  const statusHint =
    taskBook.status === 'SUBMITTED' && taskBook.lastModifiedBy === 'STUDENT'
      ? '（已提交修改，等待导师审核）'
      : taskBook.status === 'SUBMITTED' && taskBook.lastModifiedBy === 'TEACHER'
      ? '（导师已下达，请确认签收或修改后上传）'
      : taskBook.status === 'RETURNED'
      ? '（导师已退回，请修改后重新上传）'
      : '';

  const handleConfirm = async () => {
    try {
      const data: TaskBookConfirmRequest = { documentId: taskBook.id };
      await confirmMutation.mutateAsync(data);
      message.success('签收成功');
    } catch {
      // 拦截器已处理错误
    }
  };

  const handleModifySubmit = async (data: {
    remark: string;
    file: File;
  }): Promise<boolean> => {
    try {
      const uploadData: DocumentUploadRequest = {
        documentId: taskBook.id,
        remark: data.remark,
      };
      await uploadMutation.mutateAsync({ data: uploadData, file: data.file });
      message.success('修改上传成功，等待导师审核');
      return true;
    } catch {
      return false;
    }
  };

  const handleFilterChange = (value: string) => {
    setLogFilter(value);
    setLogPage(1);
  };

  const handlePageChange = (page: number) => setLogPage(page);

  const handleViewDetail = (log: GuidanceLogVO) => setLogDetail(log);

  const handleModify = () => setModifyOpen(true);

  const handleDrawerClose = () => setLogDetail(null);

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      {/* Document Info & Progress Steps */}
      <DocumentHeader
        taskBook={taskBook}
        statusInfo={statusInfo}
        currentStep={currentStep}
        stepsData={stepsData}
        majorName={majorName}
        deptName={deptName}
      />

      {/* Content Grid */}
      <Row gutter={14}>
        {/* Left Column */}
        <Col xs={24} xl={16}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            {/* Current Document Card */}
            <CurrentDocumentCard
              taskBook={taskBook}
              canConfirm={canConfirm}
              canModify={canModify}
              statusHint={statusHint}
              confirmLoading={confirmMutation.isPending}
              onConfirm={handleConfirm}
              onModify={handleModify}
            />

            {/* Timeline Section */}
            <GuidanceLogList
              filteredLogs={filteredLogs}
              paginatedLogs={paginatedLogs}
              logFilter={logFilter}
              logPage={logPage}
              pageSize={LOG_PAGE_SIZE}
              onFilterChange={handleFilterChange}
              onPageChange={handlePageChange}
              onViewDetail={handleViewDetail}
            />
          </Space>
        </Col>

        {/* Right Sidebar */}
        <Col xs={24} xl={8}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            {/* AI Analysis Card */}
            <AIAnalysisCard />

            {/* AI Writing Assistant */}
            <AIWritingAssistant />
          </Space>
        </Col>
      </Row>

      {/* 修改上传任务书 */}
      <ModifyUploadModal
        open={modifyOpen}
        onOpenChange={setModifyOpen}
        onSubmit={handleModifySubmit}
      />

      {/* 指导详情抽屉 */}
      <GuidanceLogDrawer log={logDetail} onClose={handleDrawerClose} />
    </Space>
  );
};

export default StudentView;
