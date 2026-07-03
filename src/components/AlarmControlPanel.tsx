import { Button, Select, Segmented, Space, Steps, Alert, App } from 'antd'
import {
  PhoneOutlined,
  AimOutlined,
  SearchOutlined,
  CheckCircleOutlined,
  VideoCameraOutlined,
  SafetyCertificateOutlined,
  ReloadOutlined,
} from '@ant-design/icons'
import { useAlarmStore } from '@/stores/alarmStore'
import { useUiStore } from '@/stores/uiStore'
import { mockPhones } from '@/mock'
import { alarmTypeOptions } from '@/mock/alarms'

const RADIUS_OPTIONS = [
  { label: '1 公里', value: 1000 },
  { label: '3 公里', value: 3000 },
  { label: '5 公里', value: 5000 },
]

/** 左侧操作面板 */
export default function AlarmControlPanel() {
  const s = useAlarmStore()
  const openCommsApply = useUiStore((u) => u.openCommsApply)
  const { message } = App.useApp()

  const {
    selectedPhoneId,
    selectedAlarmType,
    selectedRadius,
    currentAlarm,
    located,
    dispatchStatus,
    evidenceStatus,
    communicationCheckStatus,
    nearbyCameras,
    boundCameras,
  } = s

  const canLocate = !!currentAlarm && !located
  const canSearch = located
  const canDispatch = located && dispatchStatus !== '已出警'
  const canEvidence =
    dispatchStatus === '已出警' && boundCameras.length > 0 && evidenceStatus !== '已固化'
  const canComms = !!currentAlarm && communicationCheckStatus !== '已完成'

  // 当前流程阶段
  const stepIdx = !currentAlarm
    ? -1
    : !located
    ? 0
    : nearbyCameras.length === 0
    ? 1
    : dispatchStatus !== '已出警'
    ? 2
    : evidenceStatus !== '已固化'
    ? 3
    : communicationCheckStatus !== '已完成'
    ? 4
    : 5

  return (
    <div className="panel control-panel">
      <div className="panel__header">
        <span className="panel__title">接警处置操作台</span>
        <span className="panel__sub">DEMO CONTROL</span>
      </div>

      <div className="panel__body">
        <Alert
          type="info"
          showIcon
          message="前端原型演示"
          description="所有数据均为前端 Mock 模拟，不接入真实 110、运营商与视频平台。"
          className="control-alert"
        />

        <Steps
          current={stepIdx}
          size="small"
          direction="vertical"
          items={[
            { title: '接警', description: currentAlarm ? currentAlarm.alarmNo : '待接警' },
            { title: '定位', description: located ? '已定位报警人' : '待定位' },
            { title: '检索', description: nearbyCameras.length ? `检索到 ${nearbyCameras.length} 个摄像头` : '待检索' },
            { title: '出警', description: dispatchStatus === '已出警' ? `已绑定 ${boundCameras.length}` : '待出警' },
            { title: '固化', description: evidenceStatus === '已固化' ? '已生成证据' : '待固化' },
            { title: '协查', description: communicationCheckStatus === '已完成' ? '已完成协查' : '待申请' },
          ]}
          className="control-steps"
        />

        <div className="form-row">
          <label>报警手机号</label>
          <Select
            value={selectedPhoneId}
            onChange={s.setSelectedPhoneId}
            style={{ width: '100%' }}
            options={mockPhones.map((p) => ({
              value: p.id,
              label: `${p.phone} · ${p.carrier} · ${p.riskTag}`,
            }))}
          />
        </div>

        <div className="form-row">
          <label>警情类型</label>
          <Select
            value={selectedAlarmType}
            onChange={s.setSelectedAlarmType}
            style={{ width: '100%' }}
            options={alarmTypeOptions.map((t) => ({ value: t, label: t }))}
          />
        </div>

        <div className="form-row">
          <label>检索半径</label>
          <Segmented
            value={selectedRadius}
            onChange={(v) => s.setSelectedRadius(Number(v))}
            options={RADIUS_OPTIONS}
            block
          />
        </div>

        <Space direction="vertical" style={{ width: '100%' }} size={8}>
          <Button
            type="primary"
            block
            icon={<PhoneOutlined />}
            onClick={() => {
              s.simulateAlarm()
              message.success('已模拟接警，警情工单已生成')
            }}
          >
            模拟报警
          </Button>

          <Space.Compact style={{ width: '100%' }}>
            <Button
              block
              icon={<AimOutlined />}
              disabled={!canLocate}
              onClick={() => {
                s.locatePhone()
                message.success('手机号定位完成，已关联最近基站')
              }}
            >
              一键定位
            </Button>
            <Button
              block
              icon={<SearchOutlined />}
              disabled={!canSearch}
              onClick={() => {
                s.searchNearbyCameras(selectedRadius)
                message.success(`已检索 ${selectedRadius / 1000} 公里范围内摄像头`)
              }}
            >
              摄像头检索
            </Button>
          </Space.Compact>

          <Space.Compact style={{ width: '100%' }}>
            <Button
              block
              type="primary"
              danger
              icon={<CheckCircleOutlined />}
              disabled={!canDispatch}
              onClick={() => {
                s.confirmDispatch()
                message.success('已确认出警，范围内在线摄像头已绑定警情工单')
              }}
            >
              确认出警
            </Button>
            <Button
              block
              icon={<VideoCameraOutlined />}
              disabled={!canEvidence}
              onClick={() => {
                s.startEvidenceRecord()
                message.success('录像固化完成，已生成证据文件')
              }}
            >
              启动录像固化
            </Button>
          </Space.Compact>

          <Button
            block
            icon={<SafetyCertificateOutlined />}
            disabled={!canComms}
            onClick={() => openCommsApply()}
            style={{ borderColor: '#00e5ff', color: '#00e5ff' }}
          >
            通信协查申请
          </Button>

          <Button
            block
            type="text"
            icon={<ReloadOutlined />}
            onClick={() => {
              s.resetDemo()
              message.info('已重置演示，可重新开始')
            }}
            className="reset-btn"
          >
            重置演示
          </Button>
        </Space>
      </div>
    </div>
  )
}
