import { Button, Card, Col, Row, message } from 'antd';
import {
  BulbOutlined,
  HighlightOutlined,
  MessageOutlined,
  ScheduleOutlined,
} from '@ant-design/icons';

const AIWritingAssistant: React.FC = () => {
  return (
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
              'linear-gradient(135deg, #409eff 0%, #67c23a 100%)',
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
            onClick={() =>
              message.info('AI智能问答功能开发中')
            }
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
                color: '#409eff',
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
            onClick={() =>
              message.info('AI内容检查功能开发中')
            }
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
                color: '#409eff',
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
            onClick={() =>
              message.info('AI写作建议功能开发中')
            }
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
                color: '#409eff',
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
  );
};

export default AIWritingAssistant;
