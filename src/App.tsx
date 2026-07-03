import MapWorkbench from '@/views/MapWorkbench'
import 'dayjs/locale/zh-cn'
import '@/styles/global.css'

// 默认进入精简版全屏地图工作台（最小化验证）
// 如需切回完整的指挥中心工作台，把下一行换成 <DemoWorkbench /> 即可
export default function App() {
  return <MapWorkbench />
}
