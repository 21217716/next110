import type { Evidence } from '@/types'

// 模拟证据文件（运行时由 startEvidenceRecord 针对每个已绑定摄像头动态生成）
export const mockEvidence: Evidence[] = [
  {
    id: 'EV001',
    alarmNo: 'JQ202607020001',
    cameraId: 'CAM001',
    cameraName: '中央大街北口-枪机',
    startTime: '2026-07-02 09:31:30',
    endTime: '2026-07-02 10:01:30',
    fileName: 'JQ202607020001_CAM001_20260702093130.mp4',
    fileSize: '256MB',
    hash: 'MOCK-SHA256-8fa22d3c001',
    storagePath: '/mock/evidence/JQ202607020001/CAM001.mp4',
    status: '已固化',
  },
]
