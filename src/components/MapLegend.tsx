/** 地图右上角图例 */
const LEGEND = [
  { color: '#ff4d4f', label: '报警人', shape: 'dot' },
  { color: '#1677ff', label: '基站', shape: 'tower' },
  { color: '#52c41a', label: '在线摄像头', shape: 'cam' },
  { color: '#8c8c8c', label: '离线摄像头', shape: 'cam' },
  { color: '#fa8c16', label: '已绑定摄像头', shape: 'cam' },
  { color: '#722ed1', label: '重点摄像头', shape: 'cam' },
  { color: '#00e5ff', label: '通信线索', shape: 'dot' },
]

export default function MapLegend() {
  return (
    <div className="map-legend">
      <div className="map-legend__title">图例</div>
      <ul className="map-legend__list">
        {LEGEND.map((it) => (
          <li key={it.label}>
            <span
              className={`legend-glyph legend-glyph--${it.shape}`}
              style={
                it.shape === 'cam'
                  ? { background: it.color }
                  : { background: it.color, boxShadow: `0 0 6px ${it.color}` }
              }
            />
            <span>{it.label}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
