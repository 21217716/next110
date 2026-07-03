import { Table, Tag, Button, Empty, Space, Tooltip, Alert } from 'antd'
import { AimOutlined } from '@ant-design/icons'
import type { CommunicationClue } from '@/types'
import { useAlarmStore } from '@/stores/alarmStore'
import { formatDistance } from '@/utils/geo'

const RISK_COLOR: Record<string, string> = {
  高: 'red',
  中: 'orange',
  低: 'green',
}

/** 通信线索面板（右侧 Tab） */
export default function CommunicationCluePanel() {
  const clues = useAlarmStore((s) => s.communicationClues)
  const focusClue = useAlarmStore((s) => s.focusClue)

  return (
    <div className="comm-panel">
      <Alert
        type="warning"
        showIcon
        className="comm-compliance"
        message="合规提示 · 模拟数据"
        description="本功能为前端模拟演示数据。实际业务中，通信线索查询必须基于法定职责、审批授权、最小必要、全程留痕原则，不得用于非警务目的。"
      />

      {!clues.length ? (
        <Empty
          className="tab-empty"
          description="尚无通信线索。请在出警后通过「通信协查申请」依法授权查询"
        />
      ) : (
        <Table<CommunicationClue>
          rowKey="id"
          size="small"
          dataSource={clues}
          pagination={false}
          scroll={{ y: 280}}
          columns={[
            {
              title: '脱敏号码',
              dataIndex: 'phone',
              key: 'phone',
              width: 120,
              render: (p: string, r: CommunicationClue) => (
                <div>
                  <div className="comm-phone">{p}</div>
                  <div className="comm-carrier">{r.carrier}</div>
                </div>
              ),
            },
            {
              title: '线索类型',
              dataIndex: 'clueType',
              key: 'clueType',
              width: 90,
              render: (t: string) => <Tag color="cyan">{t}</Tag>,
            },
            {
              title: '关联基站',
              dataIndex: 'baseStationId',
              key: 'baseStationId',
              width: 90,
            },
            {
              title: '出现时间',
              dataIndex: 'appearTime',
              key: 'appearTime',
              width: 150,
            },
            {
              title: '距离',
              dataIndex: 'distance',
              key: 'distance',
              width: 90,
              render: (d: number) => formatDistance(d),
            },
            {
              title: '风险',
              dataIndex: 'riskLevel',
              key: 'riskLevel',
              width: 70,
              render: (r: string) => (
                <Tag color={RISK_COLOR[r] ?? 'default'}>{r}</Tag>
              ),
            },
            {
              title: '操作',
              key: 'action',
              width: 70,
              render: (_: unknown, r: CommunicationClue) => (
                <Tooltip title="地图定位">
                  <Button
                    size="small"
                    icon={<AimOutlined />}
                    onClick={() => focusClue(r.id)}
                  />
                </Tooltip>
              ),
            },
          ]}
          footer={() => (
            <Space>
              <span>共 {clues.length} 条线索</span>
              <Tag color="default">脱敏展示 · 模拟数据</Tag>
            </Space>
          )}
        />
      )}
    </div>
  )
}
