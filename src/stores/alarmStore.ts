import { create } from 'zustand'
import type {
  Alarm,
  BaseStation,
  Camera,
  CommunicationClue,
  Evidence,
  Phone,
  TimelineEvent,
  TimelineEventStatus,
} from '@/types'
import { mockPhones, mockBaseStations, mockCameras } from '@/mock'
import { mockCommunicationClues } from '@/mock/communicationClues'
import { alarmTypeOptions } from '@/mock/alarms'
import { calculateDistance, offsetPosition } from '@/utils/geo'
import {
  genAlarmNo,
  mockEvidenceFileName,
  mockFileSize,
  mockHash,
  nowString,
} from '@/utils/format'

/** 默认地图中心：哈尔滨市核心区域 */
export const DEFAULT_CENTER: [number, number] = [126.642464, 45.756967]

/** 时间轴固定的核心流程节点（顺序即展示顺序） */
const TIMELINE_TEMPLATE: TimelineEvent[] = [
  { id: 'ev_alarm', title: '接到报警', description: '110接处警系统接入群众报警', status: 'pending' },
  { id: 'ev_locate', title: '手机号定位', description: '基于手机信令定位报警人位置', status: 'pending' },
  { id: 'ev_station', title: '关联最近基站', description: '匹配报警手机号当前所在基站', status: 'pending' },
  { id: 'ev_gispoint', title: 'GIS地图生成警情点', description: '在地图上落点并生成警情工单', status: 'pending' },
  { id: 'ev_search', title: '自动检索周边摄像头', description: '按检索半径筛选周边视频资源', status: 'pending' },
  { id: 'ev_dispatch', title: '接警员确认出警', description: '下达出警指令', status: 'pending' },
  { id: 'ev_bind', title: '摄像头资源绑定警情工单', description: '范围内在线摄像头自动绑定', status: 'pending' },
  { id: 'ev_evidence', title: '启动视频录像固化', description: '生成与警情单关联的证据文件', status: 'pending' },
  { id: 'ev_comcheck', title: '发起通信协查申请', description: '依法授权查询周边时空线索', status: 'pending' },
  { id: 'ev_archive', title: '生成警情处置档案', description: '形成可视化警情处置档案闭环', status: 'pending' },
]

export interface AlarmState {
  // —— 当前演示数据 ——
  currentAlarm: Alarm | null
  selectedPhoneId: string
  selectedAlarmType: string
  selectedRadius: number

  // —— 定位 / 关联 ——
  located: boolean
  relatedBaseStation: BaseStation | null
  /** 报警人定位坐标 */
  callerPosition: { lng: number; lat: number } | null
  /** 地图聚焦点（点击摄像头/线索时） */
  focusPoint: { lng: number; lat: number; type?: string } | null

  // —— 摄像头 / 证据 / 协查 ——
  nearbyCameras: Camera[]
  boundCameras: Camera[]
  evidenceList: Evidence[]
  communicationClues: CommunicationClue[]
  timelineEvents: TimelineEvent[]

  // —— 流程状态 ——
  dispatchStatus: '未出警' | '已出警'
  evidenceStatus: '未固化' | '固化中' | '已固化'
  communicationCheckStatus: '未申请' | '审批中' | '已审批' | '已完成'

  // —— 计数 ——
  alarmSeq: number

  // —— Actions ——
  setSelectedPhoneId: (id: string) => void
  setSelectedAlarmType: (type: string) => void
  setSelectedRadius: (radius: number) => void
  simulateAlarm: () => void
  locatePhone: () => void
  searchNearbyCameras: (radius?: number) => void
  confirmDispatch: () => void
  startEvidenceRecord: () => void
  applyCommunicationCheck: (applyInfo: {
    applicant: string
    reason: string
    queryRange: string
  }) => void
  resetDemo: () => void
  selectCamera: (cameraId: string) => void
  toggleBindCamera: (cameraId: string) => void
  focusClue: (clueId: string) => void
  clearFocus: () => void

  /** 选中摄像头 id（列表↔地图联动高亮） */
  selectedCameraId: string | null
}

/** 默认报警人手机号 */
const DEFAULT_PHONE_ID = 'P001'
const DEFAULT_RADIUS = 1000

function getPhone(id: string): Phone | undefined {
  return mockPhones.find((p) => p.id === id)
}

function initialTimeline(): TimelineEvent[] {
  return TIMELINE_TEMPLATE.map((e) => ({ ...e }))
}

/** 更新时间轴节点状态 */
function setTimelineStatus(
  events: TimelineEvent[],
  id: string,
  status: TimelineEventStatus,
  time?: string
): TimelineEvent[] {
  return events.map((e) =>
    e.id === id ? { ...e, status, time: time ?? e.time } : e
  )
}

