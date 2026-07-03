import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ConfigProvider,
  theme,
  App as AntApp,
  AutoComplete,
  Input,
  Button,
  Tag,
  Empty,
  Drawer,
  Checkbox,
} from 'antd'
import {
  SearchOutlined,
  VideoCameraOutlined,
  EnvironmentOutlined,
  ReloadOutlined,
  FileTextOutlined,
  CameraOutlined,
  PlayCircleOutlined,
} from '@ant-design/icons'
import { useAMap } from '@/components/useAMap'
import SimpleAMap from '@/components/SimpleAMap'
import LiveVideoPanel from '@/components/LiveVideoPanel'
import type { VideoEvidencePayload } from '@/components/VideoScreen'
import {
  phoneLocations,
  findPhoneLocation,
  type PhoneLocation,
} from '@/mock/phoneLocations'
import { mockCameras } from '@/mock'
import { calculateDistance, formatDistance } from '@/utils/geo'
import type { Camera } from '@/types'
import '@/styles/mapworkbench.css'

const RADIUS_OPTIONS = [
  { label: '1 公里', value: 1000 },
  { label: '3 公里', value: 3000 },
  { label: '5 公里', value: 5000 },
]

type CamWithDist = Camera & { distance: number }
type LocateStage = 'idle' | 'locating' | 'located' | 'searching' | 'done'
type CameraFilter = 'all' | 'online' | 'evidence' | 'offline'
interface AlarmLog {
  id: string
  name: string
  phone: string
  alarmTime: string
  location: PhoneLocation
  radius: number
  cameraIds: string[]
  evidenceCameraIds: string[]
  mediaByCamera?: Record<string, VideoEvidencePayload>
}

const FLOW_TEXT: Record<LocateStage, string> = {
  idle: '',
  locating: '报警人手机定位',
  located: '定位成功',
  searching: '搜索周边设备',
  done: '设备加载完成',
}

function calcCameras(location: PhoneLocation, radius: number): CamWithDist[] {
  return mockCameras
    .map((c) => ({
      ...c,
      distance: calculateDistance(location.lat, location.lng, c.lat, c.lng),
    }))
    .filter((c) => c.distance <= radius)
    .sort((a, b) => a.distance - b.distance)
}

