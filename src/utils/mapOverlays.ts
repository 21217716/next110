import type { AlarmState } from '@/stores/alarmStore'
import { mockBaseStations } from '@/mock'
import type { Camera } from '@/types'

/** 地图标记类型 */
export type MarkerType = 'caller' | 'station' | 'camera' | 'clue'

/** 地图标记 */
export interface MapMarker {
  id: string
  lng: number
  lat: number
  type: MarkerType
  label: string
  /** 摄像头专属视觉提示 */
  online?: boolean
  bound?: boolean
  important?: boolean
  recording?: boolean
  selected?: boolean
  /** 原始数据引用，供 InfoWindow 使用 */
  camera?: Camera
  stationId?: string
  clueId?: string
}

/** 地图圆形覆盖物 */
export interface MapCircle {
  id: string
  lng: number
  lat: number
  /** 半径（米） */
  radius: number
  kind: 'search' | 'coverage'
  label?: string
}

/** 地图连线 */
export interface MapLine {
  id: string
  from: [number, number]
  to: [number, number]
  kind: 'station' | 'camera' | 'clue'
}

/** 地图聚焦目标（点击列表/线索触发） */
export interface MapFocus {
  lng: number
  lat: number
  type: MarkerType
  cameraId?: string
  clueId?: string
}

/** 综合叠加层 */
export interface MapOverlays {
  markers: MapMarker[]
  circles: MapCircle[]
  lines: MapLine[]
  focus: MapFocus | null
}

/** 摄像头视觉样式：决定颜色 / 是否高亮 */
export function cameraColor(c: {
  status: string
  bindStatus?: boolean
  importantLevel?: string
}): { color: string; kind: string } {
  if (c.status === 'offline') return { color: '#8c8c8c', kind: 'offline' }
  if (c.bindStatus) return { color: '#fa8c16', kind: 'bound' }
  if (c.importantLevel === '重点') return { color: '#722ed1', kind: 'important' }
  return { color: '#52c41a', kind: 'online' }
}

