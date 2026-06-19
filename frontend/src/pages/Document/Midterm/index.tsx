import { useRef, useState } from 'react';
import {
  ProTable,
  ModalForm,
  ProFormTextArea,
  ProFormSelect,
  type ActionType,
  type ProColumns,
} from '@ant-design/pro-components';
import {
  Button,
  Popconfirm,
  message,
  Descriptions,
  Empty,
  Card,
  Drawer,
  Spin,
  Space,
  Upload,
  Typography,
  Input,
  type UploadFile,
  type UploadProps,
} from 'antd';
import { PlusOutlined, InboxOutlined, EyeOutlined } from '@ant-design/icons';
import Access from '@/components/Access';
import GuidanceLogTimeline from '@/components/GuidanceLogTimeline';
import { useDocumentPreview } from '@/hooks/useDocumentPreview';
import {
  useMyDocument,
  useDocumentHistory,
  useDocumentDetail,
  useStudentUploadDocument,
  useCancelUpload,
  useIssueDocument,
  useWithdrawDocument,
  useReviewDocument,
  useUrgeSubmit,
  useMyStudents,
} from '@/hooks/useQueryHooks';
import { getDocumentPage } from '@/api/document';
import { useUserStore } from '@/stores/userStore';
import type {
  DocumentPageVO,
  DocumentHistory,
  DocumentCancelRequest,
  DocumentReviewRequest,
  DocumentUploadRequest,
  DocumentIssueRequest,
  UrgeRequest,
} from '@/types/document';
import { documentStatusValueEnum } from '@/types/document';

const { Paragraph } = Typography;
const { TextArea } = Input;

const DOC_TYPE = 'MIDTERM';
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
const ALLOWED_EXTENSIONS = ['doc', 'docx', 'pdf'];

/** 构造文件下载 URL */
const buildDownloadUrl = (fileUrl: string) =>
  fileUrl.startsWith('http') ? fileUrl : `/api/files/${fileUrl}`;

/** 校验文件 */
const validateFile = (f: File): boolean => {
  const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    message.error('文件格式不支持，仅允许 doc/docx/pdf');
    return false;
  }
  if (f.size > MAX_FILE_SIZE) {
    message.error('文件大小超过限制（20MB）');
    return false;
  }
  return true;
};

/** 历史版本表格列定义 */
const buildHistoryColumns = (
  onPreview?: (fileUrl: string, fileName?: string) => void,
): ProColumns<DocumentHistory>[] => [
  { title: '版本', dataIndex: 'docVersion', width: 80 },
  { title: '文件名', dataIndex: 'fileName', ellipsis: true },
  {
    title: '状态',
    dataIndex: 'status',
    valueType: 'select',
    valueEnum: documentStatusValueEnum,
    width: 100,
  },
  {
    title: '提交时间',
    dataIndex: 'submitTime',
    valueType: 'dateTime',
    width: 180,
  },
  {
    title: '操作',
    valueType: 'option',
    width: 120,
    render: (_, record) => [
      onPreview ? (
        <a
          key="preview"
          onClick={() => onPreview(record.fileUrl, record.fileName)}
        >
          预览
        </a>
      ) : null,
      <a
        key="download"
        href={buildDownloadUrl(record.fileUrl)}
        target="_blank"
        rel="noreferrer"
      >
        下载
      </a>,
    ].filter(Boolean),
  },
];