function timeStampName(d = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

function displayTime(d = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

function mapSnapshotSrc(log: AlarmLog) {
  const title = `${log.location.display} · ${(log.radius / 1000).toFixed(0)}公里`
  const addr = log.location.address
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="560" height="180" viewBox="0 0 560 180">
      <defs>
        <linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="#dcecff"/>
          <stop offset="100%" stop-color="#f5fbff"/>
        </linearGradient>
      </defs>
      <rect width="560" height="180" rx="14" fill="url(#bg)"/>
      <g stroke="#b8cff0" stroke-width="2" opacity=".75">
        <path d="M-20 38 H600M-20 92 H600M-20 146 H600"/>
        <path d="M74 -20 V220M164 -20 V220M282 -20 V220M420 -20 V220"/>
        <path d="M-30 170 L160 40 L310 105 L590 10" stroke="#f0bd5a" stroke-width="8" opacity=".55"/>
        <path d="M40 200 L230 20 L560 140" stroke="#65bd82" stroke-width="4" opacity=".5"/>
      </g>
      <circle cx="280" cy="90" r="48" fill="#1677ff" opacity=".12" stroke="#1677ff" stroke-width="3"/>
      <circle cx="280" cy="90" r="8" fill="#ff4d4f" stroke="#fff" stroke-width="4"/>
      <rect x="296" y="69" width="190" height="42" rx="8" fill="#1677ff"/>
      <text x="310" y="94" fill="#fff" font-size="16" font-family="Arial, sans-serif" font-weight="700">${title}</text>
      <text x="28" y="34" fill="#1677ff" font-size="14" font-family="Arial, sans-serif" font-weight="700">地图截图 · 模拟</text>
      <text x="28" y="158" fill="#475569" font-size="13" font-family="Arial, sans-serif">${addr}</text>
    </svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function WorkbenchInner() {
  const { amap, status } = useAMap()
  const { message } = AntApp.useApp()
  const cleanupRef = useRef<(() => void)[]>([])
  const flowSeqRef = useRef(0)
  const evidenceIdsRef = useRef<string[]>([])

  useEffect(() => {
    document.body.classList.add('map-workbench-page')
    return () => {
      document.body.classList.remove('map-workbench-page')
    }
  }, [])

  const [phoneInput, setPhoneInput] = useState(phoneLocations[0].phone)
  const [located, setLocated] = useState<PhoneLocation | null>(null)
  const [scanLocation, setScanLocation] = useState<PhoneLocation | null>(null)
  const [radius, setRadius] = useState(3000)
  const [videoCameraId, setVideoCameraId] = useState<string | null>(null)
  const [hoverCameraId, setHoverCameraId] = useState<string | null>(null)
  const [flowStage, setFlowStage] = useState<LocateStage>('idle')
  const [flowPercent, setFlowPercent] = useState(0)
  const [visibleCameraIds, setVisibleCameraIds] = useState<string[] | null>(null)
  const [cameraFilter, setCameraFilter] = useState<CameraFilter>('all')
  const [evidenceCameraIds, setEvidenceCameraIds] = useState<string[]>([])
  const [alarmLogs, setAlarmLogs] = useState<AlarmLog[]>([])
  const [currentLogId, setCurrentLogId] = useState<string | null>(null)
  const [logModalOpen, setLogModalOpen] = useState(false)
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null)

  useEffect(() => {
    evidenceIdsRef.current = evidenceCameraIds
  }, [evidenceCameraIds])

  // 圈内摄像头（按当前半径筛选，距离升序）
  const allCameras: CamWithDist[] = useMemo(() => {
    if (!located) return []
    return calcCameras(located, radius)
  }, [located, radius])

  const streamedCameras: CamWithDist[] = useMemo(() => {
    if (!visibleCameraIds) return allCameras
    const visibleSet = new Set(visibleCameraIds)
    return allCameras.filter((c) => visibleSet.has(c.id))
  }, [allCameras, visibleCameraIds])

  const cameras: CamWithDist[] = useMemo(() => {
    return streamedCameras.filter((c) => {
      if (cameraFilter === 'online') return c.status === 'online'
      if (cameraFilter === 'offline') return c.status === 'offline'
      if (cameraFilter === 'evidence') return evidenceCameraIds.includes(c.id)
      return true
    })
  }, [streamedCameras, cameraFilter, evidenceCameraIds])

  // 距离最近的 1 个在线摄像头（地图金色编号 + 视频窗默认）
  const nearest1 = useMemo(
    () => cameras.find((c) => c.status === 'online'),
    [cameras]
  )

  // 当前视频窗摄像头：点选优先，否则回退最近 1 路
  const videoCamera = useMemo(
    () =>
      (videoCameraId ? cameras.find((c) => c.id === videoCameraId) : undefined) ??
      nearest1,
    [videoCameraId, cameras, nearest1]
  )

  const onlineCount = cameras.filter((c) => c.status === 'online').length
  const totalVisibleCount = streamedCameras.length
  const visibleOnlineCount = streamedCameras.filter((c) => c.status === 'online').length
  const visibleOfflineCount = streamedCameras.filter((c) => c.status === 'offline').length
  const visibleEvidenceCount = streamedCameras.filter((c) => evidenceCameraIds.includes(c.id)).length
  const flowActive = flowStage === 'locating' || flowStage === 'located' || flowStage === 'searching'
  const flowStepIndex =
    flowStage === 'done' ? 4 : flowStage === 'searching' ? 3 : flowStage === 'located' ? 2 : flowStage === 'locating' ? 1 : 0
  const selectedLog = alarmLogs.find((log) => log.id === selectedLogId) ?? null
  const selectedLogCameras = selectedLog
    ? selectedLog.cameraIds
        .map((id) => mockCameras.find((c) => c.id === id))
        .filter((c): c is Camera => !!c)
    : []
  const selectedLogEvidenceCameras = selectedLog
    ? selectedLog.evidenceCameraIds
        .map((id) => mockCameras.find((c) => c.id === id))
        .filter((c): c is Camera => !!c)
    : []

  const clearFlow = () => {
    cleanupRef.current.forEach((cleanup) => cleanup())
    cleanupRef.current = []
  }

  const addTimer = (fn: () => void, delay: number) => {
    const id = window.setTimeout(fn, delay)
    cleanupRef.current.push(() => window.clearTimeout(id))
  }

  useEffect(() => () => clearFlow(), [])

  const handleRadiusChange = (nextRadius: number) => {
    setRadius(nextRadius)
    setHoverCameraId(null)
    if (!flowActive) setVisibleCameraIds(null)
    setCameraFilter('all')
  }

  const createAlarmLog = (
    phone: string,
    location: PhoneLocation,
    foundCameras: CamWithDist[],
    evidenceIds = evidenceIdsRef.current,
    mediaByCamera?: Record<string, VideoEvidencePayload>
  ) => {
    const id = `LOG-${Date.now()}`
    const log: AlarmLog = {
      id,
      name: `${phone}_${timeStampName()}`,
      phone,
      alarmTime: displayTime(),
      location,
      radius,
      cameraIds: foundCameras.map((c) => c.id),
      evidenceCameraIds: evidenceIds,
      mediaByCamera,
    }
    setAlarmLogs((prev) => [log, ...prev])
    setCurrentLogId(id)
    setSelectedLogId(id)
  }

  const toggleEvidenceCamera = (cameraId: string) => {
    setEvidenceCameraIds((prev) => {
      const next = prev.includes(cameraId)
        ? prev.filter((id) => id !== cameraId)
        : [...prev, cameraId]

      if (currentLogId) {
        setAlarmLogs((logs) =>
          logs.map((log) =>
            log.id === currentLogId ? { ...log, evidenceCameraIds: next } : log
          )
        )
      }
      return next
    })
  }

  const handleSubmitEvidence = (payload: VideoEvidencePayload) => {
    const location = located ?? scanLocation
    if (!location) {
      message.warning('请先完成报警人定位')
      return
    }
    const nextEvidenceIds = Array.from(new Set([...evidenceIdsRef.current, payload.cameraId]))
    evidenceIdsRef.current = nextEvidenceIds
    setEvidenceCameraIds(nextEvidenceIds)
    createAlarmLog(phoneInput.trim(), location, allCameras, nextEvidenceIds, {
      [payload.cameraId]: payload,
    })
  }

  const doLocate = (val: string) => {
    const v = (val || '').trim()
    if (!v) {
      message.warning('请输入报警手机号')
      return
    }
    const found = findPhoneLocation(v)
    if (!found) {
      message.error(`未找到号码 ${v} 的定位信息（模拟数据，请使用测试号码）`)
      return
    }
    clearFlow()
    const seq = flowSeqRef.current + 1
    flowSeqRef.current = seq
    const foundCameras = calcCameras(found, radius)

    setLocated(null)
    setScanLocation(found)
    setVisibleCameraIds([])
    setEvidenceCameraIds([])
    setCameraFilter('all')
    evidenceIdsRef.current = []
    setCurrentLogId(null)
    setVideoCameraId(null)
    setHoverCameraId(null)
    setFlowStage('locating')
    setFlowPercent(8)

    addTimer(() => {
      if (flowSeqRef.current !== seq) return
      setFlowPercent(24)
    }, 650)

    addTimer(() => {
      if (flowSeqRef.current !== seq) return
      setLocated(found)
      setFlowStage('located')
      setFlowPercent(40)
    }, 1300)

    addTimer(() => {
      if (flowSeqRef.current !== seq) return
      setFlowStage('searching')
      setFlowPercent(54)
      setVisibleCameraIds([])

      let idx = 0
      const total = Math.max(foundCameras.length, 1)
      const intervalMs = Math.max(45, Math.floor(2200 / total))
      const intervalId = window.setInterval(() => {
        if (flowSeqRef.current !== seq) {
          window.clearInterval(intervalId)
          return
        }
        idx += 1
        setVisibleCameraIds(foundCameras.slice(0, idx).map((c) => c.id))
        setFlowPercent(Math.min(96, 54 + Math.round((idx / total) * 42)))

        if (idx >= foundCameras.length) {
          window.clearInterval(intervalId)
          setFlowStage('done')
          setFlowPercent(100)
          createAlarmLog(v, found, foundCameras)
          message.success(`定位完成，已搜索到 ${foundCameras.length} 个周边摄像头`)
        }
      }, intervalMs)
      cleanupRef.current.push(() => window.clearInterval(intervalId))
    }, 1800)
  }

  const handleCameraClick = (c: CamWithDist) => {
    if (c.status === 'online') {
      setVideoCameraId(c.id)
    } else {
      message.warning('该摄像头离线，无法查看视频')
    }
  }

  return (
    <div className={`map-wb ${flowStage !== 'idle' ? 'has-flow' : ''}`}>
      <SimpleAMap
        amap={amap}
        center={
          located || scanLocation
            ? {
                lng: (located ?? scanLocation)!.lng,
                lat: (located ?? scanLocation)!.lat,
                display: located?.display,
              }
            : null
        }
        radius={radius}
        cameras={cameras}
        selectedCameraId={videoCameraId}
        hoverCameraId={hoverCameraId}
        nearestIds={nearest1 ? [nearest1.id] : []}
        evidenceCameraIds={evidenceCameraIds}
        scanning={flowStage === 'locating'}
        onSelectCamera={setVideoCameraId}
        onWatchVideo={setVideoCameraId}
      />

      {/* 右下角视频监控窗（可拖动 / 可最大化） */}
      {located && videoCamera && (
        <LiveVideoPanel
          camera={videoCamera}
          isNearest={videoCamera.id === nearest1?.id}
          isEvidence={evidenceCameraIds.includes(videoCamera.id)}
          onToggleEvidence={toggleEvidenceCamera}
          onSubmitEvidence={handleSubmitEvidence}
        />
      )}

      {/* 顶部标题条 */}
      <div className="mw-topbar">
        <span className="mw-topbar__logo">🛡</span>
        <span className="mw-topbar__title">110 警情周边视频联动</span>
        <Button
          size="small"
          className="mw-log-btn"
          icon={<FileTextOutlined />}
          onClick={() => setLogModalOpen(true)}
        >
          报警日志
          {alarmLogs.length > 0 && <span className="mw-log-count">{alarmLogs.length}</span>}
        </Button>
      </div>

      {/* 手机号输入 */}
      <div className="mw-search">
        <div className="mw-search__row">
          <span className="mw-search__icon">
            <SearchOutlined />
          </span>
          <AutoComplete
            value={phoneInput}
            onChange={(v) => setPhoneInput(v)}
            onSelect={(v) => doLocate(String(v))}
            style={{ flex: 1 }}
            options={phoneLocations.map((p) => ({
              value: p.phone,
              label: `${p.display} · ${p.address}`,
            }))}
            onKeyDown={(e: any) => {
              if (e.key === 'Enter') doLocate(phoneInput)
            }}
          >
            <Input variant="borderless" placeholder="输入报警手机号，如 13800001024" />
          </AutoComplete>
          <Button type="primary" loading={flowActive} onClick={() => doLocate(phoneInput)}>
            {flowActive ? '处理中' : '定位'}
          </Button>
        </div>
        {located ? (
          <div className="mw-search__result">
            <EnvironmentOutlined /> <b>{located.display}</b> · {located.carrier} ·{' '}
            {located.address}
            <span className="mw-search__meta">
              {' '}
              · {located.locateType} · ±{located.accuracy}m
            </span>
          </div>
        ) : (
          <div className="mw-search__tip">
            输入手机号后，地图自动定位报警人并绘制范围圈
          </div>
        )}
        <div className="mw-search__radius">
          <span className="mw-search__rlabel">
            搜索半径
            {!located && <span className="mw-search__rhint">（定位后自动检索）</span>}
          </span>
          <div className="mw-radius-group" role="group" aria-label="搜索半径">
            {RADIUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`mw-radius-btn ${radius === opt.value ? 'is-active' : ''}`}
                aria-pressed={radius === opt.value}
                onClick={() => handleRadiusChange(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        {flowStage !== 'idle' && (
          <div className="mw-flow">
            <div className="mw-flow__head">
              <span className={`mw-flow__dot ${flowActive ? 'is-live' : ''}`} />
              <b>{FLOW_TEXT[flowStage]}</b>
              <span>{flowPercent}%</span>
            </div>
            <div className="mw-flow-track" style={{ ['--flow-percent' as any]: `${flowPercent}%` }}>
              {['报警人手机定位', '定位成功', '搜索周边设备', '设备加载完成'].map((label, idx) => (
                <span
                  key={label}
                  title={label}
                  className={`mw-flow-node ${flowStepIndex > idx ? 'is-done' : ''} ${
                    flowStepIndex === idx + 1 && flowActive ? 'is-current' : ''
                  }`}
                >
                  {idx + 1}
                </span>
              ))}
            </div>
            <div className="mw-flow__steps">
              <span className={flowStepIndex >= 1 ? 'is-done' : ''}>报警人手机定位</span>
              <span className={flowStepIndex >= 2 ? 'is-done' : ''}>定位成功</span>
              <span className={flowStepIndex >= 3 ? 'is-done' : ''}>搜索周边设备</span>
              <span className={flowStepIndex >= 4 ? 'is-done' : ''}>设备加载完成</span>
            </div>
          </div>
        )}
      </div>

      {/* 摄像头列表（hover 同步地图高亮放大；点击切换右下角监控窗） */}
      {located && (
        <div className="mw-camlist">
          <div className="mw-camlist__header">
            <div className="mw-camlist__title">
              <VideoCameraOutlined /> 周边摄像头（{(radius / 1000).toFixed(0)} 公里）
            </div>
            <div className="mw-cam-filter" role="group" aria-label="设备筛选">
              {[
                { key: 'all', label: '全部', count: totalVisibleCount },
                { key: 'online', label: '在线', count: visibleOnlineCount },
                { key: 'evidence', label: '固证', count: visibleEvidenceCount },
                { key: 'offline', label: '离线', count: visibleOfflineCount },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={`mw-cam-filter__btn ${cameraFilter === item.key ? 'is-active' : ''}`}
                  onClick={() => {
                    setCameraFilter(item.key as CameraFilter)
                    setHoverCameraId(null)
                  }}
                >
                  <span>{item.label}</span>
                  <b>{item.count}</b>
                </button>
              ))}
            </div>
          </div>
          <div className="mw-camlist__body">
            {cameras.length === 0 ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={flowActive ? '正在搜索周边摄像头…' : '范围内暂无摄像头'}
              />
            ) : (
              cameras.map((c) => (
                <div
                  key={c.id}
                  className={`mw-cam-item ${videoCamera?.id === c.id ? 'is-sel' : ''} ${
                    c.status === 'online' ? '' : 'is-off'
                  }`}
                  onClick={() => handleCameraClick(c)}
                  onMouseEnter={() => setHoverCameraId(c.id)}
                  onMouseLeave={() => setHoverCameraId(null)}
                >
                  <Checkbox
                    checked={evidenceCameraIds.includes(c.id)}
                    disabled={c.status !== 'online'}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() => toggleEvidenceCamera(c.id)}
                  />
                  <span
                    className="mw-cam-dot"
                    style={{
                      background:
                        c.status === 'online'
                          ? c.importantLevel === '重点'
                            ? '#722ed1'
                            : '#52c41a'
                          : '#bbb',
                    }}
                  />
                  <div className="mw-cam-info">
                    <div className="mw-cam-name">
                      {c.name}
                      {c.importantLevel === '重点' && (
                        <Tag color="purple" className="mw-mini-tag">
                          重点
                        </Tag>
                      )}
                    </div>
                    <div className="mw-cam-meta">
                      {c.type} · {formatDistance(c.distance)} · {c.direction}
                    </div>
                  </div>
                  {c.status === 'online' ? (
                    <span className="mw-watch">看视频</span>
                  ) : (
                    <span className="mw-off">离线</span>
                  )}
                </div>
              ))
            )}
          </div>
          <div className="mw-camlist__footer">
            <span>
              共 {totalVisibleCount} 个 · 在线 {visibleOnlineCount} · 固证 {visibleEvidenceCount} · 离线 {visibleOfflineCount}
            </span>
            <Button
              size="small"
              type="text"
              icon={<ReloadOutlined />}
              onClick={() => {
                clearFlow()
                flowSeqRef.current += 1
                setLocated(null)
                setScanLocation(null)
                setVideoCameraId(null)
                setHoverCameraId(null)
                setVisibleCameraIds(null)
                setCameraFilter('all')
                setEvidenceCameraIds([])
                evidenceIdsRef.current = []
                setCurrentLogId(null)
                setFlowStage('idle')
                setFlowPercent(0)
              }}
            >
              清除定位
            </Button>
          </div>
        </div>
      )}

      {/* 右上统计 */}
      {located && (
        <div className="mw-stats">
          <div className="mw-stat">
            <b>{cameras.length}</b>
            <span>圈内摄像头</span>
          </div>
          <div className="mw-stat">
            <b style={{ color: '#52c41a' }}>{onlineCount}</b>
            <span>在线可看</span>
          </div>
          <div className="mw-stat">
            <b>{(radius / 1000).toFixed(1)}</b>
            <span>公里半径</span>
          </div>
        </div>
      )}

      {/* 状态浮层 */}
      {status === 'loading' && <div className="mw-status">正在加载高德地图…</div>}
      {status === 'error' && (
        <div className="mw-status mw-status--err">
          ⚠ 地图加载失败：请检查 VITE_AMAP_KEY 是否正确（JS API 2.0 可能需要安全密钥 securityJsCode）
        </div>
      )}

      <Drawer
        title="报警日志"
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        width={920}
        placement="right"
        className="alarm-log-drawer"
      >
        <div className="alarm-log-modal">
          <div className="alarm-log-list">
            {alarmLogs.length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无报警日志" />
            ) : (
              alarmLogs.map((log) => (
                <button
                  key={log.id}
                  type="button"
                  className={`alarm-log-card ${selectedLogId === log.id ? 'is-active' : ''}`}
                  onClick={() => setSelectedLogId(log.id)}
                >
                  <b>{log.name}</b>
                  <span>{log.location.address}</span>
                  <em>{log.evidenceCameraIds.length} 个固证设备 · {log.cameraIds.length} 个周边资源</em>
                </button>
              ))
            )}
          </div>

          <div className="alarm-log-detail">
            {!selectedLog ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="选择左侧日志查看详情" />
            ) : (
              <>
                <div className="alarm-log-title">
                  <div>
                    <b>{selectedLog.name}</b>
                    <span>{selectedLog.alarmTime}</span>
                  </div>
                  <Tag color="blue">{(selectedLog.radius / 1000).toFixed(0)} 公里</Tag>
                </div>

                <div className="alarm-log-grid">
                  <div>
                    <span>报警手机号</span>
                    <b>{selectedLog.phone}</b>
                  </div>
                  <div>
                    <span>报警位置</span>
                    <b>{selectedLog.location.address}</b>
                  </div>
                  <div>
                    <span>定位方式</span>
                    <b>{selectedLog.location.locateType} · ±{selectedLog.location.accuracy}m</b>
                  </div>
                </div>

                <div className="alarm-log-mapshot">
                  <img src={mapSnapshotSrc(selectedLog)} alt="地图截图" />
                  <div>
                    <b>地图截图</b>
                    <span>{selectedLog.location.display} · {selectedLog.location.address}</span>
                  </div>
                </div>

                <div className="alarm-log-section">
                  <h4>固证设备</h4>
                  {selectedLogEvidenceCameras.length === 0 ? (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="尚未勾选固证设备" />
                  ) : (
                    selectedLogEvidenceCameras.map((camera) => {
                      const media = selectedLog.mediaByCamera?.[camera.id]
                      const files = media
                        ? [
                            ...media.clips.map((clip) => ({
                              key: clip.id,
                              icon: <PlayCircleOutlined />,
                              name: `${selectedLog.id}_${clip.id}.mp4`,
                            })),
                            ...media.shots.map((shot) => ({
                              key: shot.id,
                              icon: <CameraOutlined />,
                              name: `${selectedLog.id}_${shot.id}.jpg`,
                            })),
                          ]
                        : [
                            {
                              key: `${camera.id}-video`,
                              icon: <PlayCircleOutlined />,
                              name: `${selectedLog.id}_${camera.id}.mp4`,
                            },
                            {
                              key: `${camera.id}-shot`,
                              icon: <CameraOutlined />,
                              name: `${selectedLog.id}_${camera.id}.jpg`,
                            },
                          ]
                      return (
                        <div key={camera.id} className="alarm-evidence-card">
                          <div>
                            <b>{camera.name}</b>
                            <span>{camera.type} · {camera.department} · {camera.direction}</span>
                          </div>
                          <div className="alarm-evidence-files">
                            {files.map((file) => (
                              <span key={file.key}>{file.icon} {file.name}</span>
                            ))}
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>

                <div className="alarm-log-section">
                  <h4>周边摄像头资源</h4>
                  <div className="alarm-resource-tags">
                    {selectedLogCameras.slice(0, 18).map((camera) => (
                      <Tag key={camera.id}>{camera.name}</Tag>
                    ))}
                    {selectedLogCameras.length > 18 && <Tag>+{selectedLogCameras.length - 18}</Tag>}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </Drawer>
    </div>
  )
}

/** 精简全屏地图工作台（高德官网浅色风格） */
export default function MapWorkbench() {
  return (
    <ConfigProvider
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: '#1677ff',
          colorInfo: '#1677ff',
          colorSuccess: '#52c41a',
          colorWarning: '#faad14',
          colorError: '#ff4d4f',
          borderRadius: 6,
          colorBgBase: '#ffffff',
        },
      }}
    >
      <AntApp>
        <WorkbenchInner />
      </AntApp>
    </ConfigProvider>
  )
}
