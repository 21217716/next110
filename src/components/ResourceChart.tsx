import { useMemo } from 'react'
import ReactECharts from 'echarts-for-react'
import { useAlarmStore } from '@/stores/alarmStore'

/** ECharts 资源态势：摄像头状态分布 + 处置完成度 */
export default function ResourceChart() {
  const nearbyCameras = useAlarmStore((s) => s.nearbyCameras)
  const boundCameras = useAlarmStore((s) => s.boundCameras)
  const evidenceStatus = useAlarmStore((s) => s.evidenceStatus)
  const communicationCheckStatus = useAlarmStore((s) => s.communicationCheckStatus)
  const dispatchStatus = useAlarmStore((s) => s.dispatchStatus)
  const located = useAlarmStore((s) => s.located)
  const currentAlarm = useAlarmStore((s) => s.currentAlarm)

  const online = nearbyCameras.filter((c) => c.status === 'online' && !c.bindStatus).length
  const bound = boundCameras.length
  const offline = nearbyCameras.filter((c) => c.status === 'offline').length

  const donut = useMemo(
    () => ({
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: { bottom: 0, textStyle: { color: '#a8c7ff', fontSize: 11 } },
      series: [
        {
          type: 'pie',
          radius: ['52%', '74%'],
          center: ['50%', '42%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: '#06122b', borderWidth: 2 },
          label: { show: false },
          labelLine: { show: false },
          data: [
            { value: online, name: '在线', itemStyle: { color: '#52c41a' } },
            { value: bound, name: '已绑定', itemStyle: { color: '#fa8c16' } },
            { value: offline, name: '离线', itemStyle: { color: '#5a6b8c' } },
            {
              value: Math.max(0, nearbyCameras.length - online - bound - offline),
              name: '其他',
              itemStyle: { color: '#1677ff' },
            },
          ],
        },
      ],
    }),
    [online, bound, offline, nearbyCameras.length]
  )

  // 处置完成度
  const progress = useMemo(() => {
    if (!currentAlarm) return 0
    let n = 0
    if (located) n += 15
    if (nearbyCameras.length) n += 15
    if (dispatchStatus === '已出警') n += 25
    if (evidenceStatus === '已固化') n += 25
    if (communicationCheckStatus === '已完成') n += 20
    return n
  }, [currentAlarm, located, nearbyCameras.length, dispatchStatus, evidenceStatus, communicationCheckStatus])

  const gauge = useMemo(
    () => ({
      series: [
        {
          type: 'gauge',
          startAngle: 200,
          endAngle: -20,
          min: 0,
          max: 100,
          radius: '92%',
          center: ['50%', '55%'],
          progress: { show: true, width: 10, itemStyle: { color: '#00e5ff' } },
          axisLine: { lineStyle: { width: 10, color: [[1, 'rgba(70,130,220,0.18)']] } },
          pointer: { show: false },
          axisTick: { show: false },
          splitLine: { show: false },
          axisLabel: { show: false },
          detail: {
            valueAnimation: true,
            offsetCenter: [0, '8%'],
            formatter: '{value}%',
            color: '#eaf3ff',
            fontSize: 22,
            fontWeight: 'bolder',
          },
          title: { show: true, offsetCenter: [0, '42%'], color: '#a8c7ff', fontSize: 11 },
          data: [{ value: progress, name: '处置完成度' }],
        },
      ],
    }),
    [progress]
  )

  return (
    <div className="resource-chart">
      <div className="resource-chart__item">
        <div className="resource-chart__cap">摄像头资源分布</div>
        <ReactECharts option={donut} style={{ height: 150 }} opts={{ renderer: 'svg' }} />
      </div>
      <div className="resource-chart__item">
        <div className="resource-chart__cap">警情处置态势</div>
        <ReactECharts option={gauge} style={{ height: 150 }} opts={{ renderer: 'svg' }} />
      </div>
    </div>
  )
}
