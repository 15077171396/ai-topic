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
  Upload,
  List,
  Space,
  Alert,
  Tag,
  Form,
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
  useApplyUnlock,
  useReviewDocument,
  useFinalizeDocument,
  useApproveUnlock,
  useForceUnlock,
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
  UnlockApplyRequest,
  UnlockApproveRequest,
  ForceUnlockRequest,
  UrgeRequest,
} from '@/types/document';
import { documentStatusValueEnum } from '@/types/document';

const DOC_TYPE = 'FINAL';
const ALLOWED_EXTS = ['.doc', '.docx', '.pdf'];
const MAX_SIZE = 20 * 1024 * 1024;

const statusColorMap: Record<string, string> = {
  DRAFT: 'default',
  SUBMITTED: 'processing',
  APPROVED: 'success',
  RETURNED: 'warning',
  FINALIZED: 'success',
  UNLOCKED: 'processing',
};

const lockedValueEnum = {
  1: { text: '已锁定', status: 'Warning' },
  0: { text: '未锁定', status: 'Default' },
};

const buildDownloadUrl = (fileUrl: string) =>
  fileUrl.startsWith('http') ? fileUrl : `/api/files/${fileUrl}`;

const formatFileSize = (bytes: number): string => {
  if (!bytes) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

const validateDocFile = (f: File): boolean => {
  const ext = f.name.substring(f.name.lastIndexOf('.')).toLowerCase();
  if (!ALLOWED_EXTS.includes(ext)) {
    message.error('文件格式不支持，仅允许 doc/docx/pdf');
    return false;
  }
  if (f.size > MAX_SIZE) {
    message.error('文件大小超过限制（20MB）');
    return false;
  }
  return true;
};

const validateAttachment = (f: File): boolean => {
  if (f.size > MAX_SIZE) {
    message.error('文件大小超过限制（20MB）');
    return false;
  }
  return true;
};

const statusText = (status: string): string =>
  documentStatusValueEnum[status as keyof typeof documentStatusValueEnum]
    ?.text ?? status;

// 历史版本列表（学生视图与详情抽屉复用）
const HistoryList: React.FC<{
  history?: DocumentHistory[];
  onPreview?: (fileUrl: string, fileName?: string) => void;
}> = ({ history, onPreview }) => {
  if (!history || history.length === 0) {
    return <Empty description="暂无历史版本" />;
  }
  return (
    <List
      itemLayout="horizontal"
      dataSource={history}
      renderItem={(item: DocumentHistory) => (
        <List.Item
          actions={
            item.fileUrl
              ? [
                  onPreview ? (
                    <a
                      key="pv"
                      onClick={() => onPreview(item.fileUrl, item.fileName)}
                    >
                      预览
                    </a>
                  ) : null,
                  <a
                    key="dl"
                    href={buildDownloadUrl(item.fileUrl)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    下载
                  </a>,
                ].filter(Boolean)
              : []
          }
        >
          <List.Item.Meta
            title={`v${item.docVersion} - ${item.fileName}`}
            description={`大小：${formatFileSize(item.fileSize)} | 提交时间：${
              item.submitTime || '-'
            }`}
          />
        </List.Item>
      )}
    />
  );
};

// 详情抽屉（教师/教学秘书复用）
const DetailDrawer: React.FC<{
  id: number | null;
  onClose: () => void;
  onPreview?: (fileUrl: string, fileName?: string) => void;
}> = ({ id, onClose, onPreview }) => {
  const { data: detail, isLoading } = useDocumentDetail(id ?? 0, !!id);
  const { data: history } = useDocumentHistory(id ?? 0, !!id);

  return (
    <Drawer
      title="毕业论文详情"
      width={640}
      open={!!id}
      onClose={onClose}
      destroyOnClose
    >
      {isLoading ? (
        <Card loading />
      ) : detail ? (
        <>
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="学生姓名">
              {detail.studentName}
            </Descriptions.Item>
            <Descriptions.Item label="导师姓名">
              {detail.teacherName}
            </Descriptions.Item>
            <Descriptions.Item label="课题名称">
              {detail.topicTitle}
            </Descriptions.Item>
            <Descriptions.Item label="文档状态">
              <Tag color={statusColorMap[detail.status] || 'default'}>
                {statusText(detail.status)}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="版本号">
              v{detail.docVersion}
            </Descriptions.Item>
            <Descriptions.Item label="文件名">
              {detail.fileName}
            </Descriptions.Item>
            <Descriptions.Item label="文件大小">
              {formatFileSize(detail.fileSize)}
            </Descriptions.Item>
            <Descriptions.Item label="提交时间">
              {detail.submitTime || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="批阅时间">
              {detail.approvalTime || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="文件下载">
              {detail.fileUrl ? (
                <Space>
                  <a
                    href={buildDownloadUrl(detail.fileUrl)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    下载当前版本
                  </a>
                  {onPreview && (
                    <Button
                      type="link"
                      size="small"
                      icon={<EyeOutlined />}
                      onClick={() =>
                        onPreview(detail.fileUrl, detail.fileName)
                      }
                    >
                      在线预览
                    </Button>
                  )}
                </Space>
              ) : (
                '-'
              )}
            </Descriptions.Item>
            <Descriptions.Item label="批阅意见">
              {detail.comment || '-'}
            </Descriptions.Item>
          </Descriptions>
          <Card title="历史版本" size="small" style={{ marginTop: 16 }}>
            <HistoryList history={history} onPreview={onPreview} />
          </Card>
          {detail.id > 0 && (
            <div style={{ marginTop: 16 }}>
              <GuidanceLogTimeline documentId={detail.id} />
            </div>
          )}
        </>
      ) : (
        <Empty />
      )}
    </Drawer>
  );
};

// 强制解锁弹窗（教师/教学秘书复用）
const ForceUnlockModal: React.FC<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: DocumentPageVO | null;
  onSuccess: () => void;
}> = ({ open, onOpenChange, record, onSuccess }) => {
  const forceUnlockMutation = useForceUnlock();
  const [file, setFile] = useState<File | null>(null);
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const beforeUpload = (f: File) => {
    if (!validateAttachment(f)) return false;
    setFile(f);
    setFileList([
      { uid: String(Date.now()), name: f.name, status: 'done', size: f.size },
    ]);
    return false;
  };

  const resetFile = () => {
    setFile(null);
    setFileList([]);
  };

  return (
    <ModalForm
      title="强制解锁"
      width={520}
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) resetFile();
      }}
      modalProps={{ destroyOnClose: true }}
      onFinish={async (values) => {
        if (!record) return false;
        try {
          const data: ForceUnlockRequest = {
            documentId: record.id,
            reason: values.reason,
          };
          await forceUnlockMutation.mutateAsync({
            data,
            attachment: file ?? undefined,
          });
          message.success('强制解锁成功');
          onSuccess();
          return true;
        } catch {
          return false;
        }
      }}
    >
      <ProFormTextArea
        name="reason"
        label="特批事由"
        placeholder="请输入强制解锁的特批事由"
        rules={[{ required: true, message: '请输入特批事由' }]}
        fieldProps={{ maxLength: 200, showCount: true }}
      />
      <Form.Item label="特批附件" tooltip="可选，如院领导签字截图等">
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
          <p className="ant-upload-hint">支持 doc/docx/pdf 格式，单文件不超过 20MB（可选）</p>
        </Upload.Dragger>
      </Form.Item>
    </ModalForm>
  );
};

// ==================== 学生视图 ====================
const StudentView: React.FC = () => {
  const { data: doc, isLoading } = useMyDocument(DOC_TYPE);
  const uploadMutation = useStudentUploadDocument();
  const applyUnlockMutation = useApplyUnlock();
  const cancelMutation = useCancelUpload();
  const { openPreview, viewer } = useDocumentPreview();

  const [submitOpen, setSubmitOpen] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [remark, setRemark] = useState('');

  const docId = doc?.id;
  const { data: history } = useDocumentHistory(docId ?? 0, !!docId);

  const beforeUpload = (f: File) => {
    if (!validateDocFile(f)) return false;
    setFile(f);
    setFileList([
      { uid: String(Date.now()), name: f.name, status: 'done', size: f.size },
    ]);
    return false;
  };

  const resetFile = () => {
    setFile(null);
    setFileList([]);
    setRemark('');
  };

  const canSubmit = doc?.status === 'DRAFT' || doc?.status === 'RETURNED';
  const canCancel = doc?.status === 'SUBMITTED';
  const isFinalized = doc?.status === 'FINALIZED';
  const isUnlocked = doc?.status === 'UNLOCKED';

  return (
    <>
      <Card title="我的毕业论文" loading={isLoading}>
        {!doc ? (
          <Empty description="导师尚未下发毕业论文模板，请等待" />
        ) : (
          <>
            <Descriptions bordered column={2}>
              <Descriptions.Item label="课题名称">
                {doc.topicTitle}
              </Descriptions.Item>
              <Descriptions.Item label="导师姓名">
                {doc.teacherName}
              </Descriptions.Item>
              <Descriptions.Item label="文档状态">
                <Tag color={statusColorMap[doc.status] || 'default'}>
                  {statusText(doc.status)}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="版本号">
                v{doc.docVersion}
              </Descriptions.Item>
              <Descriptions.Item label="文件名">
                {doc.fileName}
              </Descriptions.Item>
              <Descriptions.Item label="文件大小">
                {formatFileSize(doc.fileSize)}
              </Descriptions.Item>
              <Descriptions.Item label="提交时间">
                {doc.submitTime || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="批阅时间">
                {doc.approvalTime || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="文件下载" span={2}>
                {doc.fileUrl ? (
                  <Space>
                    <a
                      href={buildDownloadUrl(doc.fileUrl)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      下载当前版本
                    </a>
                    <Button
                      type="link"
                      size="small"
                      icon={<EyeOutlined />}
                      onClick={() => openPreview(doc.fileUrl, doc.fileName)}
                    >
                      在线预览
                    </Button>
                  </Space>
                ) : (
                  '-'
                )}
              </Descriptions.Item>
              <Descriptions.Item label="导师批阅意见" span={2}>
                {doc.comment || '-'}
              </Descriptions.Item>
            </Descriptions>

            <Space style={{ marginTop: 16 }}>
              {canSubmit && (
                <Access access="document:final:submit">
                  <Button type="primary" onClick={() => setSubmitOpen(true)}>
                    上传
                  </Button>
                </Access>
              )}
              {canCancel && (
                <Access access="document:final:submit">
                  <Button onClick={() => setCancelOpen(true)}>撤回</Button>
                </Access>
              )}
              {isFinalized && (
                <Access access="document:final:unlockApply">
                  <Button onClick={() => setUnlockOpen(true)}>申请解锁</Button>
                </Access>
              )}
            </Space>

            {isUnlocked && (
              <Alert
                type="info"
                message="解锁申请处理中，请等待导师审批"
                showIcon
                style={{ marginTop: 16 }}
              />
            )}
          </>
        )}
      </Card>

      {doc && (
        <Card title="历史版本" style={{ marginTop: 16 }}>
          <HistoryList history={history} onPreview={openPreview} />
        </Card>
      )}

      {doc && doc.id > 0 && (
        <div style={{ marginTop: 16 }}>
          <GuidanceLogTimeline documentId={doc.id} />
        </div>
      )}

      {/* 上传毕业论文 */}
      <ModalForm
        title="上传毕业论文"
        width={520}
        open={submitOpen}
        onOpenChange={(open) => {
          setSubmitOpen(open);
          if (!open) resetFile();
        }}
        modalProps={{ destroyOnClose: true }}
        onFinish={async () => {
          if (!file) {
            message.warning('请先选择文件');
            return false;
          }
          if (!doc) {
            message.warning('暂无文档，请等待导师下发模板');
            return false;
          }
          try {
            const data: DocumentUploadRequest = {
              documentId: doc.id,
              remark: remark || undefined,
            };
            await uploadMutation.mutateAsync({ data, file });
            message.success('上传成功');
            resetFile();
            return true;
          } catch {
            return false;
          }
        }}
      >
        <ProFormTextArea
          name="remark"
          label="修改说明"
          placeholder="请简要说明本次修改内容（选填）"
          fieldProps={{
            autoSize: { minRows: 2, maxRows: 4 },
            maxLength: 200,
            showCount: true,
          }}
        />
        <Form.Item
          label="选择文件"
          required
          tooltip="仅允许 doc/docx/pdf，大小不超过 20MB"
        >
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
        </Form.Item>
      </ModalForm>

      {/* 申请解锁 */}
      <ModalForm
        title="申请解锁"
        width={480}
        open={unlockOpen}
        onOpenChange={setUnlockOpen}
        modalProps={{ destroyOnClose: true }}
        onFinish={async (values) => {
          if (!doc) return false;
          try {
            const data: UnlockApplyRequest = {
              documentId: doc.id,
              reason: values.reason,
            };
            await applyUnlockMutation.mutateAsync(data);
            message.success('解锁申请已提交');
            return true;
          } catch {
            return false;
          }
        }}
      >
        <ProFormTextArea
          name="reason"
          label="修改理由"
          placeholder="请输入申请解锁的修改理由"
          rules={[{ required: true, message: '请输入修改理由' }]}
          fieldProps={{ maxLength: 200, showCount: true }}
        />
      </ModalForm>

      {/* 撤回上传 */}
      <ModalForm
        title="撤回毕业论文"
        width={480}
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        modalProps={{ destroyOnClose: true }}
        onFinish={async (values) => {
          if (!doc) return false;
          try {
            const data: DocumentCancelRequest = {
              documentId: doc.id,
              reason: values.reason,
            };
            await cancelMutation.mutateAsync(data);
            message.success('撤回成功');
            return true;
          } catch {
            return false;
          }
        }}
      >
        <ProFormTextArea
          name="reason"
          label="撤回理由"
          placeholder="请输入撤回理由（选填）"
          fieldProps={{ maxLength: 200, showCount: true }}
        />
      </ModalForm>
      {viewer}
    </>
  );
};

// ==================== 教师视图 ====================
const TeacherView: React.FC<{ canForceUnlock: boolean }> = ({
  canForceUnlock,
}) => {
  const actionRef = useRef<ActionType>();
  const userId = useUserStore((s) => s.userId);
  const reviewMutation = useReviewDocument();
  const finalizeMutation = useFinalizeDocument();
  const approveUnlockMutation = useApproveUnlock();
  const urgeMutation = useUrgeSubmit();
  const issueMutation = useIssueDocument();
  const withdrawMutation = useWithdrawDocument();
  const { data: myStudents } = useMyStudents();
  const { openPreview, viewer } = useDocumentPreview();

  const [rejectRecord, setRejectRecord] = useState<DocumentPageVO | null>(
    null,
  );
  const [rejectOpen, setRejectOpen] = useState(false);
  const [unlockRejectRecord, setUnlockRejectRecord] =
    useState<DocumentPageVO | null>(null);
  const [unlockRejectOpen, setUnlockRejectOpen] = useState(false);
  const [forceUnlockRecord, setForceUnlockRecord] =
    useState<DocumentPageVO | null>(null);
  const [forceUnlockOpen, setForceUnlockOpen] = useState(false);
  const [selectedRows, setSelectedRows] = useState<DocumentPageVO[]>([]);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [issueOpen, setIssueOpen] = useState(false);
  const [issueFileList, setIssueFileList] = useState<UploadFile[]>([]);

  const studentOptions = (myStudents ?? []).map((s) => ({
    label: s.studentName,
    value: s.studentId,
  }));

  const issueUploadProps: UploadProps = {
    fileList: issueFileList,
    maxCount: 1,
    beforeUpload: (file) => {
      if (!validateDocFile(file)) return Upload.LIST_IGNORE;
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
    { title: '学生姓名', dataIndex: 'studentName', hideInSearch: true },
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
      render: (_, r) => `v${r.docVersion}`,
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
      title: '是否锁定',
      dataIndex: 'isLocked',
      hideInSearch: true,
      valueEnum: lockedValueEnum,
    },
    {
      title: '操作',
      valueType: 'option',
      fixed: 'right',
      width: 260,
      render: (_, record) => {
        const ops: React.ReactNode[] = [];
        if (record.status === 'SUBMITTED') {
          ops.push(
            <Access key="reviewPass" access="document:final:review">
              <Popconfirm
                title="确认批阅通过？"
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
            </Access>,
            <Access key="reviewReject" access="document:final:review">
              <a
                onClick={() => {
                  setRejectRecord(record);
                  setRejectOpen(true);
                }}
              >
                退回
              </a>
            </Access>,
          );
        }
        if (record.status === 'APPROVED') {
          ops.push(
            <Access key="finalize" access="document:final:finalize">
              <Popconfirm
                title="确认定稿？定稿后将锁定文档。"
                onConfirm={async () => {
                  try {
                    await finalizeMutation.mutateAsync(record.id);
                    message.success('定稿成功');
                    actionRef.current?.reload();
                  } catch {
                    // 拦截器已处理错误
                  }
                }}
              >
                <a>定稿确认</a>
              </Popconfirm>
            </Access>,
          );
        }
        if (record.status === 'UNLOCKED') {
          ops.push(
            <Access key="unlockPass" access="document:final:unlockApprove">
              <Popconfirm
                title="确认通过解锁申请？"
                onConfirm={async () => {
                  try {
                    const data: UnlockApproveRequest = {
                      documentId: record.id,
                      approved: true,
                    };
                    await approveUnlockMutation.mutateAsync(data);
                    message.success('已通过解锁');
                    actionRef.current?.reload();
                  } catch {
                    // 拦截器已处理错误
                  }
                }}
              >
                <a>通过</a>
              </Popconfirm>
            </Access>,
            <Access key="unlockReject" access="document:final:unlockApprove">
              <a
                onClick={() => {
                  setUnlockRejectRecord(record);
                  setUnlockRejectOpen(true);
                }}
              >
                驳回
              </a>
            </Access>,
          );
          if (canForceUnlock) {
            ops.push(
              <Access key="forceUnlock" access="document:final:forceUnlock">
                <a
                  onClick={() => {
                    setForceUnlockRecord(record);
                    setForceUnlockOpen(true);
                  }}
                >
                  强制解锁
                </a>
              </Access>,
            );
          }
        }
        if (record.status === 'DRAFT') {
          ops.push(
            <Access key="withdraw" access="document:final:issue">
              <Popconfirm
                title="确认撤回该毕业论文模板？"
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
            </Access>,
          );
        }
        ops.push(
          <a key="detail" onClick={() => setDetailId(record.id)}>
            详情
          </a>,
        );
        return ops;
      },
    },
  ];

  const handleUrge = async () => {
    const studentIds = selectedRows.map((r) => r.studentId);
    if (studentIds.length === 0) {
      message.warning('请先勾选需要催交的学生');
      return;
    }
    try {
      const data: UrgeRequest = { studentIds, type: DOC_TYPE };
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
        headerTitle="毕业论文批阅"
        actionRef={actionRef}
        rowKey="id"
        search={{ labelWidth: 80 }}
        scroll={{ x: 1400 }}
        rowSelection={{
          selectedRowKeys: selectedRows.map((r) => r.id),
          onChange: (_, rows) => setSelectedRows(rows),
          getCheckboxProps: (record) => ({
            disabled: record.status !== 'DRAFT' && record.status !== 'RETURNED',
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
          <Access key="issue" access="document:final:issue">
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
              title={`确认对 ${selectedRows.length} 名学生一键催交？`}
              disabled={selectedRows.length === 0}
              onConfirm={async () => {
                try {
                  await handleUrge();
                } catch {
                  // 拦截器已处理错误
                }
              }}
            >
              <Button type="primary" disabled={selectedRows.length === 0}>
                一键催交
              </Button>
            </Popconfirm>
          </Access>,
        ]}
        form={{ syncToUrl: false }}
      />

      {/* 下发毕业论文模板 */}
      <ModalForm
        title="下发毕业论文模板"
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
          placeholder="请输入毕业论文模板内容/要求（选填）"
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

      {/* 批阅退回 */}
      <ModalForm
        title="退回修改"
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
          label="退回意见"
          placeholder="请输入退回意见"
          rules={[{ required: true, message: '请输入退回意见' }]}
          fieldProps={{ maxLength: 200, showCount: true }}
        />
      </ModalForm>

      {/* 解锁驳回 */}
      <ModalForm
        title="驳回解锁申请"
        width={480}
        open={unlockRejectOpen}
        onOpenChange={(open) => {
          setUnlockRejectOpen(open);
          if (!open) setUnlockRejectRecord(null);
        }}
        modalProps={{ destroyOnClose: true }}
        onFinish={async (values) => {
          if (!unlockRejectRecord) return false;
          try {
            const data: UnlockApproveRequest = {
              documentId: unlockRejectRecord.id,
              approved: false,
              opinion: values.opinion,
            };
            await approveUnlockMutation.mutateAsync(data);
            message.success('已驳回解锁申请');
            actionRef.current?.reload();
            return true;
          } catch {
            return false;
          }
        }}
      >
        <ProFormTextArea
          name="opinion"
          label="驳回意见"
          placeholder="请输入驳回意见"
          rules={[{ required: true, message: '请输入驳回意见' }]}
          fieldProps={{ maxLength: 200, showCount: true }}
        />
      </ModalForm>

      {/* 强制解锁 */}
      <ForceUnlockModal
        open={forceUnlockOpen}
        onOpenChange={(open) => {
          setForceUnlockOpen(open);
          if (!open) setForceUnlockRecord(null);
        }}
        record={forceUnlockRecord}
        onSuccess={() => actionRef.current?.reload()}
      />

      <DetailDrawer
        id={detailId}
        onClose={() => setDetailId(null)}
        onPreview={openPreview}
      />
      {viewer}
    </>
  );
};

// ==================== 教学秘书视图 ====================
const SecretaryView: React.FC = () => {
  const actionRef = useRef<ActionType>();
  const [forceUnlockRecord, setForceUnlockRecord] =
    useState<DocumentPageVO | null>(null);
  const [forceUnlockOpen, setForceUnlockOpen] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const { openPreview, viewer } = useDocumentPreview();

  const columns: ProColumns<DocumentPageVO>[] = [
    { title: '学生姓名', dataIndex: 'studentName', hideInSearch: true },
    { title: '导师姓名', dataIndex: 'teacherName', hideInSearch: true },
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
      render: (_, r) => `v${r.docVersion}`,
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
      title: '是否锁定',
      dataIndex: 'isLocked',
      hideInSearch: true,
      valueEnum: lockedValueEnum,
    },
    {
      title: '操作',
      valueType: 'option',
      fixed: 'right',
      width: 160,
      render: (_, record) => {
        const ops: React.ReactNode[] = [];
        if (record.status === 'UNLOCKED') {
          ops.push(
            <Access key="forceUnlock" access="document:final:forceUnlock">
              <a
                onClick={() => {
                  setForceUnlockRecord(record);
                  setForceUnlockOpen(true);
                }}
              >
                强制解锁
              </a>
            </Access>,
          );
        }
        ops.push(
          <a key="detail" onClick={() => setDetailId(record.id)}>
            详情
          </a>,
        );
        return ops;
      },
    },
  ];

  return (
    <>
      <ProTable<DocumentPageVO>
        headerTitle="毕业论文管理"
        actionRef={actionRef}
        rowKey="id"
        search={{ labelWidth: 80 }}
        scroll={{ x: 1200 }}
        request={async (params) => {
          try {
            const res = await getDocumentPage({
              current: params.current,
              size: params.pageSize,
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
        form={{ syncToUrl: false }}
      />

      <ForceUnlockModal
        open={forceUnlockOpen}
        onOpenChange={(open) => {
          setForceUnlockOpen(open);
          if (!open) setForceUnlockRecord(null);
        }}
        record={forceUnlockRecord}
        onSuccess={() => actionRef.current?.reload()}
      />

      <DetailDrawer
        id={detailId}
        onClose={() => setDetailId(null)}
        onPreview={openPreview}
      />
      {viewer}
    </>
  );
};

// ==================== 主组件 ====================
const FinalDocument: React.FC = () => {
  const roles = useUserStore((s) => s.roles);
  const isStudent = roles.includes('STUDENT');
  const isTeacher = roles.includes('ADVISOR');
  const isSecretary = roles.includes('SECRETARY');

  if (isStudent) {
    return <StudentView />;
  }
  if (isTeacher) {
    return <TeacherView canForceUnlock={isSecretary} />;
  }
  if (isSecretary) {
    return <SecretaryView />;
  }
  return <Empty description="暂无可用功能" />;
};

export default FinalDocument;
