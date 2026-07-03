import { Table, Tag, Button, Space, Empty, Tooltip } from 'antd'
import {
  EnvironmentOutlined,
  LinkOutlined,
  DisconnectOutlined,
  PlayCircleOutlined,
  VideoCameraOutlined,
} from '@ant-design/icons'
import type { Camera } from '@/types'
import { useAlarmStore } from '@/stores/alarmStore'
import { useUiStore } from '@/stores/uiStore'
import { formatDistance } from '@/utils/geo'
import { cameraColor } from '@/utils/mapOverlays'

/** 摄像头资源列表（右侧 Tab） */
export default function CameraList() {
  const nearbyCameras = useAlarmStore((s) => s.nearbyCameras)
  const selectedCameraId = useAlarmStore((s) => s.selectedCameraId)
  const selectCamera = useAlarmStore((s) => s.selectCamera)
  const toggleBind = useAlarmStore((s) => s.toggleBindCamera)
  const dispatchStatus = useAlarmStore((s) => s.dispatchStatus)
  const openVideoPreview = useUiStore((u) => u.openVideoPreview)

  if (!nearbyCameras.length) {
    return (
      <Empty
        className="tab-empty"
        description="尚未检索摄像头，请先在左侧完成「定位」并点击「摄像头检索」"
      />
    )
  }

  const columns = [
    {
      title: '摄像头',
      dataIndex: 'name',
      key: 'name',
      width: 180,
      render: (_: string, r: Camera) => {
        const { color } = cameraColor({
          status: r.status,
          bindStatus: r.bindStatus,
          importantLevel: r.importantLevel,
        })
        return (
          <Space size={6}>
            <span className="cam-dot" style={{ background: color }} />
            <div>
              <div className="cam-name">{r.name}</div>
              <div className="cam-sub">
                {r.type} · {r.resolution}
                {r.importantLevel === '重点' && (
                  <Tag color="purple" className="mini-tag">重点</Tag>
                )}
              </div>
            </div>
          </Space>
        )
      },
    },
    {
      title: '距离',
      dataIndex: 'distance',
      key: 'distance',
      width: 90,
      sorter: (a: Camera, b: Camera) => a.distance - b.distance,
      render: (d: number) => <span className="cam-distance">{formatDistance(d)}</span>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (_: string, r: Camera) => (
        <Space direction="vertical" size={2}>
          <Tag color={r.status === 'online' ? 'green' : 'default'}>
            {r.status === 'online' ? '在线' : '离线'}
          </Tag>
          {r.bindStatus && <Tag color="orange" className="mini-tag">已绑定</Tag>}
          {r.recording && <Tag color="red" className="mini-tag">录像固化</Tag>}
        </Space>
      ),
    },
    {
      title: '方向 / 单位',
      key: 'info',
      width: 160,
      render: (_: unknown, r: Camera) => (
        <div className="cam-info">
          <div><EnvironmentOutlined /> {r.direction}</div>
          <div className="cam-dept">{r.department}</div>
        </div>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      fixed: 'right' as const,
      render: (_: unknown, r: Camera) => (
        <Space size={4} wrap>
          <Tooltip title="地图定位">
            <Button
              size="small"
              type={selectedCameraId === r.id ? 'primary' : 'default'}
              icon={<EnvironmentOutlined />}
              onClick={() => selectCamera(r.id)}
            />
          </Tooltip>
          <Tooltip title={r.bindStatus ? '解绑' : '绑定警情工单'}>
            <Button
              size="small"
              danger={r.bindStatus}
              type={r.bindStatus ? 'default' : 'dashed'}
              disabled={r.status === 'offline' && !r.bindStatus}
              icon={r.bindStatus ? <DisconnectOutlined /> : <LinkOutlined />}
              onClick={() => toggleBind(r.id)}
            />
          </Tooltip>
          <Tooltip title="模拟播放">
            <Button
              size="small"
              disabled={r.status !== 'online'}
              icon={<PlayCircleOutlined />}
              onClick={() => openVideoPreview(r.id)}
            />
          </Tooltip>
        </Space>
      ),
    },
  ]

  return (
    <div className="camera-list">
      <Table<Camera>
        rowKey="id"
        size="small"
        dataSource={nearbyCameras}
        columns={columns}
        pagination={false}
        scroll={{ y: 320 }}
        rowClassName={(r) =>
          `camera-row${r.bindStatus ? ' camera-row--bound' : ''}${
            selectedCameraId === r.id ? ' camera-row--selected' : ''
          }`
        }
        onRow={(r) => ({
          onClick: () => selectCamera(r.id),
        })}
        footer={() => (
          <div className="camera-list__footer">
            <Space size={12}>
              <span>
                <VideoCameraOutlined /> 共 {nearbyCameras.length} 个
              </span>
              <span className="online">
                在线 {nearbyCameras.filter((c) => c.status === 'online').length}
              </span>
              <span className="bound">
                已绑定 {nearbyCameras.filter((c) => c.bindStatus).length}
              </span>
              {dispatchStatus !== '已出警' && (
                <span className="hint">点击「确认出警」自动绑定范围内在线摄像头</span>
              )}
            </Space>
          </div>
        )}
      />
    </div>
  )
}
