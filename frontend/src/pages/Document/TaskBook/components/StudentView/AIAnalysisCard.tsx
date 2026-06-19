import { Button, Card, message } from 'antd';
import { BulbOutlined, RobotOutlined } from '@ant-design/icons';

const AIAnalysisCard: React.FC = () => {
  return (
    <Card
      size="small"
      style={{
        background:
          'linear-gradient(135deg, #f0f9ff 0%, #f0f9eb 100%)',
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
              'linear-gradient(135deg, #409eff 0%, #67c23a 100%)',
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
                color: '#409eff',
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
            'linear-gradient(135deg, #409eff 0%, #67c23a 100%)',
          border: 'none',
        }}
      >
        一键生成优化建议
      </Button>
    </Card>
  );
};

export default AIAnalysisCard;
