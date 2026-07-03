import { useEffect, useMemo, useRef } from 'react'
import { useAlarmStore } from '@/stores/alarmStore'
import { buildOverlays, cameraColor } from '@/utils/mapOverlays'
import { formatDistance } from '@/utils/geo'
import { useAMap } from './useAMap'
import MockMapCanvas from './MockMapCanvas'
import MapLegend from './MapLegend'
import type { MapOverlays, MapMarker } from '@/utils/mapOverlays'

/** 根据检索半径选择 AMap 缩放级别 */
function zoomForRadius(r: number): number {
  if (r <= 1000) return 14
  if (r <= 3000) return 12
  return 11
}

/** 构造 AMap Marker 的 HTML 内容（与 Mock 后端视觉一致） */
function markerContent(m: MapMarker): string {
  if (m.type === 'caller') {
    return `<div class="map-marker map-marker--caller am-callout">
      <div class="caller-pulse"></div><div class="caller-dot"></div>
      <div class="map-marker__label caller-label">报警人</div></div>`
  }
  if (m.type === 'station') {
    return `<div class="map-marker map-marker--station am-callout">
      <svg width="18" height="20" viewBox="0 0 24 28"><path d="M12 2 L16 24 L8 24 Z" fill="#1677ff" stroke="#7fb2ff" stroke-width="1"/><path d="M5 6 Q1 12 5 18" stroke="#5b8cff" stroke-width="1.4" fill="none"/><path d="M19 6 Q23 12 19 18" stroke="#5b8cff" stroke-width="1.4" fill="none"/><circle cx="12" cy="4" r="2" fill="#69b1ff"/></svg>
      <div class="map-marker__label station-label">${m.label}</div></div>`
  }
  if (m.type === 'clue') {
    return `<div class="map-marker map-marker--clue am-callout"><div class="clue-pulse"></div>
      <svg width="14" height="14" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="rgba(0,229,255,0.25)" stroke="#00e5ff" stroke-width="1.5"/><circle cx="8" cy="8" r="2.5" fill="#00e5ff"/></svg></div>`
  }
  // camera
  const { color } = cameraColor({
    status: m.online ? 'online' : 'offline',
    bindStatus: m.bound,
    importantLevel: m.important ? '重点' : '普通',
  })
  const rec = m.recording ? '<span class="rec-badge">REC</span>' : ''
  const bound = m.bound ? '<span class="bound-ring"></span>' : ''
  const sel = m.selected ? ' is-selected' : ''
  const boundCls = m.bound ? ' is-bound' : ''
  return `<div class="map-marker map-marker--camera${sel}${boundCls} am-callout">${rec}${bound}
    <div class="camera-pin" style="background:${color}">
      <svg width="16" height="16" viewBox="0 0 24 24"><rect x="2" y="6" width="14" height="11" rx="2" fill="#fff"/><path d="M16 10l5-3v10l-5-3z" fill="#fff"/><circle cx="9" cy="11.5" r="2.4" fill="rgba(0,0,0,0.55)"/></svg>
    </div>
    <div class="map-marker__label camera-label" style="border-color:${color}">${m.label}</div></div>`
}