// ==================== 学生视图 ====================
const StudentView: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [remark, setRemark] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const { data: document, isLoading } = useMyDocument(DOC_TYPE);
  const { data: history, isLoading: historyLoading } = useDocumentHistory(
    document?.id ?? 0,
    !!document?.id,
  );
  const uploadMutation = useStudentUploadDocument();
  const cancelMutation = useCancelUpload();
  const { openPreview, viewer } = useDocumentPreview();

  const beforeUpload: UploadProps['beforeUpload'] = (f) => {
    if (!validateFile(f)) return Upload.LIST_IGNORE;
    setFile(f);
    setFileList([
      { uid: f.uid, name: f.name, status: 'done', size: f.size },
    ]);
    return false;
  };

  const resetFile = () => {
    setFile(null);
    setFileList([]);
  };

  const handleSubmit = async () => {
    if (!file) {
      message.warning('请先选择文件');
      return;
    }
    if (!document) {
      message.warning('暂无文档，请等待导师下发模板');
      return;
    }
    try {
      const data: DocumentUploadRequest = {
        documentId: document.id,
        remark: remark || undefined,
      };
      await uploadMutation.mutateAsync({ data, file });
      resetFile();
      setRemark('');
      message.success('上传成功');
    } catch {
      // 拦截器已处理错误
    }
  };

  const renderUploadControls = () => (
    <Space direction="vertical" style={{ width: '100%' }}>
      <TextArea
        value={remark}
        onChange={(e) => setRemark(e.target.value)}
        placeholder="修改说明（选填）"
        autoSize={{ minRows: 2, maxRows: 4 }}
        maxLength={200}
        showCount
      />
      <Upload.Dragger
        beforeUpload={beforeUpload}
        onRemove={resetFile}
        fileList={fileList}
        maxCount={1}
      >
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">点击或拖拽文件到此区域上传</p>
        <p className="ant-upload-hint">支持 doc/docx/pdf 格式，单文件不超过 20MB</p>
      </Upload.Dragger>
      <Access access="document:midterm:submit">
        <Button type="primary" onClick={handleSubmit} disabled={!file}>
          上传
        </Button>
      </Access>
    </Space>
  );

  if (isLoading) {
    return <Card loading />;
  }

  // 无文档：导师尚未下发模板，学生不可上传
  if (!document) {
    return (
      <Card title="我的中期报告">
        <Empty description="导师尚未下发中期报告模板，请等待" />
      </Card>
    );
  }

  const statusText =
    documentStatusValueEnum[
      document.status as keyof typeof documentStatusValueEnum
    ]?.text ?? document.status;
  const canSubmit =
    document.status === 'DRAFT' || document.status === 'RETURNED';
  const canCancel = document.status === 'SUBMITTED';

  const handleCancel = async (values: { reason?: string }) => {
    if (!document) return false;
    try {
      const data: DocumentCancelRequest = {
        documentId: document.id,
        reason: values.reason,
      };
      await cancelMutation.mutateAsync(data);
      message.success('撤回成功');
      return true;
    } catch {
      return false;
    }
  };

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Card title="我的中期报告">
        <Descriptions bordered column={2}>
          <Descriptions.Item label="状态">{statusText}</Descriptions.Item>
          <Descriptions.Item label="版本号">
            v{document.docVersion}
          </Descriptions.Item>
          <Descriptions.Item label="文件名" span={2}>
            {document.fileName ? (
              <Space>
                <a
                  href={buildDownloadUrl(document.fileUrl)}
                  target="_blank"
                  rel="noreferrer"
                >
                  {document.fileName}
                </a>
                <Button
                  type="link"
                  size="small"
                  icon={<EyeOutlined />}
                  onClick={() =>
                    openPreview(document.fileUrl, document.fileName)
                  }
                >
                  在线预览
                </Button>
              </Space>
            ) : (
              '-'
            )}
          </Descriptions.Item>
          <Descriptions.Item label="提交时间">
            {document.submitTime || '-'}
          </Descriptions.Item>
          <Descriptions.Item label="批阅时间">
            {document.approvalTime || '-'}
          </Descriptions.Item>
          <Descriptions.Item label="导师批阅意见" span={2}>
            <Paragraph style={{ marginBottom: 0 }}>
              {document.comment || '-'}
            </Paragraph>
          </Descriptions.Item>
        </Descriptions>
        {(canSubmit || canCancel) && (
          <div style={{ marginTop: 16 }}>
            {canSubmit && renderUploadControls()}
            {canCancel && (
              <Access access="document:midterm:submit">
                <Button onClick={() => setCancelOpen(true)}>撤回</Button>
              </Access>
            )}
          </div>
        )}
      </Card>

      <Card title="历史版本">
        <ProTable<DocumentHistory>
          rowKey="id"
          search={false}
          loading={historyLoading}
          dataSource={history ?? []}
          columns={buildHistoryColumns(openPreview)}
          toolBarRender={false}
          options={false}
          pagination={false}
        />
      </Card>

      {document.id > 0 && <GuidanceLogTimeline documentId={document.id} />}

      <ModalForm
        title="撤回中期报告"
        width={480}
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        modalProps={{ destroyOnClose: true }}
        onFinish={handleCancel}
      >
        <ProFormTextArea
          name="reason"
          label="撤回理由"
          placeholder="请输入撤回理由（选填）"
          fieldProps={{ maxLength: 200, showCount: true }}
        />
      </ModalForm>
      {viewer}
    </Space>
  );
};

