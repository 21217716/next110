// 全局类型定义

/** 经纬度坐标：[lng, lat] */
export type LngLat = [number, number]

/** 手机号脱敏信息 */
export interface Phone {
  id: string
  /** 脱敏手机号（对外展示） */
  phone: string
  /** 真实手机号（仅在审批后内部使用，主界面不展示） */
  rawPhone: string
  ownerType: string
  carrier: string
  currentBaseStationId: string
  lastActiveTime: string
  riskTag: string
}

/** 基站 */
export interface BaseStation {
  id: string
  name: string
  carrier: string
  lng: number
  lat: number
  address: string
  coverageRadius: number
  signalStrength: number
  status: 'online' | 'offline'
}

/** 摄像头状态 */
export type CameraStatus = 'online' | 'offline'
export type ImportantLevel = '重点' | '普通'

/** 摄像头 */
export interface Camera {
  id: string
  name: string
  type: string
  lng: number
  lat: number
  address: string
  status: CameraStatus
  department: string
  direction: string
  resolution: string
  importantLevel: ImportantLevel
  streamUrl: string
  /** 距报警点距离（米），运行时计算 */
  distance: number
  /** 是否已绑定警情工单 */
  bindStatus: boolean
  /** 是否处于录像固化 */
  recording?: boolean
}

/** 警情 */
export interface Alarm {
  id: string
  alarmNo: string
  callerPhone: string
  rawCallerPhone: string
  alarmType: string
  alarmTime: string
  locationName: string
  lng: number
  lat: number
  locationSource: string
  accuracy: number
  status: string
  dispatchStatus: '未出警' | '已出警'
  radius: number
  relatedBaseStationId: string
  relatedCameraIds: string[]
  evidenceStatus: '未固化' | '固化中' | '已固化'
  communicationCheckStatus: '未申请' | '审批中' | '已审批' | '已完成'
}

/** 证据文件 */
export interface Evidence {
  id: string
  alarmNo: string
  cameraId: string
  cameraName: string
  startTime: string
  endTime: string
  fileName: string
  fileSize: string
  hash: string
  storagePath: string
  status: string
}

/** 通信线索 */
export interface CommunicationClue {
  id: string
  alarmNo: string
  phone: string
  rawPhone: string
  carrier: string
  baseStationId: string
  appearTime: string
  lng: number
  lat: number
  distance: number
  clueType: string
  riskLevel: string
  displayPermission: string
}

/** 时间轴事件状态 */
export type TimelineEventStatus = 'done' | 'doing' | 'pending' | 'approval'

/** 时间轴事件 */
export interface TimelineEvent {
  id: string
  title: string
  description?: string
  time?: string
  status: TimelineEventStatus
}
