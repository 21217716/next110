import { Modal, Tag, Descriptions, Badge } from 'antd'
import { useUiStore } from '@/stores/uiStore'
import { useAlarmStore } from '@/stores/alarmStore'
import { mockCameras } from '@/mock'
import VideoScreen from './VideoScreen'
import type { Camera } from '@/types'

/** 旧版工作台（DemoWorkbench）使用的单路视频弹窗。新版 MapWorkbench 改用右下角监控窗。 */
export default function VideoPreviewModal() {
  const cameraId = useUiStore((u) => u.previewCameraId)
  const close = useUiStore((u) => u.closeVideoPreview)
  const nearby = useAlarmStore((s) => s.nearbyCameras)
  const bound = useAlarmStore((s) => s.boundCameras)

  const camera: Camera | undefined =
    [...nearby, ...bound].find((c) => c.id === cameraId) ??
    mockCameras.find((c) => c.id === cameraId)

  return (
    <Modal
      title={
        <span className="vp-title">
          <Badge status="processing" />
          视频实时预览（模拟）
        </span>
      }
      open={!!cameraId}
      onCancel={close}
      footer={null}
      width={680}
      destroyOnHidden
      className="video-modal"
    >
      {camera && (
        <div className="video-preview">
          <VideoScreen camera={camera} />
          <Descriptions
            size="small"
            column={2}
            className="vp-desc"
            styles={{ label: { color: '#a8c7ff', width: 80 } }}
          >
            <Descriptions.Item label="摄像头编号">{camera.id}</Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={camera.status === 'online' ? 'green' : 'default'}>
                {camera.status === 'online' ? '在线' : '离线'}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="点位">{camera.address}</Descriptions.Item>
            <Descriptions.Item label="分辨率">{camera.resolution}</Descriptions.Item>
            <Descriptions.Item label="流地址" span={2}>
              <span className="mono dim">{camera.streamUrl}</span>
            </Descriptions.Item>
          </Descriptions>
          <div className="vp-hint">
            原型不接入真实视频流，录制 / 截图均为模拟操作，仅用于演示交互效果。
          </div>
        </div>
      )}
    </Modal>
  )
}