// ==================== 教师视图 ====================
const TeacherView: React.FC = () => {
  const actionRef = useRef<ActionType>();
  const userId = useUserStore((s) => s.userId);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectRecord, setRejectRecord] = useState<DocumentPageVO | null>(
    null,
  );
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [selectedRows, setSelectedRows] = useState<DocumentPageVO[]>([]);
  const [issueOpen, setIssueOpen] = useState(false);
  const [issueFileList, setIssueFileList] = useState<UploadFile[]>([]);
  const reviewMutation = useReviewDocument();
  const urgeMutation = useUrgeSubmit();
  const issueMutation = useIssueDocument();
  const withdrawMutation = useWithdrawDocument();
  const { data: myStudents } = useMyStudents();
  const { openPreview, viewer } = useDocumentPreview();
  const { data: detail, isLoading: detailLoading } = useDocumentDetail(
    detailId ?? 0,
    detailOpen && detailId !== null,
  );
  const {
    data: detailHistory,
    isLoading: detailHistoryLoading,
  } = useDocumentHistory(
    detailId ?? 0,
    detailOpen && detailId !== null,
  );

  const studentOptions = (myStudents ?? []).map((s) => ({
    label: s.studentName,
    value: s.studentId,
  }));

  const issueUploadProps: UploadProps = {
    fileList: issueFileList,
    maxCount: 1,
    beforeUpload: (file) => {
      if (!validateFile(file)) return Upload.LIST_IGNORE;
      setIssueFileList([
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
      setIssueFileList([]);
    },
  };

  const columns: ProColumns<DocumentPageVO>[] = [
    { title: '学生姓名', dataIndex: 'studentName' },
    {
      title: '状态',
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: documentStatusValueEnum,
    },
    {
      title: '版本号',
      dataIndex: 'docVersion',
      hideInSearch: true,
      width: 80,
      render: (_, record) => `v${record.docVersion}`,
    },
    {
      title: '文件名',
      dataIndex: 'fileName',
      ellipsis: true,
      hideInSearch: true,
    },
    {
      title: '提交时间',
      dataIndex: 'submitTime',
      valueType: 'dateTime',
      hideInSearch: true,
    },
    {
      title: '批阅时间',
      dataIndex: 'approvalTime',
      valueType: 'dateTime',
      hideInSearch: true,
    },
    {
      title: '操作',
      valueType: 'option',
      fixed: 'right',
      width: 260,
      render: (_, record) => [
        <a
          key="detail"
          onClick={() => {
            setDetailId(record.id);
            setDetailOpen(true);
          }}
        >
          查看详情
        </a>,
        record.status === 'SUBMITTED' ? (
          <Access key="approve" access="document:midterm:review">
            <Popconfirm
              title="确认通过该中期报告？"
              onConfirm={async () => {
                try {
                  const data: DocumentReviewRequest = {
                    documentId: record.id,
                    approved: true,
                  };
                  await reviewMutation.mutateAsync(data);
                  message.success('已通过');
                  actionRef.current?.reload();
                } catch {
                  // 拦截器已处理错误
                }
              }}
            >
              <a>通过</a>
            </Popconfirm>
          </Access>
        ) : null,
        record.status === 'SUBMITTED' ? (
          <Access key="reject" access="document:midterm:review">
            <a
              onClick={() => {
                setRejectRecord(record);
                setRejectOpen(true);
              }}
            >
              退回
            </a>
          </Access>
        ) : null,
        record.status === 'DRAFT' ? (
          <Access key="withdraw" access="document:midterm:issue">
            <Popconfirm
              title="确认撤回该中期报告模板？"
              onConfirm={async () => {
                try {
                  await withdrawMutation.mutateAsync(record.id);
                  message.success('撤回成功');
                  actionRef.current?.reload();
                } catch {
                  // 拦截器已处理错误
                }
              }}
            >
              <a>撤回下发</a>
            </Popconfirm>
          </Access>
        ) : null,
      ].filter(Boolean),
    },
  ];

  const handleUrge = async () => {
    if (selectedRows.length === 0) {
      message.warning('请先勾选需要催交的学生');
      return;
    }
    const studentIds = selectedRows.map((r) => r.studentId);
    const data: UrgeRequest = {
      studentIds,
      type: DOC_TYPE,
    };
    try {
      await urgeMutation.mutateAsync(data);
      message.success('催交通知已发送');
      setSelectedRows([]);
      actionRef.current?.reload();
    } catch {
      // 拦截器已处理错误
    }
  };

  return (
    <>
      <ProTable<DocumentPageVO>
        headerTitle="中期报告批阅"
        actionRef={actionRef}
        rowKey="id"
        search={{ labelWidth: 80 }}
        scroll={{ x: 1200 }}
        rowSelection={{
          selectedRowKeys: selectedRows.map((r) => r.id),
          onChange: (_, rows) => setSelectedRows(rows),
          getCheckboxProps: (record) => ({
            disabled:
              record.status !== 'DRAFT' && record.status !== 'RETURNED',
          }),
        }}
        request={async (params) => {
          if (!userId) {
            return { data: [], success: true, total: 0 };
          }
          try {
            const res = await getDocumentPage({
              current: params.current,
              size: params.pageSize,
              teacherId: userId,
              type: DOC_TYPE,
              status: params.status,
            });
            return {
              data: res.records,
              success: true,
              total: res.total,
            };
          } catch {
            return { data: [], success: false, total: 0 };
          }
        }}
        columns={columns}
        toolBarRender={() => [
          <Access key="issue" access="document:midterm:issue">
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setIssueOpen(true)}
            >
              下发模板
            </Button>
          </Access>,
          <Access key="urge" access="document:urge">
            <Popconfirm
              title={`确认对 ${selectedRows.length} 名学生发起催交？`}
              disabled={selectedRows.length === 0}
              onConfirm={handleUrge}
            >
              <Button type="primary" disabled={selectedRows.length === 0}>
                一键催交
              </Button>
            </Popconfirm>
          </Access>,
        ]}
        form={{ syncToUrl: false }}
      />

      {/* 下发中期报告模板 */}
      <ModalForm
        title="下发中期报告模板"
        width={640}
        open={issueOpen}
        onOpenChange={(open) => {
          setIssueOpen(open);
          if (!open) setIssueFileList([]);
        }}
        modalProps={{ destroyOnClose: true }}
        onFinish={async (values) => {
          try {
            const data: DocumentIssueRequest = {
              studentId: values.studentId,
              type: DOC_TYPE,
              content: values.content,
            };
            const file = issueFileList[0]?.originFileObj;
            await issueMutation.mutateAsync({ data, file });
            message.success('下发成功');
            setIssueFileList([]);
            actionRef.current?.reload();
            return true;
          } catch {
            return false;
          }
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
          label="模板内容"
          placeholder="请输入中期报告模板内容/要求（选填）"
          fieldProps={{
            autoSize: { minRows: 4, maxRows: 8 },
            maxLength: 2000,
            showCount: true,
          }}
        />
        <Upload.Dragger {...issueUploadProps}>
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">点击或拖拽文件到此区域上传</p>
          <p className="ant-upload-hint">支持 doc/docx/pdf 格式，单文件不超过 20MB（可选）</p>
        </Upload.Dragger>
      </ModalForm>

      {/* 退回中期报告 */}
      <ModalForm
        title="退回中期报告"
        width={480}
        open={rejectOpen}
        onOpenChange={(open) => {
          setRejectOpen(open);
          if (!open) setRejectRecord(null);
        }}
        modalProps={{ destroyOnClose: true }}
        onFinish={async (values) => {
          if (!rejectRecord) return false;
          try {
            const data: DocumentReviewRequest = {
              documentId: rejectRecord.id,
              approved: false,
              comment: values.comment,
            };
            await reviewMutation.mutateAsync(data);
            message.success('已退回');
            actionRef.current?.reload();
            return true;
          } catch {
            return false;
          }
        }}
      >
        <ProFormTextArea
          name="comment"
          label="退回理由"
          placeholder="请输入退回理由"
          rules={[{ required: true, message: '请输入退回理由' }]}
          fieldProps={{ maxLength: 200, showCount: true }}
        />
      </ModalForm>

      {/* 详情 Drawer */}
      <Drawer
        title="中期报告详情"
        width={640}
        open={detailOpen}
        onClose={() => {
          setDetailOpen(false);
          setDetailId(null);
        }}
        destroyOnClose
      >
        {detailLoading ? (
          <Spin />
        ) : detail ? (
          <Space direction="vertical" style={{ width: '100%' }} size="large">
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="学生姓名">
                {detail.studentName}
              </Descriptions.Item>
              <Descriptions.Item label="课题名称">
                {detail.topicTitle || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                {documentStatusValueEnum[
                  detail.status as keyof typeof documentStatusValueEnum
                ]?.text ?? detail.status}
              </Descriptions.Item>
              <Descriptions.Item label="版本号">
                v{detail.docVersion}
              </Descriptions.Item>
              <Descriptions.Item label="文件名">
                {detail.fileName ? (
                  <Space>
                    <a
                      href={buildDownloadUrl(detail.fileUrl)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {detail.fileName}
                    </a>
                    <Button
                      type="link"
                      size="small"
                      icon={<EyeOutlined />}
                      onClick={() =>
                        openPreview(detail.fileUrl, detail.fileName)
                      }
                    >
                      在线预览
                    </Button>
                  </Space>
                ) : (
                  '-'
                )}
              </Descriptions.Item>
              <Descriptions.Item label="提交时间">
                {detail.submitTime || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="批阅时间">
                {detail.approvalTime || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="批阅意见">
                <Paragraph style={{ marginBottom: 0 }}>
                  {detail.comment || '-'}
                </Paragraph>
              </Descriptions.Item>
            </Descriptions>
            <ProTable<DocumentHistory>
              headerTitle="历史版本"
              rowKey="id"
              search={false}
              loading={detailHistoryLoading}
              dataSource={detailHistory ?? []}
              columns={buildHistoryColumns(openPreview)}
              toolBarRender={false}
              options={false}
              pagination={false}
            />
            {detail.id > 0 && <GuidanceLogTimeline documentId={detail.id} />}
          </Space>
        ) : null}
      </Drawer>
      {viewer}
    </>
  );
};

// ==================== 主组件 ====================
const Midterm: React.FC = () => {
  const roles = useUserStore((s) => s.roles);
  const isStudent = roles.includes('STUDENT');
  const isTeacher = roles.includes('ADVISOR');

  if (isStudent) {
    return <StudentView />;
  }
  if (isTeacher) {
    return <TeacherView />;
  }
  return <Empty description="暂无可用功能" />;
};

export default Midterm;