/** 在指定节点之后追加一条动态说明（半径调整等） */
function appendTimelineNote(
  events: TimelineEvent[],
  afterId: string,
  note: TimelineEvent
): TimelineEvent[] {
  const idx = events.findIndex((e) => e.id === afterId)
  if (idx < 0) return [...events, note]
  // 去重：若已存在同 id 的动态节点，先移除再插入
  const filtered = events.filter((e) => e.id !== note.id)
  const baseIdx = filtered.findIndex((e) => e.id === afterId)
  const result = [...filtered]
  result.splice(baseIdx + 1, 0, note)
  return result
}

export const useAlarmStore = create<AlarmState>((set, get) => ({
  currentAlarm: null,
  selectedPhoneId: DEFAULT_PHONE_ID,
  selectedAlarmType: alarmTypeOptions[0],
  selectedRadius: DEFAULT_RADIUS,

  located: false,
  relatedBaseStation: null,
  callerPosition: null,
  focusPoint: null,

  nearbyCameras: [],
  boundCameras: [],
  evidenceList: [],
  communicationClues: [],
  timelineEvents: initialTimeline(),

  dispatchStatus: '未出警',
  evidenceStatus: '未固化',
  communicationCheckStatus: '未申请',

  alarmSeq: 0,

  selectedCameraId: null,

  setSelectedPhoneId: (id) => set({ selectedPhoneId: id }),

  setSelectedAlarmType: (type) => set({ selectedAlarmType: type }),

  setSelectedRadius: (radius) => {
    set({ selectedRadius: radius })
    // 已检索过摄像头时，半径变化需重新筛选并更新时间轴
    const { located, currentAlarm, timelineEvents } = get()
    if (located && currentAlarm) {
      get().searchNearbyCameras(radius)
      const note: TimelineEvent = {
        id: 'ev_radius_change',
        title: `调整检索半径为 ${radius / 1000} 公里`,
        description: '联动更新周边摄像头筛选结果',
        status: 'done',
        time: nowString(),
      }
      set({
        timelineEvents: appendTimelineNote(
          timelineEvents,
          'ev_search',
          note
        ),
      })
    }
  },

  simulateAlarm: () => {
    const {
      selectedPhoneId,
      selectedAlarmType,
      selectedRadius,
      alarmSeq,
    } = get()
    const phone = getPhone(selectedPhoneId) ?? mockPhones[0]
    const baseStation =
      mockBaseStations.find((b) => b.id === phone.currentBaseStationId) ??
      mockBaseStations[0]

    const seq = alarmSeq + 1
    const alarmNo = genAlarmNo(seq)
    const alarmTime = nowString()

    // 报警人初始坐标取基站附近（尚未精确定位前的粗略落点）
    const rough = offsetPosition(baseStation.lng, baseStation.lat, 150, seq)

    const alarm: Alarm = {
      id: `ALARM${Date.now()}`,
      alarmNo,
      callerPhone: phone.phone,
      rawCallerPhone: phone.rawPhone,
      alarmType: selectedAlarmType,
      alarmTime,
      locationName: baseStation.address,
      lng: rough.lng,
      lat: rough.lat,
      locationSource: '待定位',
      accuracy: 0,
      status: '已接警',
      dispatchStatus: '未出警',
      radius: selectedRadius,
      relatedBaseStationId: baseStation.id,
      relatedCameraIds: [],
      evidenceStatus: '未固化',
      communicationCheckStatus: '未申请',
    }

    let timeline = initialTimeline()
    timeline = setTimelineStatus(timeline, 'ev_alarm', 'done', alarmTime)
    timeline = setTimelineStatus(timeline, 'ev_gispoint', 'done', alarmTime)
    timeline = setTimelineStatus(timeline, 'ev_locate', 'doing')

    set({
      currentAlarm: alarm,
      located: false,
      relatedBaseStation: null,
      callerPosition: { lng: rough.lng, lat: rough.lat },
      nearbyCameras: [],
      boundCameras: [],
      evidenceList: [],
      communicationClues: [],
      timelineEvents: timeline,
      dispatchStatus: '未出警',
      evidenceStatus: '未固化',
      communicationCheckStatus: '未申请',
      alarmSeq: seq,
      selectedCameraId: null,
      focusPoint: { lng: rough.lng, lat: rough.lat, type: 'caller' },
    })
  },

  locatePhone: () => {
    const { currentAlarm, timelineEvents, selectedPhoneId } = get()
    if (!currentAlarm) return
    const phone = getPhone(selectedPhoneId)
    const baseStation =
      mockBaseStations.find((b) => b.id === currentAlarm.relatedBaseStationId) ??
      mockBaseStations[0]

    // 以基站坐标为基础，增加偏移模拟手机信令定位（基于手机号尾号作为种子）
    const seed = phone ? parseInt(phone.rawPhone.slice(-4), 10) || 1 : 7
    const pos = offsetPosition(
      baseStation.lng,
      baseStation.lat,
      baseStation.coverageRadius * 0.4,
      seed
    )
    const accuracy = baseStation.coverageRadius < 850 ? 300 : 500
    const t = nowString()

    const updated: Alarm = {
      ...currentAlarm,
      lng: pos.lng,
      lat: pos.lat,
      locationSource: '手机信令定位',
      locationName: `${baseStation.address}（信令定位）`,
      accuracy,
    }

    let timeline = setTimelineStatus(timelineEvents, 'ev_locate', 'done', t)
    timeline = setTimelineStatus(timeline, 'ev_station', 'done', t)
    // 基站定位完成，准备检索摄像头
    timeline = setTimelineStatus(timeline, 'ev_search', 'doing')

    set({
      currentAlarm: updated,
      located: true,
      relatedBaseStation: baseStation,
      callerPosition: pos,
      timelineEvents: timeline,
      focusPoint: { lng: pos.lng, lat: pos.lat, type: 'caller' },
    })
  },

  searchNearbyCameras: (radius) => {
    const { currentAlarm, callerPosition, selectedRadius, timelineEvents } =
      get()
    if (!currentAlarm || !callerPosition) return
    const r = radius ?? selectedRadius

    const cams = mockCameras
      .map((c) => ({
        ...c,
        distance: calculateDistance(
          callerPosition.lat,
          callerPosition.lng,
          c.lat,
          c.lng
        ),
      }))
      .filter((c) => c.distance <= r)
      .sort((a, b) => {
        // 重点优先，再按距离
        if (a.importantLevel !== b.importantLevel) {
          return a.importantLevel === '重点' ? -1 : 1
        }
        return a.distance - b.distance
      })

    const updated: Alarm = { ...currentAlarm, radius: r }

    let timeline = setTimelineStatus(
      timelineEvents,
      'ev_search',
      'done',
      nowString()
    )

    set({
      nearbyCameras: cams,
      selectedRadius: r,
      currentAlarm: updated,
      timelineEvents: timeline,
    })
  },

  confirmDispatch: () => {
    const {
      currentAlarm,
      nearbyCameras,
      timelineEvents,
      boundCameras,
      evidenceList,
    } = get()
    if (!currentAlarm) return
    const t = nowString()

    // 范围内在线摄像头自动绑定；离线不绑定但保留在列表
    const newlyBound = nearbyCameras
      .filter((c) => c.status === 'online')
      .map((c) => ({ ...c, bindStatus: true }))
    // 已绑定集合（合并去重，保留既有固化标记）
    const merged = [...boundCameras, ...newlyBound]
      .filter((c, i, arr) => arr.findIndex((x) => x.id === c.id) === i)
      .map((c) => {
        const ev = evidenceList.find((e) => e.cameraId === c.id)
        return ev ? { ...c, recording: true } : c
      })

    const relatedCameraIds = merged.map((c) => c.id)

    const updated: Alarm = {
      ...currentAlarm,
      dispatchStatus: '已出警',
      status: '已出警',
      relatedCameraIds,
    }

    let timeline = setTimelineStatus(
      timelineEvents,
      'ev_dispatch',
      'done',
      t
    )
    timeline = setTimelineStatus(timeline, 'ev_bind', 'done', t)

    set({
      currentAlarm: updated,
      dispatchStatus: '已出警',
      boundCameras: merged,
      // 同步 nearbyCameras 中的绑定状态
      nearbyCameras: nearbyCameras.map((c) => ({
        ...c,
        bindStatus: merged.some((m) => m.id === c.id),
      })),
      timelineEvents: timeline,
    })
  },

  startEvidenceRecord: () => {
    const {
      currentAlarm,
      boundCameras,
      evidenceList,
      timelineEvents,
    } = get()
    if (!currentAlarm || boundCameras.length === 0) return

    const startTime = currentAlarm.alarmTime
    const endTime = nowString()

    // 已固化的不再重复生成
    const existing = new Set(evidenceList.map((e) => e.cameraId))
    const newEvidence: Evidence[] = boundCameras
      .filter((c) => !existing.has(c.id))
      .map((c, idx) => ({
        id: `EV${currentAlarm.alarmNo}_${c.id}_${idx}`,
        alarmNo: currentAlarm.alarmNo,
        cameraId: c.id,
        cameraName: c.name,
        startTime,
        endTime,
        fileName: mockEvidenceFileName(currentAlarm.alarmNo, c.id, startTime),
        fileSize: mockFileSize(c.resolution),
        hash: mockHash(`${currentAlarm.alarmNo}-${c.id}`),
        storagePath: `/mock/evidence/${currentAlarm.alarmNo}/${c.id}.mp4`,
        status: '已固化',
      }))

    const allEvidence = [...evidenceList, ...newEvidence]
    const recordedIds = new Set(allEvidence.map((e) => e.cameraId))

    const updatedBound = boundCameras.map((c) =>
      recordedIds.has(c.id) ? { ...c, recording: true } : c
    )
    const updatedNearby = get().nearbyCameras.map((c) =>
      recordedIds.has(c.id) ? { ...c, recording: true } : c
    )

    const updated: Alarm = {
      ...currentAlarm,
      evidenceStatus: '已固化',
    }

    let timeline = setTimelineStatus(
      timelineEvents,
      'ev_evidence',
      'done',
      endTime
    )
    // 若协查已完成，则处置档案生成
    if (get().communicationCheckStatus === '已完成') {
      timeline = setTimelineStatus(timeline, 'ev_archive', 'done', endTime)
    }

    set({
      currentAlarm: updated,
      evidenceList: allEvidence,
      evidenceStatus: '已固化',
      boundCameras: updatedBound,
      nearbyCameras: updatedNearby,
      timelineEvents: timeline,
    })
  },

  applyCommunicationCheck: (_applyInfo) => {
    const {
      currentAlarm,
      callerPosition,
      timelineEvents,
    } = get()
    if (!currentAlarm || !callerPosition) return
    const t = nowString()

    // 模拟审批通过：基于 mockCommunicationClues 计算距离并脱敏展示
    const clues: CommunicationClue[] = mockCommunicationClues.map((c) => ({
      ...c,
      alarmNo: currentAlarm.alarmNo,
      distance: calculateDistance(
        callerPosition.lat,
        callerPosition.lng,
        c.lat,
        c.lng
      ),
    }))

    const updated: Alarm = {
      ...currentAlarm,
      communicationCheckStatus: '已完成',
    }

    let timeline = setTimelineStatus(
      timelineEvents,
      'ev_comcheck',
      'done',
      t
    )
    // 处置档案闭环：若录像已固化则档案生成
    if (get().evidenceStatus === '已固化') {
      timeline = setTimelineStatus(timeline, 'ev_archive', 'done', t)
    }

    set({
      currentAlarm: updated,
      communicationClues: clues,
      communicationCheckStatus: '已完成',
      timelineEvents: timeline,
    })
  },

  selectCamera: (cameraId) => {
    const { nearbyCameras, boundCameras } = get()
    const cam =
      nearbyCameras.find((c) => c.id === cameraId) ??
      boundCameras.find((c) => c.id === cameraId) ??
      mockCameras.find((c) => c.id === cameraId)
    set({
      selectedCameraId: cameraId,
      focusPoint: cam
        ? { lng: cam.lng, lat: cam.lat, type: 'camera' }
        : get().focusPoint,
    })
  },

  toggleBindCamera: (cameraId) => {
    const { nearbyCameras, boundCameras, currentAlarm } = get()
    if (!currentAlarm) return
    const cam = nearbyCameras.find((c) => c.id === cameraId)
    if (!cam) return
    const already = boundCameras.some((c) => c.id === cameraId)
    let nextBound: Camera[]
    if (already) {
      nextBound = boundCameras.filter((c) => c.id !== cameraId)
    } else {
      nextBound = [...boundCameras, { ...cam, bindStatus: true }]
      nextBound.sort((a, b) => {
        if (a.importantLevel !== b.importantLevel)
          return a.importantLevel === '重点' ? -1 : 1
        return a.distance - b.distance
      })
    }
    const relatedCameraIds = nextBound.map((c) => c.id)
    set({
      boundCameras: nextBound,
      nearbyCameras: nearbyCameras.map((c) => ({
        ...c,
        bindStatus: nextBound.some((b) => b.id === c.id),
      })),
      currentAlarm: { ...currentAlarm, relatedCameraIds },
    })
  },

  focusClue: (clueId) => {
    const clue = get().communicationClues.find((c) => c.id === clueId)
    if (clue) {
      set({
        focusPoint: { lng: clue.lng, lat: clue.lat, type: 'clue' },
      })
    }
  },

  clearFocus: () => set({ focusPoint: null }),

  resetDemo: () => {
    set({
      currentAlarm: null,
      selectedPhoneId: DEFAULT_PHONE_ID,
      selectedAlarmType: alarmTypeOptions[0],
      selectedRadius: DEFAULT_RADIUS,
      located: false,
      relatedBaseStation: null,
      callerPosition: null,
      focusPoint: null,
      nearbyCameras: [],
      boundCameras: [],
      evidenceList: [],
      communicationClues: [],
      timelineEvents: initialTimeline(),
      dispatchStatus: '未出警',
      evidenceStatus: '未固化',
      communicationCheckStatus: '未申请',
      selectedCameraId: null,
    })
  },
}))
