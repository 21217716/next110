import { Tag, Tooltip } from 'antd'
import {
  ExpandOutlined,
  CompressOutlined,
  MinusOutlined,
} from '@ant-design/icons'
import { useRef, useState } from 'react'
import VideoScreen, { type VideoEvidencePayload } from './VideoScreen'
import type { Camera } from '@/types'
import { formatDistance } from '@/utils/geo'

interface Props {
  /** 当前展示的摄像头（点选优先，否则最近 1 路） */
  camera: Camera
  /** 是否为距离最近的 1 路（影响标题文案） */
  isNearest?: boolean
  /** 当前设备是否已标注为固证设备 */
  isEvidence?: boolean
  /** 切换当前设备固证状态 */
  onToggleEvidence?: (cameraId: string) => void
  /** 提交当前设备固证材料 */
  onSubmitEvidence?: (payload: VideoEvidencePayload) => void
}

/** 视频监控浮层：可拖动、可最小化、可最大化、含录制/截图 */
export default function LiveVideoPanel({
  camera,
  isNearest,
  isEvidence,
  onToggleEvidence,
  onSubmitEvidence,
}: Props) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const [dragging, setDragging] = useState(false)
  const [maximized, setMaximized] = useState(false)
  const [minimized, setMinimized] = useState(false)
  const wallRef = useRef<HTMLDivElement>(null)

  // 拖动：mousedown 时直接注册 document 监听（避免 state/useEffect 时序问题）
  const onHeaderMouseDown = (e: React.MouseEvent) => {
    if (maximized || e.button !== 0) return
    const rect = wallRef.current!.getBoundingClientRect()
    const startX = e.clientX
    const startY = e.clientY
    const origX = rect.left
    const origY = rect.top
    setPos({ x: origX, y: origY })

    const move = (ev: MouseEvent) => {
      const w = wallRef.current?.offsetWidth ?? 460
      const h = wallRef.current?.offsetHeight ?? 420
      setPos({
        x: Math.max(0, Math.min(window.innerWidth - w, origX + ev.clientX - startX)),
        y: Math.max(50, Math.min(window.innerHeight - h, origY + ev.clientY - startY)),
      })
    }
    const up = () => {
      document.removeEventListener('mousemove', move)
      document.removeEventListener('mouseup', up)
      setDragging(false)
    }
    document.addEventListener('mousemove', move)
    document.addEventListener('mouseup', up)
    setDragging(true)
    e.preventDefault()
  }

  const onDoubleClick = () => {
    if (minimized) setMinimized(false)
    else setMaximized((m) => !m)
  }

  const toggleMinimized = () => {
    const next = !minimized
    if (next) setMaximized(false)
    setMinimized(next)
  }

  const toggleMaximized = () => {
    setMinimized(false)
    setMaximized((m) => !m)
  }

  const style: React.CSSProperties = maximized
    ? { left: 16, right: 16, top: 56, bottom: 16 }
    : pos
    ? { left: pos.x, top: pos.y, right: 'auto', bottom: 'auto' }
    : {}

  const cls = `live-panel${maximized ? ' is-max' : ''}${minimized ? ' is-min' : ''}${
    dragging ? ' is-drag' : ''
  }`

  return (
    <div ref={wallRef} className={cls} style={style}>
      <div
        className="live-panel__header"
        onMouseDown={onHeaderMouseDown}
        onDoubleClick={onDoubleClick}
        title={minimized ? '双击还原' : maximized ? '双击还原' : '拖动移动 / 双击最大化'}
      >
        <span className="live-panel__title">
          <span className="vw-drag">⋮⋮</span>
          <span className="live-panel__titleText">
            {isNearest ? '最近 1 路' : '点选监控'} · {camera.name}
          </span>
        </span>
        <span
          className="live-panel__actions"
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
        >
          <Tag color="green" className="vw-live">
            ● LIVE · {formatDistance(camera.distance)}
          </Tag>
          <Tooltip title={minimized ? '还原' : '最小化'}>
            <button
              type="button"
              className="vw-btn"
              aria-label={minimized ? '还原视频窗口' : '最小化视频窗口'}
              onClick={toggleMinimized}
            >
              <MinusOutlined />
            </button>
          </Tooltip>
          <Tooltip title={maximized ? '还原' : '最大化'}>
            <button
              type="button"
              className="vw-btn"
              aria-label={maximized ? '还原视频窗口' : '最大化视频窗口'}
              onClick={toggleMaximized}
            >
              {maximized ? <CompressOutlined /> : <ExpandOutlined />}
            </button>
          </Tooltip>
        </span>
      </div>

      <div className="live-panel__body">
        <div className="live-panel__meta">
          <div>
            <span>设备编号</span>
            <b>{camera.id}</b>
          </div>
          <div>
            <span>设备类型</span>
            <b>{camera.type}</b>
          </div>
          <div>
            <span>所属单位</span>
            <b>{camera.department}</b>
          </div>
          <div>
            <span>点位方向</span>
            <b>{camera.address} · {camera.direction}</b>
          </div>
        </div>
        <VideoScreen
          camera={camera}
          isEvidence={isEvidence}
          onToggleEvidence={onToggleEvidence}
          onSubmitEvidence={onSubmitEvidence}
        />
      </div>
    </div>
  )
}
