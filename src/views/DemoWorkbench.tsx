import HeaderBar from '@/components/HeaderBar'
import StatusCard from '@/components/StatusCard'
import AlarmControlPanel from '@/components/AlarmControlPanel'
import GisMap from '@/components/GisMap'
import AlarmDetailPanel from '@/components/AlarmDetailPanel'
import EventTimeline from '@/components/EventTimeline'
import VideoPreviewModal from '@/components/VideoPreviewModal'
import CommunicationApplyModal from '@/components/CommunicationApplyModal'

/** 110 警情联动工作台主视图 */
export default function DemoWorkbench() {
  return (
    <div className="workbench">
      <HeaderBar />
      <StatusCard />
      <main className="workbench__main">
        <aside className="workbench__left">
          <AlarmControlPanel />
        </aside>
        <section className="workbench__center">
          <GisMap />
        </section>
        <aside className="workbench__right">
          <AlarmDetailPanel />
        </aside>
      </main>
      <footer className="workbench__bottom">
        <EventTimeline />
      </footer>

      {/* 全局弹窗 */}
      <VideoPreviewModal />
      <CommunicationApplyModal />
    </div>
  )
}
