import { useEffect, useLayoutEffect, useRef, useState, useMemo } from 'react'
import type { MapOverlays, MapMarker } from '@/utils/mapOverlays'
import { cameraColor } from '@/utils/mapOverlays'
import type { Camera, CommunicationClue } from '@/types'
import { formatDistance } from '@/utils/geo'

interface Props {
  overlays: MapOverlays
  caller: { lng: number; lat: number } | null
  radius: number
  selectedCameraId: string | null
  clues: CommunicationClue[]
  onSelectCamera: (id: string) => void
  onFocusClue: (id: string) => void
}

interface Size {
  w: number
  h: number
}

const M_PER_DEG = 111320

/** 经纬度 → 像素投影（保持真实长宽比，圆形不变形） */
function useProjection(
  overlays: MapOverlays,
  caller: Props['caller'],
  radius: number,
  size: Size
) {
  return useMemo(() => {
    const pts: { lng: number; lat: number }[] = []
    overlays.markers.forEach((m) => pts.push({ lng: m.lng, lat: m.lat }))
    overlays.circles.forEach((c) => pts.push({ lng: c.lng, lat: c.lat }))
    if (pts.length === 0 && caller) pts.push(caller)

    let minLng = Infinity,
      maxLng = -Infinity,
      minLat = Infinity,
      maxLat = -Infinity
    pts.forEach((p) => {
      minLng = Math.min(minLng, p.lng)
      maxLng = Math.max(maxLng, p.lng)
      minLat = Math.min(minLat, p.lat)
      maxLat = Math.max(maxLat, p.lat)
    })

    // 报警点扩展检索半径
    if (caller && radius > 0) {
      const latMid = ((maxLat + minLat) / 2 || caller.lat) * (Math.PI / 180)
      const dLat = (radius / M_PER_DEG) * 1.2
      const dLng = (radius / (M_PER_DEG * Math.cos(latMid))) * 1.2
      minLng = Math.min(minLng, caller.lng - dLng)
      maxLng = Math.max(maxLng, caller.lng + dLng)
      minLat = Math.min(minLat, caller.lat - dLat)
      maxLat = Math.max(maxLat, caller.lat + dLat)
    }

    if (!isFinite(minLng)) {
      minLng = 126.61
      maxLng = 126.65
      minLat = 45.75
      maxLat = 45.79
    }
    if (maxLng - minLng < 0.005) {
      minLng -= 0.005
      maxLng += 0.005
    }
    if (maxLat - minLat < 0.005) {
      minLat -= 0.005
      maxLat += 0.005
    }

    const spanLng = maxLng - minLng
    const spanLat = maxLat - minLat
    const latMid = ((minLat + maxLat) / 2) * (Math.PI / 180)
    const cosLat = Math.cos(latMid)
    const realW = spanLng * M_PER_DEG * cosLat
    const realH = spanLat * M_PER_DEG
    const w = Math.max(size.w, 1)
    const h = Math.max(size.h, 1)
    const scale = Math.min(w / realW, h / realH)
    const contentW = realW * scale
    const contentH = realH * scale
    const offX = (w - contentW) / 2
    const offY = (h - contentH) / 2

    const project = (lng: number, lat: number) => ({
      x: offX + (lng - minLng) * M_PER_DEG * cosLat * scale,
      y: offY + (maxLat - lat) * M_PER_DEG * scale,
    })
    const radiusPx = (m: number) => m * scale

    return { project, radiusPx, w, h }
  }, [overlays, caller, radius, size])
}

/** 摄像头图标（小相机 SVG） */
function CameraGlyph({ color }: { color: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <rect x="2" y="6" width="14" height="11" rx="2" fill={color} />
      <path d="M16 10l5-3v10l-5-3z" fill={color} />
      <circle cx="9" cy="11.5" r="2.4" fill="rgba(0,0,0,0.55)" />
    </svg>
  )
}

