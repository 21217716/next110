import type { LngLat } from '@/types'

/**
 * Haversine 公式计算两点之间的球面距离（米）
 */
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    (Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2))

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(R * c)
}

/** 计算两点距离（点以 [lng, lat] 表示） */
export function distanceBetween(a: LngLat, b: LngLat): number {
  return calculateDistance(a[1], a[0], b[1], b[0])
}

/**
 * 在以基站坐标为基础、指定半径内增加随机偏移，模拟手机信令定位的报警人位置。
 * 使用稳定偏移（基于种子），保证同一报警人定位结果可复现。
 */
export function offsetPosition(
  baseLng: number,
  baseLat: number,
  maxOffsetMeters: number,
  seed: number
): { lng: number; lat: number } {
  // 基于种子的伪随机角度与距离（确定性，便于复现）
  const angle = (seed * 137.508) % 360 // 黄金角
  const ratio = ((seed * 7) % 100) / 100 // 0~1
  const dist = maxOffsetMeters * (0.3 + ratio * 0.7)

  const angleRad = (angle * Math.PI) / 180
  // 米 -> 度
  const dLat = (dist * Math.cos(angleRad)) / 111320
  const dLng =
    (dist * Math.sin(angleRad)) / (111320 * Math.cos((baseLat * Math.PI) / 180))

  return {
    lng: +(baseLng + dLng).toFixed(6),
    lat: +(baseLat + dLat).toFixed(6),
  }
}

/** 把距离(米)格式化为友好显示 */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters} 米`
  return `${(meters / 1000).toFixed(2)} 公里`
}
