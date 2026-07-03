import { useMemo } from 'react'
import { useAlarmStore } from '@/stores/alarmStore'
import { mockBaseStations } from '@/mock'
import { calculateDistance } from '@/utils/geo'

interface Metric {
  label: string
  value: string | number
  unit?: string
  color: string
  icon: string
}

/** 顶部统计指标条 */
export default function StatusCard() {
  const {
    currentAlarm,
    nearbyCameras,
    boundCameras,
    evidenceList,
    communicationClues,
    selectedRadius,
    callerPosition,
  } = useAlarmStore()

  const onlineCount = nearbyCameras.filter((c) => c.status === 'online').length
  const nearbyStationCount = useMemo(() => {
    if (!callerPosition) return mockBaseStations.length
    return mockBaseStations.filter(
      (b) =>
        calculateDistance(callerPosition.lat, callerPosition.lng, b.lat, b.lng) <=
        5000
    ).length
  }, [callerPosition])

  const metrics: Metric[] = [
    { label: '当前警情', value: currentAlarm ? 1 : 0, color: '#ff4d4f', icon: '警' },
    { label: '周边基站', value: nearbyStationCount, color: '#1677ff', icon: '站' },
    { label: '检索摄像头', value: nearbyCameras.length, color: '#52c41a', icon: '摄' },
    { label: '在线摄像头', value: onlineCount, color: '#13c2c2', icon: '在' },
    { label: '已绑定摄像头', value: boundCameras.length, color: '#fa8c16', icon: '绑' },
    { label: '已固化证据', value: evidenceList.length, color: '#722ed1', icon: '证' },
    { label: '通信线索', value: communicationClues.length, color: '#00e5ff', icon: '线' },
    {
      label: '当前检索半径',
      value: (selectedRadius / 1000).toFixed(1),
      unit: '公里',
      color: '#eb2f96',
      icon: '径',
    },
  ]

  return (
    <div className="status-row">
      {metrics.map((m) => (
        <div className="status-card" key={m.label} style={{ '--accent': m.color } as React.CSSProperties}>
          <div className="status-card__icon" style={{ background: `${m.color}22`, color: m.color, borderColor: `${m.color}66` }}>
            {m.icon}
          </div>
          <div className="status-card__body">
            <div className="status-card__value" style={{ color: m.color }}>
              {m.value}
              {m.unit && <span className="status-card__unit">{m.unit}</span>}
            </div>
            <div className="status-card__label">{m.label}</div>
          </div>
          <div className="status-card__bar" style={{ background: `linear-gradient(90deg, ${m.color}, transparent)` }} />
        </div>
      ))}
    </div>
  )
}
