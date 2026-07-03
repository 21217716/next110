import type { Alarm } from '@/types'

// 模拟警情初始数据（演示初始展示一条已接警警情，实际流程由 simulateAlarm 生成）
export const mockAlarms: Alarm[] = [
  {
    id: 'ALARM202607020001',
    alarmNo: 'JQ202607020001',
    callerPhone: '138****1024',
    rawCallerPhone: '13800001024',
    alarmType: '治安纠纷',
    alarmTime: '2026-07-02 09:31:26',
    locationName: '哈尔滨市道里区中央大街附近',
    lng: 126.622201,
    lat: 45.771336,
    locationSource: '手机信令定位',
    accuracy: 300,
    status: '已接警',
    dispatchStatus: '未出警',
    radius: 1000,
    relatedBaseStationId: 'BS001',
    relatedCameraIds: [],
    evidenceStatus: '未固化',
    communicationCheckStatus: '未申请',
  },
]

// 警情类型字典
export const alarmTypeOptions = [
  '治安纠纷',
  '打架斗殴',
  '盗窃',
  '抢劫抢夺',
  '寻衅滋事',
  '交通事故',
  '走失求助',
  '其他',
]
