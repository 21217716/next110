import { Descriptions, Tabs, Tag, Empty, Badge } from 'antd'
import {
  ProfileOutlined,
  VideoCameraOutlined,
  FileProtectOutlined,
  AimOutlined,
} from '@ant-design/icons'
import { useAlarmStore } from '@/stores/alarmStore'
import { mockBaseStations } from '@/mock'
import { formatDistance } from '@/utils/geo'
import CameraList from './CameraList'
import EvidenceList from './EvidenceList'
import CommunicationCluePanel from './CommunicationCluePanel'
import ResourceChart from './ResourceChart'

/** 右侧警情详情面板 */
export default function AlarmDetailPanel() {
  const {
    currentAlarm,
    relatedBaseStation,
    nearbyCameras,
    boundCameras,
    evidenceList,
    communicationClues,
    selectedRadius,
    evidenceStatus,
    communicationCheckStatus,
    dispatchStatus,
    callerPosition,
  } = useAlarmStore()

  const tabs = [
    {
      key: 'detail',
      label: (
        <span>
          <ProfileOutlined /> 警情详情
        </span>
      ),
      children: currentAlarm ? (
        <>
        <Descriptions
          column={1}
          size="small"
          className="alarm-desc"
          styles={{ label: { width: 110, color: '#a8c7ff' } }}
        >
          <Descriptions.Item label="警情编号">
            <span className="mono">{currentAlarm.alarmNo}</span>
          </Descriptions.Item>
          <Descriptions.Item label="报警手机号">
            <span className="mono">{currentAlarm.callerPhone}</span>
            <Tag className="mini-tag" color="default">脱敏</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="报警时间">{currentAlarm.alarmTime}</Descriptions.Item>
          <Descriptions.Item label="警情类型">
            <Tag color="red">{currentAlarm.alarmType}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="报警位置">{currentAlarm.locationName}</Descriptions.Item>
          <Descriptions.Item label="定位方式">
            {currentAlarm.locationSource || '—'}
          </Descriptions.Item>
          <Descriptions.Item label="定位精度">
            {currentAlarm.accuracy ? `${currentAlarm.accuracy} 米` : '—'}
          </Descriptions.Item>
          <Descriptions.Item label="关联基站">
            {relatedBaseStation ? (
              <span>
                <Tag color="blue">{relatedBaseStation.name}</Tag>
                <span className="dim">{relatedBaseStation.carrier} · 覆盖 {relatedBaseStation.coverageRadius}m · 信号 {relatedBaseStation.signalStrength}</span>
              </span>
            ) : (
              <span className="dim">待定位</span>
            )}
          </Descriptions.Item>
          <Descriptions.Item label="当前检索半径">
            {(selectedRadius / 1000).toFixed(1)} 公里
          </Descriptions.Item>
          <Descriptions.Item label="检索摄像头数量">{nearbyCameras.length} 个</Descriptions.Item>
          <Descriptions.Item label="已绑定摄像头数量">
            <Badge count={boundCameras.length} showZero style={{ backgroundColor: '#fa8c16' }} offset={[6, -2]} />
          </Descriptions.Item>
          <Descriptions.Item label="录像固化状态">
            <Tag color={evidenceStatus === '已固化' ? 'success' : evidenceStatus === '固化中' ? 'processing' : 'default'}>
              {evidenceStatus}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="通信协查状态">
            <Tag color={communicationCheckStatus === '已完成' ? 'success' : communicationCheckStatus === '审批中' ? 'processing' : 'default'}>
              {communicationCheckStatus}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="出警状态">
            <Tag color={dispatchStatus === '已出警' ? 'red' : 'default'}>{dispatchStatus}</Tag>
          </Descriptions.Item>
        </Descriptions>

        <ResourceChart />
        </>
      ) : (
        <Empty className="tab-empty" description="尚无警情，请在左侧点击「模拟报警」" />
      ),
    },
    {
      key: 'camera',
      label: (
        <span>
          <VideoCameraOutlined /> 摄像头资源
          {nearbyCameras.length > 0 && (
            <Badge count={nearbyCameras.length} style={{ backgroundColor: '#52c41a' }} offset={[8, -4]} />
          )}
        </span>
      ),
      children: <CameraList />,
    },
    {
      key: 'evidence',
      label: (
        <span>
          <FileProtectOutlined /> 证据文件
          {evidenceList.length > 0 && (
            <Badge count={evidenceList.length} style={{ backgroundColor: '#722ed1' }} offset={[8, -4]} />
          )}
        </span>
      ),
      children: <EvidenceList />,
    },
    {
      key: 'comm',
      label: (
        <span>
          <AimOutlined /> 通信线索
          {communicationClues.length > 0 && (
            <Badge count={communicationClues.length} style={{ backgroundColor: '#00e5ff' }} offset={[8, -4]} />
          )}
        </span>
      ),
      children: <CommunicationCluePanel />,
    },
  ]

  void callerPosition
  void mockBaseStations
  void formatDistance

  return (
    <div className="panel detail-panel">
      <div className="panel__header">
        <span className="panel__title">警情处置档案</span>
        <span className="panel__sub">
          {currentAlarm ? currentAlarm.alarmNo : 'NO ACTIVE ALARM'}
        </span>
      </div>
      <div className="panel__body detail-body">
        <Tabs defaultActiveKey="detail" items={tabs} className="detail-tabs" />
      </div>
    </div>
  )
}
