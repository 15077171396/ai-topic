import { ProTable, type ProColumns } from '@ant-design/pro-components';
import { Button, Popconfirm } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import Access from '@/components/Access';
import {
  documentStatusValueEnum,
  type DocumentPageVO,
} from '@/types/document';

interface StudentDocumentTableProps {
  dataSource: DocumentPageVO[];
  loading: boolean;
  current: number;
  size: number;
  total: number;
  onPageChange: (page: number, pageSize: number) => void;
  onIssue: () => void;
  onDetail: (record: DocumentPageVO) => void;
  onReview: (record: DocumentPageVO) => void;
  onWithdraw: (record: DocumentPageVO) => void;
}

// 判断任务书是否可审核：学生修改上传后待导师审核（SUBMITTED + lastModifiedBy=STUDENT）
const isReviewable = (record: DocumentPageVO): boolean => {
  return record.status === 'SUBMITTED' && record.lastModifiedBy === 'STUDENT';
};
// 判断是否可撤回：导师刚下达，学生尚未确认（SUBMITTED + lastModifiedBy=TEACHER）
const isWithdrawable = (record: DocumentPageVO): boolean => {
  return record.status === 'SUBMITTED' && record.lastModifiedBy === 'TEACHER';
};

const StudentDocumentTable: React.FC<StudentDocumentTableProps> = ({
  dataSource,
  loading,
  current,
  size,
  total,
  onPageChange,
  onIssue,
  onDetail,
  onReview,
  onWithdraw,
}) => {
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
      render: (_, record) => `v${record.docVersion}`,
    },
    {
      title: '提交时间',
      dataIndex: 'submitTime',
      valueType: 'dateTime',
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      valueType: 'dateTime',
    },
    {
      title: '操作',
      valueType: 'option',
      width: 240,
      render: (_, record) => [
        <a
          key="detail"
          onClick={() => {
            onDetail(record);
          }}
        >
          查看详情
        </a>,
        isReviewable(record) ? (
          <Access key="review" access="document:taskbook:review">
            <a
              onClick={() => {
                onReview(record);
              }}
            >
              审核
            </a>
          </Access>
        ) : null,
        isWithdrawable(record) ? (
          <Access key="withdraw" access="document:taskbook:withdraw">
            <Popconfirm
              title="确认撤回该任务书？"
              onConfirm={() => {
                onWithdraw(record);
              }}
            >
              <a>撤回</a>
            </Popconfirm>
          </Access>
        ) : null,
      ].filter(Boolean),
    },
  ];

  return (
    <ProTable<DocumentPageVO>
      headerTitle="任务书管理"
      rowKey="id"
      search={false}
      loading={loading}
      dataSource={dataSource}
      pagination={{
        current,
        pageSize: size,
        total,
        onChange: (page, pageSize) => {
          onPageChange(page, pageSize);
        },
      }}
      columns={columns}
      toolBarRender={() => [
        <Access key="issue" access="document:taskbook:issue">
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => onIssue()}
          >
            下达任务书
          </Button>
        </Access>,
      ]}
      options={false}
    />
  );
};

export default StudentDocumentTable;
