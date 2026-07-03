import { Table, Tag, Button, Empty, Space, Tooltip } from 'antd'
import {
  FileExclamationOutlined,
  LockOutlined,
  EyeOutlined,
} from '@ant-design/icons'
import type { Evidence } from '@/types'
import { useAlarmStore } from '@/stores/alarmStore'

/** 证据文件列表（右侧 Tab） */
export default function EvidenceList() {
  const evidenceList = useAlarmStore((s) => s.evidenceList)

  if (!evidenceList.length) {
    return (
      <Empty
        className="tab-empty"
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description="尚无证据文件。请在出警后点击「启动录像固化」生成模拟证据"
      />
    )
  }

  const columns = [
    {
      title: '证据编号',
      dataIndex: 'id',
      key: 'id',
      width: 130,
      render: (id: string) => (
        <span className="ev-id">
          <LockOutlined /> {id.slice(-12)}
        </span>
      ),
    },
    {
      title: '摄像头',
      dataIndex: 'cameraName',
      key: 'cameraName',
      width: 150,
    },
    {
      title: '录像时段',
      key: 'time',
      width: 200,
      render: (_: unknown, r: Evidence) => (
        <div className="ev-time">
          <div>{r.startTime}</div>
          <div className="ev-time__sep">至 {r.endTime}</div>
        </div>
      ),
    },
    {
      title: '文件',
      key: 'file',
      width: 150,
      render: (_: unknown, r: Evidence) => (
        <div className="ev-file">
          <div className="ev-file__name" title={r.fileName}>
            <FileExclamationOutlined /> {r.fileName}
          </div>
          <div className="ev-file__meta">
            {r.fileSize} · <span title={r.hash}>{r.hash.slice(0, 18)}…</span>
          </div>
        </div>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (s: string) => (
        <Tag color={s === '已固化' ? 'success' : 'processing'}>{s}</Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 80,
      render: () => (
        <Tooltip title="查看证据详情">
          <Button size="small" icon={<EyeOutlined />} />
        </Tooltip>
      ),
    },
  ]

  return (
    <div className="evidence-list">
      <Table<Evidence>
        rowKey="id"
        size="small"
        dataSource={evidenceList}
        columns={columns}
        pagination={false}
        scroll={{ y: 320 }}
        footer={() => (
          <Space>
            <span>共 {evidenceList.length} 份证据</span>
            <Tag color="green">全部已固化</Tag>
          </Space>
        )}
      />
    </div>
  )
}