function AMapView({
  amap,
  overlays,
  callerPosition,
  radius,
  onSelectCamera,
  onFocusClue,
}: {
  amap: any
  overlays: MapOverlays
  callerPosition: { lng: number; lat: number } | null
  radius: number
  onSelectCamera: (id: string) => void
  onFocusClue: (id: string) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<any>(null)
  const layersRef = useRef<any[]>([])
  const infoRef = useRef<any>(null)
  const lastFocusRef = useRef<string>('')

  // 初始化地图（仅一次）
  useEffect(() => {
    if (!containerRef.current || !amap) return
    const map = new amap.Map(containerRef.current, {
      zoom: 13,
      center: callerPosition
        ? [callerPosition.lng, callerPosition.lat]
        : [126.642464, 45.756967],
      mapStyle: 'amap://styles/dark',
      resizeEnable: true,
      features: ['bg', 'road', 'building'],
    })
    mapRef.current = map
    infoRef.current = new amap.InfoWindow({
      isCustom: true,
      offset: new amap.Pixel(0, -12),
      anchor: 'bottom-center',
    })
    return () => {
      map?.destroy?.()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amap])

  // 叠加层更新
  useEffect(() => {
    const map = mapRef.current
    if (!map || !amap) return

    // 清理上一轮
    layersRef.current.forEach((l) => map.remove(l))
    layersRef.current = []
    infoRef.current?.close()

    // 圆形覆盖物
    overlays.circles.forEach((c) => {
      const circle = new amap.Circle({
        center: [c.lng, c.lat],
        radius: c.radius,
        fillOpacity: c.kind === 'search' ? 0.08 : 0.06,
        fillColor: c.kind === 'search' ? '#00e5ff' : '#1677ff',
        strokeColor: c.kind === 'search' ? '#00e5ff' : '#1677ff',
        strokeWeight: c.kind === 'search' ? 2 : 1.5,
        strokeOpacity: 0.85,
        strokeStyle: c.kind === 'coverage' ? 'dashed' : 'solid',
        strokeDasharray: [6, 5],
        zIndex: c.kind === 'search' ? 20 : 10,
      })
      map.add(circle)
      layersRef.current.push(circle)
    })

    // 连线
    overlays.lines.forEach((l) => {
      const color =
        l.kind === 'station'
          ? '#6fa7ff'
          : l.kind === 'camera'
          ? '#fa8c16'
          : '#00e5ff'
      const line = new amap.Polyline({
        path: [
          [l.from[0], l.from[1]],
          [l.to[0], l.to[1]],
        ],
        strokeColor: color,
        strokeWeight: l.kind === 'station' ? 2 : 1.6,
        strokeOpacity: 0.7,
        strokeStyle: l.kind === 'clue' ? 'dashed' : 'solid',
        strokeDasharray: [4, 4],
      })
      map.add(line)
      layersRef.current.push(line)
    })

    // 标记
    overlays.markers.forEach((m) => {
      const marker = new amap.Marker({
        position: [m.lng, m.lat],
        content: markerContent(m),
        offset: new amap.Pixel(0, -10),
        anchor: 'bottom-center',
        zIndex: m.type === 'caller' ? 200 : m.type === 'station' ? 150 : 100,
      })
      marker.on('click', () => {
        if (m.type === 'camera') onSelectCamera(m.id.replace('camera-', ''))
        else if (m.type === 'clue') onFocusClue(m.clueId!)
        openInfo(m)
      })
      // 默认报警人/选中摄像头打开 InfoWindow
      if (m.type === 'caller') {
        setTimeout(() => openInfo(m), 50)
      }
      map.add(marker)
      layersRef.current.push(marker)

      function openInfo(mm: MapMarker) {
        infoRef.current?.setContent(buildInfoHtml(mm))
        infoRef.current?.open(map, [mm.lng, mm.lat])
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overlays, amap])

  // 视角联动：报警定位 / 聚焦
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const f = overlays.focus
    const key = f ? `${f.lng.toFixed(5)},${f.lat.toFixed(5)},${f.type}` : ''
    if (key && f && key !== lastFocusRef.current) {
      lastFocusRef.current = key
      if (f.type === 'caller') {
        map.setZoomAndCenter(zoomForRadius(radius), [f.lng, f.lat])
      } else {
        map.setZoomAndCenter(16, [f.lng, f.lat])
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overlays.focus, radius])

  return <div className="amap-container" ref={containerRef} />
}

function buildInfoHtml(m: MapMarker): string {
  if (m.type === 'caller') {
    return `<div class="map-infowindow iw-amap">
      <div class="iw__title"><span class="iw__cam-dot" style="background:#ff4d4f"></span>报警人位置</div>
      <div class="iw__row"><span>定位方式</span><b>手机信令定位</b></div>
      <div class="iw__compliance">点击「一键定位」查看关联基站</div></div>`
  }
  if (m.type === 'station') {
    return `<div class="map-infowindow iw-amap">
      <div class="iw__title"><span class="iw__cam-dot" style="background:#1677ff"></span>${m.label}</div>
      <div class="iw__row"><span>类型</span><b>通信基站</b></div></div>`
  }
  if (m.type === 'clue') {
    return `<div class="map-infowindow iw-amap">
      <div class="iw__title"><span class="iw__cam-dot" style="background:#00e5ff"></span>通信线索 · 模拟数据</div>
      <div class="iw__row"><span>脱敏号码</span><b>${m.label.split('（')[0]}</b></div>
      <div class="iw__compliance">脱敏展示 · 依法授权查询</div></div>`
  }
  const c = m.camera
  if (!c) return ''
  const { color } = cameraColor({ status: c.status, bindStatus: c.bindStatus, importantLevel: c.importantLevel })
  return `<div class="map-infowindow iw-amap">
    <div class="iw__title"><span class="iw__cam-dot" style="background:${color}"></span>${c.name}</div>
    <div class="iw__row"><span>状态</span><b style="color:${c.status === 'online' ? '#52c41a' : '#8c8c8c'}">${c.status === 'online' ? '在线' : '离线'}</b></div>
    <div class="iw__row"><span>距离报警点</span><b>${formatDistance(c.distance)}</b></div>
    <div class="iw__row"><span>方向</span><b>${c.direction}</b></div>
    <div class="iw__row"><span>所属单位</span><b>${c.department}</b></div>
    <div class="iw__row"><span>类型 / 级别</span><b>${c.type} · ${c.importantLevel}</b></div>
    ${c.bindStatus ? '<div class="iw__tag">已绑定警情工单</div>' : ''}
    ${c.recording ? '<div class="iw__tag iw__tag--rec">录像固化中</div>' : ''}</div>`
}

export default function GisMap() {
  const state = useAlarmStore()
  const overlays = useMemo(
    () => buildOverlays(state),
    // 依赖关键状态变化
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      state.currentAlarm,
      state.located,
      state.relatedBaseStation,
      state.callerPosition,
      state.focusPoint,
      state.selectedRadius,
      state.selectedCameraId,
      state.nearbyCameras,
      state.boundCameras,
      state.communicationClues,
    ]
  )

  const { status, amap } = useAMap()
  const useRealMap = status === 'ready' && !!amap

  const onSelectCamera = useAlarmStore((s) => s.selectCamera)
  const onFocusClue = useAlarmStore((s) => s.focusClue)

  return (
    <div className="gis-map">
      {useRealMap ? (
        <AMapView
          amap={amap}
          overlays={overlays}
          callerPosition={state.callerPosition}
          radius={state.selectedRadius}
          onSelectCamera={onSelectCamera}
          onFocusClue={onFocusClue}
        />
      ) : (
        <MockMapCanvas
          overlays={overlays}
          caller={state.callerPosition}
          radius={state.located ? state.selectedRadius : 0}
          selectedCameraId={state.selectedCameraId}
          clues={state.communicationClues}
          onSelectCamera={onSelectCamera}
          onFocusClue={onFocusClue}
        />
      )}

      {/* 右上角图例 */}
      <MapLegend />

      {/* Mock 模式提示 */}
      {status === 'no-key' && (
        <div className="map-mode-banner">
          <div className="map-mode-banner__title">Mock 演示模式</div>
          <div className="map-mode-banner__desc">
            请配置 <code>VITE_AMAP_KEY</code> 后启用真实 GIS 地图能力，当前页面使用模拟地图渲染，所有数据均为前端 Mock。
          </div>
        </div>
      )}
      {status === 'error' && (
        <div className="map-mode-banner map-mode-banner--error">
          <div className="map-mode-banner__title">地图加载失败</div>
          <div className="map-mode-banner__desc">
            高德地图加载异常（请检查 Key 与域名白名单），已自动回退 Mock 演示模式。
          </div>
        </div>
      )}
      {status === 'loading' && (
        <div className="map-loading">正在加载 GIS 地图…</div>
      )}

      {/* 左上角比例尺/坐标信息 */}
      <div className="map-corner-info">
        <div>中心：哈尔滨市道里区</div>
        <div>检索半径：{(state.selectedRadius / 1000).toFixed(1)} 公里</div>
      </div>
    </div>
  )
}