/** 基站塔图标 */
function StationGlyph() {
  return (
    <svg width="18" height="20" viewBox="0 0 24 28" fill="none">
      <path d="M12 2 L16 24 L8 24 Z" fill="#1677ff" stroke="#7fb2ff" strokeWidth="1" />
      <path d="M5 6 Q1 12 5 18" stroke="#5b8cff" strokeWidth="1.4" fill="none" />
      <path d="M19 6 Q23 12 19 18" stroke="#5b8cff" strokeWidth="1.4" fill="none" />
      <circle cx="12" cy="4" r="2" fill="#69b1ff" />
    </svg>
  )
}

function ClueGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="8" r="6" fill="#00e5ff" fillOpacity="0.25" stroke="#00e5ff" strokeWidth="1.5" />
      <circle cx="8" cy="8" r="2.5" fill="#00e5ff" />
    </svg>
  )
}

export default function MockMapCanvas({
  overlays,
  caller,
  radius,
  selectedCameraId,
  clues,
  onSelectCamera,
  onFocusClue,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<Size>({ w: 0, h: 0 })

  useLayoutEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () =>
      setSize({ w: el.clientWidth, h: el.clientHeight })
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const { project, radiusPx, w, h } = useProjection(
    overlays,
    caller,
    radius,
    size
  )

  // 自动聚焦动画 key
  const [pulseKey, setPulseKey] = useState(0)
  useEffect(() => {
    setPulseKey((k) => k + 1)
  }, [overlays.focus?.lng, overlays.focus?.lat])

  // InfoWindow 目标：优先选中的摄像头 / 线索 / 报警人
  const infoTarget = useMemo(() => {
    if (overlays.focus?.type === 'clue') {
      const c = clues.find((x) => x.id === overlays.focus!.clueId)
      if (c) return { kind: 'clue' as const, data: c }
    }
    const camMarker = overlays.markers.find(
      (m) => m.type === 'camera' && m.selected
    )
    if (camMarker?.camera) return { kind: 'camera' as const, data: camMarker.camera, marker: camMarker }
    if (caller) return { kind: 'caller' as const }
    return null
  }, [overlays, clues, caller, selectedCameraId])

  const infoPos = useMemo(() => {
    if (!infoTarget) return null
    if (infoTarget.kind === 'camera') {
      const m = infoTarget.marker
      return project(m.lng, m.lat)
    }
    if (infoTarget.kind === 'clue') {
      return project(infoTarget.data.lng, infoTarget.data.lat)
    }
    if (infoTarget.kind === 'caller' && caller) return project(caller.lng, caller.lat)
    return null
  }, [infoTarget, project, caller])

  return (
    <div className="mock-map" ref={containerRef} key={pulseKey % 2}>
      {/* 背景网格 + 地图底纹 */}
      <svg className="mock-map__bg" width={w} height={h}>
        <defs>
          <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M48 0H0V48" fill="none" stroke="rgba(64,120,200,0.10)" strokeWidth="1" />
          </pattern>
          <radialGradient id="vignette" cx="50%" cy="50%" r="75%">
            <stop offset="60%" stopColor="rgba(8,20,42,0)" />
            <stop offset="100%" stopColor="rgba(2,8,20,0.85)" />
          </radialGradient>
        </defs>
        <rect width={w} height={h} fill="#06122b" />
        <rect width={w} height={h} fill="url(#grid)" />
        {/* 装饰道路 */}
        <g stroke="rgba(70,130,220,0.18)" strokeWidth="3" fill="none">
          <path d={`M0 ${h * 0.62} L${w} ${h * 0.46}`} />
          <path d={`M${w * 0.3} 0 L${w * 0.55} ${h}`} />
          <path d={`M${w * 0.05} ${h * 0.2} L${w} ${h * 0.78}`} />
        </g>
        {/* 松花江装饰 */}
        <path
          d={`M0 ${h * 0.9} Q${w * 0.4} ${h * 0.78} ${w} ${h * 0.92}`}
          stroke="rgba(40,110,180,0.45)"
          strokeWidth="14"
          fill="none"
          strokeLinecap="round"
        />
        <rect width={w} height={h} fill="url(#vignette)" />
      </svg>

      {/* 叠加层：圆 / 线 */}
      <svg className="mock-map__overlay" width={w} height={h}>
        {/* 覆盖圆 */}
        {overlays.circles
          .filter((c) => c.kind === 'coverage')
          .map((c) => {
            const p = project(c.lng, c.lat)
            return (
              <circle
                key={c.id}
                cx={p.x}
                cy={p.y}
                r={radiusPx(c.radius)}
                fill="rgba(22,119,255,0.06)"
                stroke="rgba(22,119,255,0.55)"
                strokeWidth="1.5"
                strokeDasharray="6 5"
                style={{ transition: 'all .5s ease' }}
              />
            )
          })}
        {/* 连线 */}
        {overlays.lines.map((l) => {
          const a = project(l.from[0], l.from[1])
          const b = project(l.to[0], l.to[1])
          const color =
            l.kind === 'station'
              ? 'rgba(111,167,255,0.7)'
              : l.kind === 'camera'
              ? 'rgba(250,140,22,0.65)'
              : 'rgba(0,229,255,0.55)'
          return (
            <line
              key={l.id}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={color}
              strokeWidth={l.kind === 'station' ? 2 : 1.4}
              strokeDasharray={l.kind === 'clue' ? '4 4' : undefined}
              style={{ transition: 'all .5s ease' }}
            />
          )
        })}
        {/* 检索半径圆 */}
        {overlays.circles
          .filter((c) => c.kind === 'search')
          .map((c) => {
            const p = project(c.lng, c.lat)
            return (
              <g key={c.id} style={{ transition: 'all .5s ease' }}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={radiusPx(c.radius)}
                  fill="rgba(0,229,255,0.07)"
                  stroke="rgba(0,229,255,0.85)"
                  strokeWidth="2"
                />
                {c.label && (
                  <text
                    x={p.x}
                    y={p.y - radiusPx(c.radius) - 6}
                    textAnchor="middle"
                    fill="#9fe9ff"
                    fontSize="12"
                    style={{ letterSpacing: 1 }}
                  >
                    {c.label}
                  </text>
                )}
              </g>
            )
          })}
      </svg>

      {/* 标记层（HTML，便于美化与交互） */}
      <div className="mock-map__markers">
        {overlays.markers.map((m) => {
          const p = project(m.lng, m.lat)
          return (
            <Marker
              key={m.id}
              marker={m}
              x={p.x}
              y={p.y}
              onClick={() => {
                if (m.type === 'camera') onSelectCamera(m.id.replace('camera-', ''))
                else if (m.type === 'clue') onFocusClue(m.clueId!)
              }}
            />
          )
        })}
      </div>

      {/* InfoWindow */}
      {infoTarget && infoPos && (
        <InfoWindow
          x={infoPos.x}
          y={infoPos.y}
          w={w}
          h={h}
          target={infoTarget}
        />
      )}

      {/* 扫描雷达效果（报警点附近） */}
      {caller && (
        <div
          className="radar-sweep"
          style={{ left: project(caller.lng, caller.lat).x, top: project(caller.lng, caller.lat).y }}
        />
      )}
    </div>
  )
}

function Marker({
  marker,
  x,
  y,
  onClick,
}: {
  marker: MapMarker
  x: number
  y: number
  onClick: () => void
}) {
  const style: React.CSSProperties = {
    left: x,
    top: y,
    transform: 'translate(-50%, -100%)',
    transition: 'left .5s ease, top .5s ease',
  }

  if (marker.type === 'caller') {
    return (
      <div className="map-marker map-marker--caller" style={style} onClick={onClick}>
        <div className="caller-pulse" />
        <div className="caller-dot" />
        <div className="map-marker__label caller-label">报警人</div>
      </div>
    )
  }

  if (marker.type === 'station') {
    return (
      <div className="map-marker map-marker--station" style={style} onClick={onClick}>
        <StationGlyph />
        <div className="map-marker__label station-label">{marker.label}</div>
      </div>
    )
  }

  if (marker.type === 'clue') {
    return (
      <div className="map-marker map-marker--clue" style={style} onClick={onClick}>
        <div className="clue-pulse" />
        <ClueGlyph />
      </div>
    )
  }

  // camera
  const { color } = cameraColor({
    status: marker.online ? 'online' : 'offline',
    bindStatus: marker.bound,
    importantLevel: marker.important ? '重点' : '普通',
  })
  return (
    <div
      className={`map-marker map-marker--camera${marker.selected ? ' is-selected' : ''}${marker.bound ? ' is-bound' : ''}`}
      style={style}
      onClick={onClick}
    >
      {marker.recording && <span className="rec-badge">REC</span>}
      {marker.bound && <span className="bound-ring" />}
      <div className="camera-pin" style={{ background: color }}>
        <CameraGlyph color="#fff" />
      </div>
      <div className="map-marker__label camera-label" style={{ borderColor: color }}>
        {marker.label}
      </div>
    </div>
  )
}

function InfoWindow({
  x,
  y,
  w,
  h,
  target,
}: {
  x: number
  y: number
  w: number
  h: number
  target:
    | { kind: 'camera'; data: Camera }
    | { kind: 'clue'; data: CommunicationClue }
    | { kind: 'caller' }
}) {
  // 定位到标记上方，超界则翻转到下方 / 调整左右
  const above = y > 160
  const leftClamped = Math.min(Math.max(x, 120), w - 120)
  const style: React.CSSProperties = {
    left: leftClamped,
    top: above ? y - 18 : y + 18,
    transform: above ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
  }

  let content: React.ReactNode
  if (target.kind === 'camera') {
    const c = target.data
    content = (
      <>
        <div className="iw__title">
          <span className="iw__cam-dot" style={{ background: cameraColor({ status: c.status, bindStatus: c.bindStatus, importantLevel: c.importantLevel }).color }} />
          {c.name}
        </div>
        <div className="iw__row"><span>状态</span><b style={{ color: c.status === 'online' ? '#52c41a' : '#8c8c8c' }}>{c.status === 'online' ? '在线' : '离线'}</b></div>
        <div className="iw__row"><span>距离报警点</span><b>{formatDistance(c.distance)}</b></div>
        <div className="iw__row"><span>方向</span><b>{c.direction}</b></div>
        <div className="iw__row"><span>所属单位</span><b>{c.department}</b></div>
        <div className="iw__row"><span>类型 / 级别</span><b>{c.type} · {c.importantLevel}</b></div>
        {c.bindStatus && <div className="iw__tag">已绑定警情工单</div>}
        {c.recording && <div className="iw__tag iw__tag--rec">录像固化中</div>}
      </>
    )
  } else if (target.kind === 'clue') {
    const c = target.data
    content = (
      <>
        <div className="iw__title"><span className="iw__cam-dot" style={{ background: '#00e5ff' }} />通信线索 · 模拟数据</div>
        <div className="iw__row"><span>脱敏号码</span><b>{c.phone}</b></div>
        <div className="iw__row"><span>运营商</span><b>{c.carrier}</b></div>
        <div className="iw__row"><span>线索类型</span><b>{c.clueType}</b></div>
        <div className="iw__row"><span>风险等级</span><b style={{ color: c.riskLevel === '高' ? '#ff4d4f' : c.riskLevel === '中' ? '#faad14' : '#52c41a' }}>{c.riskLevel}</b></div>
        <div className="iw__row"><span>距离报警点</span><b>{formatDistance(c.distance)}</b></div>
        <div className="iw__row"><span>出现时间</span><b>{c.appearTime}</b></div>
        <div className="iw__compliance">脱敏展示 · 依法授权查询</div>
      </>
    )
  } else {
    content = (
      <>
        <div className="iw__title"><span className="iw__cam-dot" style={{ background: '#ff4d4f' }} />报警人位置</div>
        <div className="iw__row"><span>定位方式</span><b>手机信令定位</b></div>
        <div className="iw__row"><span>展示</span><b>脱敏号码</b></div>
        <div className="iw__compliance">点击「一键定位」查看关联基站</div>
      </>
    )
  }

  return (
    <div className="map-infowindow" style={style}>
      {content}
      <span className={`iw__arrow ${above ? 'up' : 'down'}`} />
    </div>
  )
}
