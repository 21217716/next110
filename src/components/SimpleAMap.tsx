import { useEffect, useRef } from 'react'
import type { Camera } from '@/types'
import { cameraColor } from '@/utils/mapOverlays'
import { calculateDistance } from '@/utils/geo'

interface Props {
  amap: any
  center: { lng: number; lat: number; display?: string } | null
  radius: number
  cameras: Camera[]
  selectedCameraId: string | null
  /** 鼠标悬停的摄像头 id（地图同步高亮放大） */
  hoverCameraId: string | null
  /** 距离最近的若干摄像头 id（地图上金色编号高亮） */
  nearestIds: string[]
  /** 已勾选为固证设备的摄像头 id */
  evidenceCameraIds: string[]
  /** 定位 / 搜索过程中的雷达扫描动效 */
  scanning?: boolean
  onSelectCamera: (id: string) => void
  onWatchVideo: (id: string) => void
}

/**
 * 根据搜索半径与点位密度选择地图缩放级别。
 * 半径越小、点位越密，地图越放大，避免摄像头标记挤在范围圈边缘。
 */
function zoomForSearch(radius: number, cameraCount: number): number {
  const baseZoom = radius <= 1000 ? 15 : radius <= 3000 ? 13 : 12
  const dense =
    (radius <= 1000 && cameraCount >= 12) ||
    (radius <= 3000 && cameraCount >= 24) ||
    (radius > 3000 && cameraCount >= 36)

  return Math.min(16, baseZoom + (dense ? 1 : 0))
}

/** 点选设备时按局部点位密度继续放大，便于从重叠图标里识别目标 */
function zoomForSelectedCamera(
  radius: number,
  cameraCount: number,
  localCameraCount: number
): number {
  const localBoost = localCameraCount >= 6 ? 2 : localCameraCount >= 3 ? 1 : 0
  return Math.min(18, zoomForSearch(radius, cameraCount) + 1 + localBoost)
}

function nearbyCameraCount(target: Camera, cameras: Camera[]): number {
  return cameras.filter(
    (c) =>
      c.id !== target.id &&
      calculateDistance(target.lat, target.lng, c.lat, c.lng) <= 200
  ).length
}

/** 报警人 marker HTML */
function callerHtml(display?: string): string {
  return `<div class="m2-caller">
    <div class="m2-pulse"></div>
    <div class="m2-dot"></div>
    ${display ? `<div class="m2-caller-label">报警人 ${display}</div>` : ''}
  </div>`
}

function radarHtml(): string {
  return `<div class="m2-radar">
    <div class="m2-radar__ring"></div>
    <div class="m2-radar__ring is-delay"></div>
    <div class="m2-radar__sweep"></div>
  </div>`
}

/** 摄像头 marker HTML */
function cameraHtml(
  c: Camera,
  selected: boolean,
  evidence: boolean,
  muted: boolean,
  nearestNo: number,
  hover: boolean
): string {
  const { color } = cameraColor({
    status: c.status,
    importantLevel: c.importantLevel,
  })
  const offline = c.status === 'offline'
  const nearCls = nearestNo > 0 ? ' is-near' : ''
  const noBadge = nearestNo > 0 ? `<div class="m2-cam-no">${nearestNo}</div>` : ''
  const hoverCls = hover ? ' is-hover' : ''
  const mutedCls = muted ? ' is-muted' : ''
  const evidenceCls = evidence ? ' is-evidence' : ''
  const pinColor = muted
    ? '#9ca3af'
    : evidence
    ? selected
      ? '#f97316'
      : '#fa8c16'
    : selected
    ? '#1677ff'
    : color
  return `<div class="m2-cam ${selected ? 'is-sel' : ''} ${offline ? 'is-off' : ''}${nearCls}${hoverCls}${mutedCls}${evidenceCls}">
    ${noBadge}
    <div class="m2-cam-pin" style="background:${pinColor}">
      <svg width="14" height="14" viewBox="0 0 24 24">
        <rect x="2" y="6" width="14" height="11" rx="2" fill="#fff"/>
        <path d="M16 10l5-3v10l-5-3z" fill="#fff"/>
        <circle cx="9" cy="11.5" r="2.2" fill="rgba(0,0,0,.5)"/>
      </svg>
    </div>
    <div class="m2-cam-label">${c.name}${offline ? '（离线）' : ''}</div>
  </div>`
}

