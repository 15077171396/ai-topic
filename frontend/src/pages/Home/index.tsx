import { Typography, Descriptions, Tag, Space } from 'antd';
import { ProCard } from '@ant-design/pro-components';
import { useUserStore } from '@/stores/userStore';

const { Title, Paragraph } = Typography;

export default function Home() {
  const username = useUserStore((s) => s.username);
  const realName = useUserStore((s) => s.realName);
  const deptName = useUserStore((s) => s.deptName);
  const majorName = useUserStore((s) => s.majorName);
  const quotaRemain = useUserStore((s) => s.quotaRemain);
  const roles = useUserStore((s) => s.roles);

  return (
    <>
      <ProCard
        title={<Title level={3} style={{ marginBottom: 0 }}>欢迎使用高校AI智能毕设管理系统</Title>}
        headerBordered
        bordered
      >
        <Paragraph type="secondary">
          本系统覆盖从课题申报、选题、过程指导、查重检测、盲审评阅到答辩归档的全生命周期管理。
        </Paragraph>
      </ProCard>

      <ProCard
        title="当前登录用户信息"
        headerBordered
        bordered
        style={{ marginTop: 16 }}
      >
        <Descriptions column={2} bordered>
          <Descriptions.Item label="用户名">{username || '-'}</Descriptions.Item>
          <Descriptions.Item label="真实姓名">{realName || '-'}</Descriptions.Item>
          <Descriptions.Item label="所属院系">{deptName || '-'}</Descriptions.Item>
          <Descriptions.Item label="所属专业">{majorName || '-'}</Descriptions.Item>
          <Descriptions.Item label="查重剩余次数">{quotaRemain ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="角色">
            <Space wrap>
              {roles && roles.length > 0
                ? roles.map((r) => <Tag key={r} color="blue">{r}</Tag>)
                : '-'}
            </Space>
          </Descriptions.Item>
        </Descriptions>
      </ProCard>
    </>
  );
}
