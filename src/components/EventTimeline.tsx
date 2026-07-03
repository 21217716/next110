import { Tooltip } from 'antd'
import {
  BellOutlined,
  EnvironmentOutlined,
  ApiOutlined,
  AimOutlined,
  SearchOutlined,
  CheckCircleOutlined,
  LinkOutlined,
  VideoCameraOutlined,
  SafetyCertificateOutlined,
  FolderOpenOutlined,
} from '@ant-design/icons'
import { useAlarmStore } from '@/stores/alarmStore'
import type { TimelineEvent, TimelineEventStatus } from '@/types'

const ICON_MAP: Record<string, React.ReactNode> = {
  ev_alarm: <BellOutlined />,
  ev_locate: <EnvironmentOutlined />,
  ev_station: <ApiOutlined />,
  ev_gispoint: <AimOutlined />,
  ev_search: <SearchOutlined />,
  ev_dispatch: <CheckCircleOutlined />,
  ev_bind: <LinkOutlined />,
  ev_evidence: <VideoCameraOutlined />,
  ev_comcheck: <SafetyCertificateOutlined />,
  ev_archive: <FolderOpenOutlined />,
  ev_radius_change: <SearchOutlined />,
}

const COLOR_MAP: Record<TimelineEventStatus, string> = {
  done: '#52c41a',
  doing: '#1677ff',
  pending: '#5a6b8c',
  approval: '#faad14',
}

/** 底部警情处置时间轴（水平流程条，一屏展示全部步骤） */
export default function EventTimeline() {
  const events = useAlarmStore((s) => s.timelineEvents)

  const doneCount = events.filter((e) => e.status === 'done').length
  // 进度按核心 10 步计算
  const coreDone = events.filter(
    (e) => e.status === 'done' && e.id !== 'ev_radius_change'
  ).length
  const progress = Math.round((coreDone / 10) * 100)
  void doneCount

  return (
    <div className="timeline-bar">
      <div className="timeline-bar__header">
        <span className="panel__title">警情处置流程时间轴</span>
        <span className="timeline-progress">
          流程进度
          <span className="timeline-progress__bar">
            <span className="timeline-progress__fill" style={{ width: `${progress}%` }} />
          </span>
          <b>{progress}%</b>
          <span className="timeline-step-count">
            （已完成 {coreDone} / 10 步）
          </span>
        </span>
      </div>
      <div className="h-timeline">
        {events.map((e: TimelineEvent, i: number) => {
          const color = COLOR_MAP[e.status]
          const isLast = i === events.length - 1
          const isRadius = e.id === 'ev_radius_change'
          return (
            <Tooltip
              key={e.id}
              title={
                <div>
                  <div>{e.title}</div>
                  {e.description && <div style={{ opacity: 0.8 }}>{e.description}</div>}
                  {e.time && <div style={{ opacity: 0.7, fontFamily: 'monospace' }}>{e.time}</div>}
                </div>
              }
            >
              <div
                className={`h-tl-node h-tl-node--${e.status}${isRadius ? ' h-tl-node--note' : ''}`}
              >
                <div className="h-tl-node__track">
                  <div className="h-tl-node__dot" style={{ color, borderColor: color }}>
                    {isRadius ? <SearchOutlined /> : ICON_MAP[e.id]}
                  </div>
                  {!isLast && (
                    <div
                      className="h-tl-node__line"
                      style={{
                        background:
                          e.status === 'done'
                            ? 'linear-gradient(90deg,#52c41a,rgba(82,196,26,0.15))'
                            : 'rgba(90,107,140,0.3)',
                      }}
                    />
                  )}
                </div>
                <div className="h-tl-node__title" style={{ color: e.status === 'pending' ? '#7d8ba8' : '#eaf3ff' }}>
                  {e.title}
                </div>
                {e.time && <div className="h-tl-node__time">{e.time.slice(11)}</div>}
                {e.status === 'doing' && <span className="h-tl-pulse" />}
              </div>
            </Tooltip>
          )
        })}
      </div>
    </div>
  )
}