/** 精简版高德地图：报警点 + 范围圈 + 摄像头点位（支持选中/悬停高亮放大） */
export default function SimpleAMap({
  amap,
  center,
  radius,
  cameras,
  selectedCameraId,
  hoverCameraId,
  nearestIds,
  evidenceCameraIds,
  scanning,
  onSelectCamera,
  onWatchVideo,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<any>(null)
  const layersRef = useRef<any[]>([])

  // 初始化地图（仅一次）
  useEffect(() => {
    if (!containerRef.current || !amap) return
    const map = new amap.Map(containerRef.current, {
      zoom: 13,
      center: [126.642464, 45.756967],
      mapStyle: 'amap://styles/normal',
      resizeEnable: true,
      features: ['bg', 'road', 'building'],
    })
    mapRef.current = map
    try {
      map.addControl(new amap.Scale())
      map.addControl(new amap.ToolBar({ position: 'LB', locate: false }))
    } catch (e) {
      // 控件加载失败不影响地图
    }
    return () => {
      map?.destroy?.()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amap])

  // 叠加层：报警点 / 范围圆 / 摄像头
  useEffect(() => {
    const map = mapRef.current
    if (!map || !amap) return

    layersRef.current.forEach((l) => map.remove(l))
    layersRef.current = []

    // 报警点 + 范围圆
    if (center) {
      const circle = new amap.Circle({
        center: [center.lng, center.lat],
        radius,
        fillOpacity: 0.07,
        fillColor: '#1677ff',
        strokeColor: '#1677ff',
        strokeWeight: 2,
        strokeOpacity: 0.8,
        strokeStyle: 'solid',
        zIndex: 10,
      })
      map.add(circle)
      layersRef.current.push(circle)

      const caller = new amap.Marker({
        position: [center.lng, center.lat],
        content: callerHtml(center.display),
        offset: new amap.Pixel(0, -6),
        anchor: 'bottom-center',
        zIndex: 200,
      })
      map.add(caller)
      layersRef.current.push(caller)

      if (scanning) {
        const radar = new amap.Marker({
          position: [center.lng, center.lat],
          content: radarHtml(),
          offset: new amap.Pixel(0, 0),
          anchor: 'center',
          zIndex: 160,
        })
        map.add(radar)
        layersRef.current.push(radar)
      }
    }

    // 摄像头点位
    cameras.forEach((c) => {
      const nearestNo = nearestIds.indexOf(c.id) + 1
      const hover = hoverCameraId === c.id
      const selected = selectedCameraId === c.id
      const evidence = evidenceCameraIds.includes(c.id)
      const muted = !!selectedCameraId && !selected && !evidence
      const marker = new amap.Marker({
        position: [c.lng, c.lat],
        content: cameraHtml(c, selected, evidence, muted, nearestNo, hover),
        offset: new amap.Pixel(0, -6),
        anchor: 'bottom-center',
        zIndex: selected ? 360 : hover ? 300 : evidence ? 230 : muted ? 60 : nearestNo > 0 ? 180 : 100,
      })
      marker.on('click', () => {
        onSelectCamera(c.id)
        if (c.status === 'online') onWatchVideo(c.id)
      })
      map.add(marker)
      layersRef.current.push(marker)
    })
  }, [amap, center, radius, cameras, selectedCameraId, hoverCameraId, nearestIds, evidenceCameraIds, scanning, onSelectCamera, onWatchVideo])

  // 中心点 / 半径变化 → 按搜索范围自动调整地图缩放
  useEffect(() => {
    const map = mapRef.current
    if (!map || !center) return
    map.setZoomAndCenter(
      zoomForSearch(radius, cameras.length),
      [center.lng, center.lat],
      false,
      600
    )
  }, [amap, center?.lng, center?.lat, radius, cameras.length])

  // 点选设备 → 将该摄像头移动到地图中心，并适当放大查看比例
  useEffect(() => {
    const map = mapRef.current
    if (!map || !selectedCameraId) return

    const selectedCamera = cameras.find((c) => c.id === selectedCameraId)
    if (!selectedCamera) return

    const localCount = nearbyCameraCount(selectedCamera, cameras)
    map.setZoomAndCenter(
      zoomForSelectedCamera(radius, cameras.length, localCount),
      [selectedCamera.lng, selectedCamera.lat],
      false,
      500
    )
  }, [selectedCameraId, cameras, radius])

  return <div className="simple-amap" ref={containerRef} />
}
