import dayjs from 'dayjs'

export const TIME_FMT = 'YYYY-MM-DD HH:mm:ss'

/** 当前时间字符串 */
export function nowString(): string {
  return dayjs().format(TIME_FMT)
}

/** 格式化为 HH:mm:ss */
export function timeString(date: dayjs.Dayjs | string | Date = new Date()): string {
  return dayjs(date).format('HH:mm:ss')
}

/** 补零 */
export function pad(n: number, len = 2): string {
  return String(n).padStart(len, '0')
}

/**
 * 生成证据文件哈希（Mock，仅供演示）
 */
export function mockHash(seed: string): string {
  let h = 0
  for (let i = 0; i < seed.length; i++) {
    h = (h << 5) - h + seed.charCodeAt(i)
    h |= 0
  }
  const hex = (h >>> 0).toString(16).padStart(8, '0')
  return `MOCK-SHA256-${hex}${Math.abs(h).toString(16).padStart(4, '0')}`
}

/** 生成证据文件名 */
export function mockEvidenceFileName(alarmNo: string, cameraId: string, time: string): string {
  const stamp = time.replace(/[-: ]/g, '').slice(0, 14)
  return `${alarmNo}_${cameraId}_${stamp}.mp4`
}

/** Mock 文件大小（基于摄像头分辨率随机） */
export function mockFileSize(resolution: string): string {
  const base = resolution === '4K' ? 512 : resolution === '720P' ? 96 : 256
  const size = base + ((resolution.length * 37) % 128)
  return `${size}MB`
}

/** 根据序号生成警情编号 */
export function genAlarmNo(seq: number): string {
  const d = dayjs().format('YYYYMMDD')
  return `JQ${d}${pad(seq, 4)}`
}
