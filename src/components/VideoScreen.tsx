import { Tag, Button, App, Segmented } from 'antd'
import {
  VideoCameraOutlined,
  CameraOutlined,
  SafetyCertificateOutlined,
  SendOutlined,
} from '@ant-design/icons'
import { useEffect, useState } from 'react'
import { nowString } from '@/utils/format'
import type { Camera } from '@/types'

const formatSec = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

interface Shot {
  id: string
  time: string
}

interface Clip {
  id: string
  time: string
  duration: number
}

export interface VideoEvidencePayload {
  cameraId: string
  clips: Clip[]
  shots: Shot[]
}

/**
 * 视频画面 + 录制 / 截图（模拟）。
 * 被 LiveVideoPanel（浮层）与 VideoPreviewModal（弹窗）复用。
 */
interface Props {
  camera: Camera
  isEvidence?: boolean
  onToggleEvidence?: (cameraId: string) => void
  onSubmitEvidence?: (payload: VideoEvidencePayload) => void
}

type GridCount = 1 | 4 | 6
type GridLayout = 'equal' | 'focus'

export default function VideoScreen({
  camera,
  isEvidence,
  onToggleEvidence,
  onSubmitEvidence,
}: Props) {
  const { message } = App.useApp()
  const [clock, setClock] = useState(nowString())
  const [recording, setRecording] = useState(false)
  const [recSec, setRecSec] = useState(0)
  const [clips, setClips] = useState<Clip[]>([])
  const [shots, setShots] = useState<Shot[]>([])
  const [flash, setFlash] = useState(false)
  const [gridCount, setGridCount] = useState<GridCount>(1)
  const [gridLayout, setGridLayout] = useState<GridLayout>('equal')

  // 切换摄像头时重置
  useEffect(() => {
    setRecording(false)
    setRecSec(0)
    setClips([])
    setShots([])
    setFlash(false)
    setClock(nowString())
    const t = setInterval(() => setClock(nowString()), 1000)
    return () => clearInterval(t)
  }, [camera.id])

  // 录制计时
  useEffect(() => {
    if (!recording) return
    const t = setInterval(() => setRecSec((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [recording])

  useEffect(() => {
    if (!isEvidence && recording) {
      setRecording(false)
      setRecSec(0)
    }
  }, [isEvidence, recording])

  const toggleRec = () => {
    if (!isEvidence) {
      message.warning('请先标注为固证设备')
      return
    }
    if (!recording) {
      setRecording(true)
      setRecSec(0)
      message.success('开始录制')
    } else {
      setRecording(false)
      setClips((prev) => [
        ...prev,
        {
          id: `REC-${camera.id}-${prev.length + 1}`,
          time: nowString(),
          duration: Math.max(recSec, 1),
        },
      ])
      message.success(`已保存录像片段（时长 ${formatSec(recSec)}）`)
    }
  }

  const takeShot = () => {
    if (!isEvidence) {
      message.warning('请先标注为固证设备')
      return
    }
    setFlash(true)
    window.setTimeout(() => setFlash(false), 220)
    setShots((prev) => [
      ...prev,
      { id: `SHOT-${camera.id}-${prev.length + 1}`, time: nowString() },
    ])
    message.success('已截图')
  }

  const submitEvidence = () => {
    if (!isEvidence) {
      message.warning('请先标注为固证设备')
      return
    }
    if (clips.length === 0 && shots.length === 0) {
      message.warning('请先录制视频片段或截图')
      return
    }
    onSubmitEvidence?.({ cameraId: camera.id, clips, shots })
    message.success('已提交报警日志')
  }

  const renderScreen = (index: number) => (
    <div key={`${camera.id}-${index}`} className={`video-preview__screen${index === 0 ? ' is-main' : ''}`}>
      <div className="vp-bg">
        <div className="vp-bg__scan" />
        <div className="vp-bg__grid" />
        <div className="vp-bg__noise" />
        <div className="vp-bg__target">
          <span /><span /><span /><span />
        </div>
      </div>
      <div className="vp-overlay">
        <div className="vp-overlay__top">
          <span className="vp-name">{index === 0 ? camera.name : `${camera.name} · 关联${index}`}</span>
          {index === 0 && recording ? (
            <Tag color="red" className="vp-live vp-rec-blink">● REC</Tag>
          ) : (
            <Tag color="green" className="vp-live">● LIVE</Tag>
          )}
        </div>
        <div className="vp-overlay__bottom">
          <span>{camera.department}</span>
          <span>{camera.direction} · {camera.resolution}</span>
          <span className="vp-clock">{clock}</span>
        </div>
        <div className="vp-overlay__status">实时预览中 · 模拟画面</div>
      </div>
      {flash && index === 0 && <div className="vp-flash" />}
    </div>
  )

  const mediaCount = clips.length + shots.length

  return (
    <>
      <div className="vp-gridbar">
        <Segmented
          size="small"
          value={gridCount}
          onChange={(v) => setGridCount(v as GridCount)}
          options={[
            { label: '1宫格', value: 1 },
            { label: '4宫格', value: 4 },
            { label: '6宫格', value: 6 },
          ]}
        />
        <Segmented
          size="small"
          value={gridLayout}
          onChange={(v) => setGridLayout(v as GridLayout)}
          options={[
            { label: '平均', value: 'equal' },
            { label: '主画面', value: 'focus', disabled: gridCount === 1 },
          ]}
        />
      </div>

      <div className={`video-preview__grid is-${gridCount} is-${gridLayout}`}>
        {Array.from({ length: gridCount }, (_, i) => renderScreen(i))}
      </div>

      <div className="vp-toolbar">
        {onToggleEvidence && (
          <Button
            size="small"
            type={isEvidence ? 'primary' : 'default'}
            icon={<SafetyCertificateOutlined />}
            onClick={() => onToggleEvidence(camera.id)}
            className={isEvidence ? 'vp-evidence-btn is-active' : 'vp-evidence-btn'}
          >
            固证该设备
          </Button>
        )}
        <Button
          size="small"
          danger={recording}
          type={recording ? 'primary' : 'default'}
          icon={<VideoCameraOutlined />}
          disabled={!isEvidence}
          onClick={toggleRec}
        >
          {recording ? '停止录制' : '录制'}
        </Button>
        <Button
          size="small"
          icon={<CameraOutlined />}
          disabled={!isEvidence}
          onClick={takeShot}
        >
          截图
        </Button>
        {recording && <span className="vp-toolbar__rec">● REC {formatSec(recSec)}</span>}
      </div>

      {mediaCount > 0 && (
        <div className="vp-shots">
          <div className="vp-shots__head">
            <span className="vp-shots__label">视频、截图</span>
            <Button
              size="small"
              type="primary"
              icon={<SendOutlined />}
              disabled={!isEvidence}
              onClick={submitEvidence}
            >
              提交
            </Button>
          </div>
          <div className="vp-shots__list">
            {clips.map((clip) => (
              <div key={clip.id} className="vp-shot vp-shot--clip">
                <div className="vp-shot__bg">
                  <VideoCameraOutlined className="vp-shot__icon" />
                  <span className="vp-shot__duration">{formatSec(clip.duration)}</span>
                </div>
                <span>{clip.time.slice(11, 19)}</span>
              </div>
            ))}
            {shots.map((s) => (
              <div key={s.id} className="vp-shot">
                <div className="vp-shot__bg">
                  <div className="vp-shot__scan" />
                </div>
                <span>{s.time.slice(11, 19)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