/** 从 store 状态构建地图叠加层 */
export function buildOverlays(state: AlarmState): MapOverlays {
  const markers: MapMarker[] = []
  const circles: MapCircle[] = []
  const lines: MapLine[] = []

  const { currentAlarm, relatedBaseStation, nearbyCameras, boundCameras,
    communicationClues, callerPosition, selectedRadius, selectedCameraId } =
    state

  // 1. 报警人位置
  if (callerPosition) {
    markers.push({
      id: 'caller',
      lng: callerPosition.lng,
      lat: callerPosition.lat,
      type: 'caller',
      label: currentAlarm ? `报警人 ${currentAlarm.callerPhone}` : '报警人',
    })
  }

  // 2. 关联基站 + 覆盖范围 + 连线
  if (relatedBaseStation) {
    markers.push({
      id: `station-${relatedBaseStation.id}`,
      lng: relatedBaseStation.lng,
      lat: relatedBaseStation.lat,
      type: 'station',
      label: relatedBaseStation.name,
      stationId: relatedBaseStation.id,
    })
    circles.push({
      id: `coverage-${relatedBaseStation.id}`,
      lng: relatedBaseStation.lng,
      lat: relatedBaseStation.lat,
      radius: relatedBaseStation.coverageRadius,
      kind: 'coverage',
      label: `${relatedBaseStation.name}·覆盖${relatedBaseStation.coverageRadius}m`,
    })
    if (callerPosition) {
      lines.push({
        id: 'line-caller-station',
        from: [callerPosition.lng, callerPosition.lat],
        to: [relatedBaseStation.lng, relatedBaseStation.lat],
        kind: 'station',
      })
    }
  }

  // 3. 检索半径圆
  if (callerPosition && state.located) {
    circles.push({
      id: 'search-radius',
      lng: callerPosition.lng,
      lat: callerPosition.lat,
      radius: selectedRadius,
      kind: 'search',
      label: `检索半径 ${(selectedRadius / 1000).toFixed(1)} 公里`,
    })
  }

  // 4. 摄像头点位（合并 nearby 信息 + 绑定/固化标记）
  const boundMap = new Map(boundCameras.map((c) => [c.id, c]))
  const cameraList = nearbyCameras.length ? nearbyCameras : []
  cameraList.forEach((c) => {
    const bound = boundMap.get(c.id)
    markers.push({
      id: `camera-${c.id}`,
      lng: c.lng,
      lat: c.lat,
      type: 'camera',
      label: c.name,
      online: c.status === 'online',
      bound: bound?.bindStatus ?? c.bindStatus,
      important: c.importantLevel === '重点',
      recording: bound?.recording ?? c.recording,
      selected: selectedCameraId === c.id,
      camera: bound ?? c,
    })
    // 已绑定摄像头绘制与报警人的关联线
    if ((bound?.bindStatus ?? c.bindStatus) && callerPosition) {
      lines.push({
        id: `line-camera-${c.id}`,
        from: [callerPosition.lng, callerPosition.lat],
        to: [c.lng, c.lat],
        kind: 'camera',
      })
    }
  })

  // 5. 通信线索点
  communicationClues.forEach((cl) => {
    markers.push({
      id: `clue-${cl.id}`,
      lng: cl.lng,
      lat: cl.lat,
      type: 'clue',
      label: `${cl.phone}（${cl.clueType}）`,
      clueId: cl.id,
    })
    if (callerPosition) {
      lines.push({
        id: `line-clue-${cl.id}`,
        from: [callerPosition.lng, callerPosition.lat],
        to: [cl.lng, cl.lat],
        kind: 'clue',
      })
    }
  })

  // 6. 聚焦目标
  let focus: MapFocus | null = null
  const fp = state.focusPoint
  if (fp) {
    focus = {
      lng: fp.lng,
      lat: fp.lat,
      type: (fp.type as MarkerType) ?? 'caller',
      cameraId: fp.type === 'camera' ? selectedCameraId ?? undefined : undefined,
    }
  }

  return { markers, circles, lines, focus }
}

/** 计算地图视图范围（用于 mock 地图投影） */
export function computeBounds(
  points: { lng: number; lat: number }[],
  caller: { lng: number; lat: number } | null,
  radius: number
): {
  minLng: number
  maxLng: number
  minLat: number
  maxLat: number
} {
  // 默认：所有基站 + 摄像头区域
  const base = [
    ...mockBaseStations.map((b) => ({ lng: b.lng, lat: b.lat })),
    ...points,
  ]
  if (caller) base.push(caller)

  if (base.length === 0) {
    return { minLng: 126.61, maxLng: 126.65, minLat: 45.75, maxLat: 45.79 }
  }

  let minLng = Infinity
  let maxLng = -Infinity
  let minLat = Infinity
  let maxLat = -Infinity
  base.forEach((p) => {
    minLng = Math.min(minLng, p.lng)
    maxLng = Math.max(maxLng, p.lng)
    minLat = Math.min(minLat, p.lat)
    maxLat = Math.max(maxLat, p.lat)
  })

  // 报警点周围扩展检索半径，确保圆完整可见
  if (caller && radius > 0) {
    const latMid = (maxLat + minLat) / 2 || caller.lat
    const dLat = (radius / 111320) * 1.15
    const dLng = (radius / (111320 * Math.cos((latMid * Math.PI) / 180))) * 1.15
    minLng = Math.min(minLng, caller.lng - dLng)
    maxLng = Math.max(maxLng, caller.lng + dLng)
    minLat = Math.min(minLat, caller.lat - dLat)
    maxLat = Math.max(maxLat, caller.lat + dLat)
  }

  // 防止退化（所有点几乎重合）
  if (maxLng - minLng < 0.005) {
    minLng -= 0.005
    maxLng += 0.005
  }
  if (maxLat - minLat < 0.005) {
    minLat -= 0.005
    maxLat += 0.005
  }

  return { minLng, maxLng, minLat, maxLat }
}
