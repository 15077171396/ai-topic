import { useMemo, useRef, useState } from 'react';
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
  Collapse,
  Drawer,
  Spin,
  Space,
  Upload,
  Typography,
  Tag,
  Row,
  Col,
  Steps,
  Select,
  Pagination,
  type UploadFile,
  type UploadProps,
} from 'antd';
import {
  PlusOutlined,
  InboxOutlined,
  FileWordOutlined,
  DownloadOutlined,
  EditOutlined,
  HistoryOutlined,
  EyeOutlined,
  FileTextOutlined,
  RobotOutlined,
  BulbOutlined,
  MessageOutlined,
  ScheduleOutlined,
  UploadOutlined,
  CloseOutlined,
  HighlightOutlined,
  RollbackOutlined,
} from '@ant-design/icons';
import Access from '@/components/Access';
import GuidanceLogTimeline from '@/components/GuidanceLogTimeline';
import InlineDocumentViewer from '@/components/InlineDocumentViewer';
import { useDocumentPreview } from '@/hooks/useDocumentPreview';
import {
  useMyDocument,
  useDocumentHistory,
  useDocumentDetail,
  useGuidanceLog,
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
  GuidanceLogVO,
} from '@/types/document';
import {
  documentStatusValueEnum,
  guidanceActionValueEnum,
} from '@/types/document';

const { Paragraph, Text } = Typography;

const DOC_TYPE = 'PROPOSAL';
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
const ALLOWED_EXTENSIONS = ['doc', 'docx', 'pdf'];

/** 构造文件下载 URL */
const buildDownloadUrl = (fileUrl: string) =>
  fileUrl.startsWith('http') ? fileUrl : `/api/files/${fileUrl}`;

/** 格式化文件大小 */
const formatFileSize = (bytes: number): string => {
  if (!bytes) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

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

// 根据操作类型获取时间线节点图标
const getActionIcon = (action: string) => {
  if (
    action.includes('RETURN') ||
    action.includes('REJECT') ||
    action.includes('CANCEL')
  ) {
    return <CloseOutlined />;
  }
  if (action.includes('ISSUE') || action.includes('DOWNLOAD')) {
    return <DownloadOutlined />;
  }
  return <UploadOutlined />;
};

/** 历史版本表格列定义 */
const buildHistoryColumns = (): ProColumns<DocumentHistory>[] => [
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
    width: 80,
    render: (_, record) => [
      <a
        key="download"
        href={buildDownloadUrl(record.fileUrl)}
        target="_blank"
        rel="noreferrer"
      >
        下载
      </a>,
    ],
  },
];

