import {
  Button,
  Card,
  Empty,
  Pagination,
  Select,
  Space,
  Tag,
  Typography,
  message,
} from 'antd';
import {
  DownloadOutlined,
  EyeOutlined,
  FileTextOutlined,
  HistoryOutlined,
} from '@ant-design/icons';
import {
  guidanceActionValueEnum,
  type GuidanceLogVO,
} from '@/types/document';
import { buildDownloadUrl, getActionIcon } from '../shared/utils';

const { Text } = Typography;

export interface GuidanceLogListProps {
  filteredLogs: GuidanceLogVO[];
  paginatedLogs: GuidanceLogVO[];
  logFilter: string;
  logPage: number;
  pageSize: number;
  onFilterChange: (value: string) => void;
  onPageChange: (page: number) => void;
  onViewDetail: (log: GuidanceLogVO) => void;
}

const GuidanceLogList: React.FC<GuidanceLogListProps> = ({
  filteredLogs,
  paginatedLogs,
  logFilter,
  logPage,
  pageSize,
  onFilterChange,
  onPageChange,
  onViewDetail,
}) => {
  return (
    <Card
      id="guidance-log-section"
      title={
        <Space>
          <HistoryOutlined style={{ color: '#409eff' }} />
          <span>师生指导日志</span>
        </Space>
      }
      extra={
        <Space>
          <Select
            size="small"
            value={logFilter}
            onChange={onFilterChange}
            style={{ width: 120 }}
            options={[
              { label: '全部类型', value: 'ALL' },
              { label: '提交', value: 'SUBMIT' },
              { label: '通过', value: 'PASS' },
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
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          {paginatedLogs.map((log, idx) => {
            const actionInfo =
              guidanceActionValueEnum[
                log.action as keyof typeof guidanceActionValueEnum
              ];
            const isReject =
              log.action.includes('RETURN') ||
              log.action.includes('REJECT');
            const isIssue =
              log.action.includes('ISSUE') ||
              log.action.includes('DOWNLOAD');
            const isApprove =
              log.action.includes('PASS') ||
              log.action.includes('APPROVE') ||
              log.action.includes('CONFIRM') ||
              log.action.includes('FINALIZE');
            const dotColor = isReject
              ? '#f56c6c'
              : isApprove
              ? '#67c23a'
              : isIssue
              ? '#909399'
              : '#409eff';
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
                      <Text style={{ fontSize: 14, color: '#606266' }}>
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
                            : isApprove
                            ? 'success'
                            : isIssue
                            ? 'default'
                            : 'blue'
                        }
                        style={{ fontSize: 12 }}
                      >
                        {isReject
                          ? '退回'
                          : isApprove
                          ? '通过'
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
                        <FileTextOutlined style={{ color: '#409eff' }} />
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
                  <div style={{ flexShrink: 0, marginLeft: 20 }}>
                    <Space size={16}>
                      <Button
                        type="link"
                        size="small"
                        icon={<EyeOutlined />}
                        onClick={() => onViewDetail(log)}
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
      {filteredLogs.length > pageSize && (
        <Pagination
          current={logPage}
          pageSize={pageSize}
          total={filteredLogs.length}
          onChange={onPageChange}
          size="small"
          style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}
          showTotal={(total) => `共 ${total} 条记录`}
        />
      )}
    </Card>
  );
};

export default GuidanceLogList;
