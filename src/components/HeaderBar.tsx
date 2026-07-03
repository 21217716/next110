import { useEffect, useState } from 'react'
import { Badge, Tag } from 'antd'
import dayjs from 'dayjs'
import { nowString, timeString } from '@/utils/format'

/** 顶部标题栏 */
export default function HeaderBar() {
  const [time, setTime] = useState(timeString())
  const [full, setFull] = useState(nowString())

  useEffect(() => {
    const t = setInterval(() => {
      setTime(timeString())
      setFull(nowString())
    }, 1000)
    return () => clearInterval(t)
  }, [])

  return (
    <header className="header-bar">
      <div className="header-bar__left">
        <div className="header-bar__logo">
          <span className="logo-shield">盾</span>
        </div>
        <div className="header-bar__title">
          <h1>110警情周边视频联动与证据固化原型系统</h1>
          <p>110 ALARM · PERIPHERAL VIDEO LINKAGE & EVIDENCE SOLIDIFICATION</p>
        </div>
      </div>

      <div className="header-bar__center">
        <div className="header-clock">
          <span className="header-clock__time">{time}</span>
          <span className="header-clock__date">{dayjs(full).format('YYYY-MM-DD ddd')}</span>
        </div>
      </div>

      <div className="header-bar__right">
        <Tag color="blue" className="hdr-tag">原型模式 · Mock Demo</Tag>
        <Tag color="geekblue" className="hdr-tag">数据状态 · 模拟数据</Tag>
        <Badge status="success" text={<span style={{ color: '#a8c7ff' }}>系统运行中</span>} />
        <span className="header-user">
          <span className="header-user__avatar">值</span>
          指挥中心值班员
        </span>
      </div>
    </header>
  )
}