// ==================== 学生视图 ====================
const StudentView: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [remark, setRemark] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [logFilter, setLogFilter] = useState<string>('ALL');
  const [logDetail, setLogDetail] = useState<GuidanceLogVO | null>(null);
  const [logPage, setLogPage] = useState(1);
  const LOG_PAGE_SIZE = 5;
  const { data: document, isLoading } = useMyDocument(DOC_TYPE);
  const { data: guidanceLogs } = useGuidanceLog(
    document?.id ?? 0,
    !!document?.id,
  );
  const uploadMutation = useStudentUploadDocument();
  const cancelMutation = useCancelUpload();

  const majorName = useUserStore((s) => s.majorName);
  const deptName = useUserStore((s) => s.deptName);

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

  const handleSubmit = async (formRemark?: string) => {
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
        remark: formRemark || remark || undefined,
      };
      await uploadMutation.mutateAsync({ data, file });
      resetFile();
      setRemark('');
      setUploadOpen(false);
      message.success('上传成功');
    } catch {
      // 拦截器已处理错误
    }
  };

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

  // 计算进度步骤
  const { currentStep, stepsData } = useMemo(() => {
    if (!document) {
      return {
        currentStep: 0,
        stepsData: [
          { title: '模板已下发', description: '待导师下发' },
          { title: '已提交', description: '待提交' },
          { title: '审核中', description: '待审核' },
          { title: '审核通过', description: '待完成' },
        ],
      };
    }
    const steps = [
      { title: '模板已下发', description: '导师已下发模板' },
      { title: '已提交', description: '学生已提交' },
      { title: '审核中', description: '导师审核中' },
      { title: '审核通过', description: '导师已通过' },
    ];
    let step = 0;
    // 模板已下发（文档存在即表示已下发）
    if (document.createTime) step = 1;
    // 学生已提交（SUBMITTED/APPROVED 或曾被退回）
    if (
      document.status === 'SUBMITTED' ||
      document.status === 'APPROVED' ||
      document.status === 'RETURNED'
    ) {
      step = 2;
    }
    // 审核中（SUBMITTED）
    if (document.status === 'SUBMITTED') {
      step = 3;
    }
    // 审核通过（APPROVED）
    if (document.status === 'APPROVED') {
      step = 4;
    }
    // 被退回，回到提交步骤
    if (document.status === 'RETURNED') {
      step = 2;
    }
    return { currentStep: step, stepsData: steps };
  }, [document]);

  // 过滤指导日志（按创建时间倒序：新的在前，旧的在后）
  const filteredLogs = useMemo(() => {
    if (!guidanceLogs) return [];
    let result = guidanceLogs;
    if (logFilter === 'SUBMIT') {
      result = result.filter(
        (log) =>
          log.action.includes('UPLOAD') ||
          log.action.includes('SUBMIT') ||
          log.action.includes('MODIFY'),
      );
    } else if (logFilter === 'REJECT') {
      result = result.filter(
        (log) =>
          log.action.includes('RETURN') ||
          log.action.includes('REJECT') ||
          log.action.includes('CANCEL'),
      );
    } else if (logFilter === 'ISSUE') {
      result = result.filter(
        (log) => log.action.includes('ISSUE') || log.action.includes('DOWNLOAD'),
      );
    }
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

  // 无文档：导师尚未下发模板，学生不可上传
  if (!document) {
    return (
      <Card>
        <Empty description="导师尚未下发开题报告模板，请等待" />
      </Card>
    );
  }

  const statusInfo =
    documentStatusValueEnum[
      document.status as keyof typeof documentStatusValueEnum
    ];

  const canSubmit =
    document.status === 'DRAFT' || document.status === 'RETURNED';
  const canCancel = document.status === 'SUBMITTED';

  // 状态提示文案
  const statusHint =
    document.status === 'DRAFT'
      ? '（导师已下发模板，请上传开题报告）'
      : document.status === 'SUBMITTED'
      ? '（已提交，等待导师审核）'
      : document.status === 'RETURNED'
      ? '（导师已退回，请修改后重新上传）'
      : document.status === 'APPROVED'
      ? '（开题报告已通过审核）'
      : '';

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      {/* Page Header */}
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginBottom: 8,
          }}
        >
          <Typography.Title level={4} style={{ margin: 0 }}>
            {document.topicTitle || '开题报告'}
          </Typography.Title>
          <Tag color="cyan">开题报告</Tag>
          {statusInfo && (
            <Tag
              color={
                document.status === 'APPROVED'
                  ? 'success'
                  : document.status === 'RETURNED'
                  ? 'error'
                  : document.status === 'SUBMITTED'
                  ? 'processing'
                  : 'default'
              }
            >
              {statusInfo.text}
            </Tag>
          )}
        </div>
        <div
          style={{
            display: 'flex',
            gap: 20,
            fontSize: 13,
            color: '#909399',
            flexWrap: 'wrap',
          }}
        >
          <span>指导教师：{document.teacherName || '-'}</span>
          {majorName && <span>专业：{majorName}</span>}
          {deptName && <span>院系：{deptName}</span>}
          <span>版本：v{document.docVersion}</span>
          <span style={{ marginLeft: 'auto' }}>
            更新时间：{document.updateTime || document.createTime || '-'}
          </span>
        </div>
      </div>

      {/* Progress Steps */}
      <Card bodyStyle={{ padding: '20px 32px' }}>
        <Steps
          current={currentStep}
          size="default"
          items={stepsData.map((step, idx) => ({
            title: step.title,
            description: step.description,
            status:
              idx < currentStep
                ? 'finish'
                : idx === currentStep
                ? 'process'
                : 'wait',
          }))}
        />
      </Card>

      {/* Content Grid */}
      <Row gutter={14}>
        {/* Left Column */}
        <Col xs={24} xl={16}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            {/* Current Document Card */}
            <div data-doc-collapse>
              <style>{`
                [data-doc-collapse] .ant-collapse-header {
                  background: #fff;
                }
                [data-doc-collapse] .ant-collapse-header:hover {
                  background: #f5f7fa;
                }
              `}</style>
              <Collapse
                defaultActiveKey={['doc']}
              items={[
                {
                  key: 'doc',
                  label: (
                    <Space>
                      <FileWordOutlined style={{ color: '#13c2c2' }} />
                      <span style={{ fontSize: 15, fontWeight: 500 }}>
                        当前开题报告（V{document.docVersion}）
                      </span>
                    </Space>
                  ),
                  extra: <Tag color="success">当前版本</Tag>,
                  children: (
                    <>
                      {/* File Bar */}
                      {document.fileUrl && (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: '10px 14px',
                            background: '#fafafa',
                            border: '1px solid #f0f0f0',
                            borderRadius: 6,
                            marginBottom: 14,
                          }}
                        >
                          <div
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 6,
                              background: '#13c2c2',
                              color: 'white',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 14,
                              flexShrink: 0,
                            }}
                          >
                            <FileWordOutlined />
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                              style={{
                                fontSize: 13,
                                fontWeight: 500,
                                color: '#303133',
                              }}
                            >
                              {document.fileName || '开题报告文件'}
                            </div>
                            <div style={{ fontSize: 12, color: '#909399' }}>
                              {formatFileSize(document.fileSize)}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Document Preview - 直接加载附件预览 */}
                      <InlineDocumentViewer
                        fileUrl={document.fileUrl}
                        fileName={document.fileName}
                        height="calc(100vh - 320px)"
                        style={{ marginBottom: 14, minHeight: 400 }}
                      />

                      {/* Action Buttons */}
                      <Space wrap>
                        {canSubmit && (
                          <Access access="document:proposal:submit">
                            <Button
                              type="primary"
                              icon={<EditOutlined />}
                              onClick={() => setUploadOpen(true)}
                            >
                              上传开题报告
                            </Button>
                          </Access>
                        )}
                        {canCancel && (
                          <Access access="document:proposal:submit">
                            <Button
                              icon={<RollbackOutlined />}
                              onClick={() => setCancelOpen(true)}
                            >
                              撤回
                            </Button>
                          </Access>
                        )}
                        {document.fileUrl && (
                          <Button
                            icon={<DownloadOutlined />}
                            onClick={() => {
                              window.open(
                                buildDownloadUrl(document.fileUrl),
                                '_blank',
                              );
                            }}
                          >
                            下载
                          </Button>
                        )}
                      </Space>
                      {statusHint && (
                        <div style={{ marginTop: 8, color: '#999', fontSize: 12 }}>
                          {statusHint}
                        </div>
                      )}
                    </>
                  ),
                },
              ]}
            />
            </div>

            {/* Timeline Section */}
            <Card
              id="guidance-log-section"
              title={
                <Space>
                  <HistoryOutlined style={{ color: '#13c2c2' }} />
                  <span>师生指导日志（版本记录 + 指导过程）</span>
                </Space>
              }
              extra={
                <Space>
                  <Select
                    size="small"
                    value={logFilter}
                    onChange={(val) => {
                      setLogFilter(val);
                      setLogPage(1);
                    }}
                    style={{ width: 120 }}
                    options={[
                      { label: '全部类型', value: 'ALL' },
                      { label: '提交', value: 'SUBMIT' },
                      { label: '退回', value: 'REJECT' },
                      { label: '下发', value: 'ISSUE' },
                    ]}
                  />
                  <Button
                    size="small"
                    icon={<DownloadOutlined />}
                    onClick={() => message.info('导出功能开发中')}
                  >
                    导出日志
                  </Button>
                </Space>
              }
            >
              {filteredLogs.length === 0 ? (
                <Empty description="暂无指导记录" />
              ) : (
                <Space
                  direction="vertical"
                  style={{ width: '100%' }}
                  size="middle"
                >
                  {paginatedLogs.map((log, idx) => {
                    const actionInfo =
                      guidanceActionValueEnum[
                        log.action as keyof typeof guidanceActionValueEnum
                      ];
                    const isReject =
                      log.action.includes('RETURN') ||
                      log.action.includes('REJECT') ||
                      log.action.includes('CANCEL');
                    const isIssue =
                      log.action.includes('ISSUE') ||
                      log.action.includes('DOWNLOAD');
                    const dotColor = isReject
                      ? '#f56c6c'
                      : isIssue
                      ? '#909399'
                      : '#13c2c2';
                    const logFileUrl = log.fileUrl;
                    return (
                      <div
                        key={log.id ?? idx}
                        style={{
                          display: 'flex',
                          gap: 16,
                          paddingBottom:
                            idx < paginatedLogs.length - 1 ? 24 : 0,
                          position: 'relative',
                        }}
                      >
                        {/* Timeline Dot */}
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            fontSize: 12,
                            color: '#fff',
                            background: dotColor,
                            zIndex: 1,
                          }}
                        >
                          {getActionIcon(log.action)}
                        </div>
                        {/* Timeline Line */}
                        {idx < paginatedLogs.length - 1 && (
                          <div
                            style={{
                              position: 'absolute',
                              left: 15,
                              top: 32,
                              bottom: 0,
                              width: 2,
                              background: '#e4e7ed',
                            }}
                          />
                        )}
                        {/* Content */}
                        <div
                          style={{
                            flex: 1,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            minWidth: 0,
                          }}
                        >
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 12,
                                marginBottom: 4,
                                flexWrap: 'wrap',
                              }}
                            >
                              <Text type="secondary" style={{ fontSize: 13 }}>
                                {log.createTime || '-'}
                              </Text>
                              <Text
                                style={{ fontSize: 14, color: '#606266' }}
                              >
                                {log.operatorName}（
                                {log.operatorRole === 'TEACHER'
                                  ? '导师'
                                  : log.operatorRole === 'STUDENT'
                                  ? '学生'
                                  : log.operatorRole}
                                ）
                              </Text>
                              <Tag
                                color={
                                  isReject
                                    ? 'error'
                                    : isIssue
                                    ? 'default'
                                    : 'cyan'
                                }
                                style={{ fontSize: 12 }}
                              >
                                {isReject
                                  ? '退回'
                                  : isIssue
                                  ? '下发'
                                  : '提交'}
                              </Tag>
                            </div>
                            <div
                              style={{
                                fontSize: 14,
                                fontWeight: 500,
                                color: '#303133',
                                marginBottom: 4,
                              }}
                            >
                              {actionInfo?.text ?? log.action}
                              {log.docVersion && (
                                <Text
                                  type="secondary"
                                  style={{ marginLeft: 8, fontSize: 12 }}
                                >
                                  v{log.docVersion}
                                </Text>
                              )}
                            </div>
                            {log.comment && (
                              <div
                                style={{
                                  fontSize: 13,
                                  color: '#909399',
                                  marginBottom: 8,
                                }}
                              >
                                {log.comment}
                              </div>
                            )}
                            {logFileUrl && (
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  fontSize: 13,
                                  color: '#606266',
                                  marginTop: 8,
                                }}
                              >
                                <FileTextOutlined
                                  style={{ color: '#13c2c2' }}
                                />
                                <a
                                  href={buildDownloadUrl(logFileUrl)}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  {log.fileName || '下载附件'}
                                </a>
                              </div>
                            )}
                          </div>
                          <div
                            style={{ flexShrink: 0, marginLeft: 20 }}
                          >
                            <Space size={16}>
                              <Button
                                type="link"
                                size="small"
                                icon={<EyeOutlined />}
                                onClick={() => setLogDetail(log)}
                              >
                                预览详情
                              </Button>
                              {logFileUrl && (
                                <Button
                                  type="link"
                                  size="small"
                                  icon={<DownloadOutlined />}
                                  onClick={() => {
                                    window.open(
                                      buildDownloadUrl(logFileUrl),
                                      '_blank',
                                    );
                                  }}
                                >
                                  下载附件
                                </Button>
                              )}
                            </Space>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </Space>
              )}
              {filteredLogs.length > LOG_PAGE_SIZE && (
                <Pagination
                  current={logPage}
                  pageSize={LOG_PAGE_SIZE}
                  total={filteredLogs.length}
                  onChange={(page) => setLogPage(page)}
                  size="small"
                  style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}
                  showTotal={(total) => `共 ${total} 条记录`}
                />
              )}
            </Card>
          </Space>
        </Col>

        {/* Right Sidebar */}
        <Col xs={24} xl={8}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            {/* AI Analysis Card */}
            <Card
              size="small"
              style={{
                background:
                  'linear-gradient(135deg, #f0fffd 0%, #f0f9eb 100%)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 16,
                }}
              >
                <div
                  style={{
                    width: 24,
                    height: 24,
                    background:
                      'linear-gradient(135deg, #13c2c2 0%, #67c23a 100%)',
                    borderRadius: 6,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                    fontSize: 12,
                  }}
                >
                  <RobotOutlined />
                </div>
                <span
                  style={{
                    fontSize: 15,
                    fontWeight: 500,
                    color: '#303133',
                  }}
                >
                  AI智能分析
                </span>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 16,
                }}
              >
                <div>
                  <div style={{ fontSize: 14, color: '#606266' }}>
                    文档质量评分
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'baseline',
                      gap: 4,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 32,
                        fontWeight: 600,
                        color: '#13c2c2',
                      }}
                    >
                      --
                    </span>
                    <span style={{ fontSize: 14, color: '#909399' }}>
                      / 100
                    </span>
                  </div>
                </div>
                <div
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: '50%',
                    border: '4px solid #e4e7ed',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#909399',
                  }}
                >
                  <RobotOutlined style={{ fontSize: 20 }} />
                </div>
              </div>
              <div style={{ marginBottom: 16 }}>
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 500,
                    color: '#303133',
                    marginBottom: 10,
                  }}
                >
                  存在问题
                </div>
                <ul
                  style={{
                    listStyle: 'none',
                    padding: 0,
                    margin: 0,
                  }}
                >
                  <li
                    style={{
                      fontSize: 13,
                      color: '#909399',
                      padding: '4px 0 4px 16px',
                      position: 'relative',
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 12,
                        width: 6,
                        height: 6,
                        background: '#c0c4cc',
                        borderRadius: '50%',
                      }}
                    />
                    点击下方按钮生成AI分析报告
                  </li>
                </ul>
              </div>
              <Button
                type="primary"
                block
                icon={<BulbOutlined />}
                onClick={() => message.info('AI分析功能开发中，敬请期待')}
                style={{
                  background:
                    'linear-gradient(135deg, #13c2c2 0%, #67c23a 100%)',
                  border: 'none',
                }}
              >
                一键生成优化建议
              </Button>
            </Card>

            {/* AI Writing Assistant */}
            <Card size="small">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 16,
                }}
              >
                <div
                  style={{
                    width: 24,
                    height: 24,
                    background:
                      'linear-gradient(135deg, #13c2c2 0%, #67c23a 100%)',
                    borderRadius: 6,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                    fontSize: 12,
                  }}
                >
                  <HighlightOutlined />
                </div>
                <span
                  style={{
                    fontSize: 15,
                    fontWeight: 500,
                    color: '#303133',
                  }}
                >
                  AI写作助手
                </span>
              </div>
              <Row gutter={12} style={{ marginBottom: 16 }}>
                <Col span={8}>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 8,
                      padding: '16px 8px',
                      background: '#f5f7fa',
                      borderRadius: 8,
                      cursor: 'pointer',
                      transition: 'all 0.3s',
                    }}
                    onClick={() => message.info('AI智能问答功能开发中')}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        background: '#fff',
                        borderRadius: 8,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#13c2c2',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                      }}
                    >
                      <MessageOutlined />
                    </div>
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 500,
                        color: '#303133',
                      }}
                    >
                      智能问答
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        color: '#909399',
                        textAlign: 'center',
                      }}
                    >
                      向AI提问毕设相关问题
                    </span>
                  </div>
                </Col>
                <Col span={8}>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 8,
                      padding: '16px 8px',
                      background: '#f5f7fa',
                      borderRadius: 8,
                      cursor: 'pointer',
                      transition: 'all 0.3s',
                    }}
                    onClick={() => message.info('AI内容检查功能开发中')}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        background: '#fff',
                        borderRadius: 8,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#13c2c2',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                      }}
                    >
                      <ScheduleOutlined />
                    </div>
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 500,
                        color: '#303133',
                      }}
                    >
                      内容检查
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        color: '#909399',
                        textAlign: 'center',
                      }}
                    >
                      检查文档内容完整性
                    </span>
                  </div>
                </Col>
                <Col span={8}>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 8,
                      padding: '16px 8px',
                      background: '#f5f7fa',
                      borderRadius: 8,
                      cursor: 'pointer',
                      transition: 'all 0.3s',
                    }}
                    onClick={() => message.info('AI写作建议功能开发中')}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        background: '#fff',
                        borderRadius: 8,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#13c2c2',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                      }}
                    >
                      <BulbOutlined />
                    </div>
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 500,
                        color: '#303133',
                      }}
                    >
                      写作建议
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        color: '#909399',
                        textAlign: 'center',
                      }}
                    >
                      获取写作思路和建议
                    </span>
                  </div>
                </Col>
              </Row>
              <Button
                type="primary"
                block
                icon={<MessageOutlined />}
                onClick={() => message.info('AI聊天记录功能开发中')}
              >
                查看AI聊天记录
              </Button>
            </Card>
          </Space>
        </Col>
      </Row>

      {/* 上传开题报告弹窗 */}
      <ModalForm
        title="上传开题报告"
        width={640}
        open={uploadOpen}
        onOpenChange={(open) => {
          setUploadOpen(open);
          if (!open) {
            resetFile();
            setRemark('');
          }
        }}
        modalProps={{ destroyOnClose: true }}
        onFinish={async (values) => {
          await handleSubmit(values?.remark);
          return false;
        }}
      >
        <ProFormTextArea
          name="remark"
          label="修改说明"
          placeholder="请简要说明本次提交内容（选填）"
          fieldProps={{
            autoSize: { minRows: 2, maxRows: 4 },
            maxLength: 200,
            showCount: true,
          }}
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
      </ModalForm>

      {/* 撤回开题报告 */}
      <ModalForm
        title="撤回开题报告"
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

      {/* 指导详情抽屉 */}
      <Drawer
        title="指导详情"
        width={720}
        open={!!logDetail}
        onClose={() => setLogDetail(null)}
        destroyOnClose
      >
        {logDetail && (
          <Space direction="vertical" style={{ width: '100%' }} size="large">
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="操作人">
                {logDetail.operatorName}（
                {logDetail.operatorRole === 'TEACHER'
                  ? '导师'
                  : logDetail.operatorRole === 'STUDENT'
                  ? '学生'
                  : logDetail.operatorRole}
                ）
              </Descriptions.Item>
              <Descriptions.Item label="操作时间">
                {logDetail.createTime || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="操作类型">
                <Tag
                  color={
                    logDetail.action.includes('RETURN') ||
                    logDetail.action.includes('REJECT') ||
                    logDetail.action.includes('CANCEL')
                      ? 'error'
                      : logDetail.action.includes('ISSUE') ||
                        logDetail.action.includes('DOWNLOAD')
                      ? 'default'
                      : 'cyan'
                  }
                >
                  {guidanceActionValueEnum[
                    logDetail.action as keyof typeof guidanceActionValueEnum
                  ]?.text ?? logDetail.action}
                </Tag>
              </Descriptions.Item>
              {logDetail.docVersion > 0 && (
                <Descriptions.Item label="文档版本">
                  v{logDetail.docVersion}
                </Descriptions.Item>
              )}
              <Descriptions.Item label="指导内容">
                <Paragraph style={{ marginBottom: 0, whiteSpace: 'pre-wrap' }}>
                  {logDetail.comment || '无'}
                </Paragraph>
              </Descriptions.Item>
            </Descriptions>

            {logDetail.fileUrl && (
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 12,
                  }}
                >
                  <Space>
                    <FileTextOutlined style={{ color: '#13c2c2' }} />
                    <span style={{ fontWeight: 500 }}>
                      {logDetail.fileName || '附件'}
                    </span>
                  </Space>
                  <Button
                    icon={<DownloadOutlined />}
                    size="small"
                    onClick={() =>
                      window.open(
                        buildDownloadUrl(logDetail.fileUrl!),
                        '_blank',
                      )
                    }
                  >
                    下载
                  </Button>
                </div>
                <InlineDocumentViewer
                  fileUrl={logDetail.fileUrl}
                  fileName={logDetail.fileName}
                  height="calc(100vh - 280px)"
                />
              </div>
            )}
          </Space>
        )}
      </Drawer>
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
  const { openPreview, viewer } = useDocumentPreview();
  const { data: myStudents } = useMyStudents();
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
          <Access key="approve" access="document:proposal:review">
            <Popconfirm
              title="确认通过该开题报告？"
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
          <Access key="reject" access="document:proposal:review">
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
          <Access key="withdraw" access="document:proposal:issue">
            <Popconfirm
              title="确认撤回该开题报告模板？"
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
        headerTitle="开题报告批阅"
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
          <Access key="issue" access="document:proposal:issue">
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

      {/* 下发开题报告模板 */}
      <ModalForm
        title="下发开题报告模板"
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
          placeholder="请输入开题报告模板内容/要求（选填）"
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

      {/* 退回开题报告 */}
      <ModalForm
        title="退回开题报告"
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
        title="开题报告详情"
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
              columns={buildHistoryColumns()}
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
const Proposal: React.FC = () => {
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

export default Proposal;
