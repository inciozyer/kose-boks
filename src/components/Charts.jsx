// Hafif SVG grafikler (harici kütüphane yok)

export function BarChart({ data, valueKey = 'value', unit = '', height = 160, color = 'var(--red)', highlightLast = true }) {
  const W = 320
  const H = height
  const padB = 22
  const padT = 18
  const max = Math.max(1, ...data.map((d) => d[valueKey]))
  const bw = W / data.length
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Çubuk grafik">
      <line x1="0" x2={W} y1={H - padB} y2={H - padB} className="axis" />
      {data.map((d, i) => {
        const v = d[valueKey]
        const h = ((H - padB - padT) * v) / max
        const x = i * bw + bw * 0.18
        const y = H - padB - h
        const last = highlightLast && i === data.length - 1
        return (
          <g key={i}>
            <rect x={x} y={y} width={bw * 0.64} height={Math.max(h, v ? 2 : 0)} rx="3" fill={color} opacity={last ? 1 : 0.55} />
            {v > 0 && <text x={x + bw * 0.32} y={y - 5} textAnchor="middle" className="chart-val">{v}{unit}</text>}
            <text x={x + bw * 0.32} y={H - 6} textAnchor="middle" className="chart-lbl">{d.label}</text>
          </g>
        )
      })}
    </svg>
  )
}

export function LineChart({ data, min, max, height = 150, color = 'var(--gold)', unit = '' }) {
  const W = 320
  const H = height
  const padX = 16
  const padT = 20
  const padB = 22
  if (data.length === 0) return null
  const vals = data.map((d) => d.value)
  const lo = min ?? Math.floor(Math.min(...vals) - 1)
  const hi = max ?? Math.ceil(Math.max(...vals) + 1)
  const span = hi - lo || 1
  const x = (i) => (data.length === 1 ? W / 2 : padX + (i * (W - 2 * padX)) / (data.length - 1))
  const y = (v) => padT + (H - padT - padB) * (1 - (v - lo) / span)
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(' ')
  const area = `${path} L${x(data.length - 1).toFixed(1)},${H - padB} L${x(0).toFixed(1)},${H - padB} Z`
  const labelEvery = Math.ceil(data.length / 5)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Çizgi grafik">
      <line x1="0" x2={W} y1={H - padB} y2={H - padB} className="axis" />
      <path d={area} fill={color} opacity="0.12" />
      <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {data.map((d, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(d.value)} r="3.5" fill={color} />
          {(i === data.length - 1 || data.length <= 8) && (
            <text x={x(i)} y={y(d.value) - 8} textAnchor="middle" className="chart-val">{d.value}{unit}</text>
          )}
          {(i % labelEvery === 0 || i === data.length - 1) && (
            <text x={x(i)} y={H - 6} textAnchor="middle" className="chart-lbl">{d.label}</text>
          )}
        </g>
      ))}
    </svg>
  )
}

export function GoalRing({ value, goal, size = 92 }) {
  const r = 38
  const c = 2 * Math.PI * r
  const p = Math.min(1, value / Math.max(1, goal))
  return (
    <svg viewBox="0 0 92 92" width={size} height={size} className="goal-ring">
      <circle cx="46" cy="46" r={r} className="ring-bg" strokeWidth="9" />
      <circle cx="46" cy="46" r={r} fill="none" stroke={p >= 1 ? 'var(--green)' : 'var(--red)'} strokeWidth="9" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - p)} transform="rotate(-90 46 46)" />
      <text x="46" y="44" textAnchor="middle" className="goal-num">{value}/{goal}</text>
      <text x="46" y="60" textAnchor="middle" className="goal-lbl">gün</text>
    </svg>
  )
}
