import { useMemo, useState } from 'react'
import { SESSION_TYPES, uid } from '../store.js'
import { computeStats, weeklyReport, shareOrCopy, todayStr, fmtDate } from '../utils.js'
import { BarChart, LineChart, GoalRing } from './Charts.jsx'

export default function Progress({ state, update, toast }) {
  const { sessions, settings, weights } = state
  const st = useMemo(() => computeStats(sessions, settings.weeklyGoal), [sessions, settings.weeklyGoal])
  const [metric, setMetric] = useState('minutes')
  const [kg, setKg] = useState('')

  const shareReport = async (offset) => {
    const text = weeklyReport(sessions, settings.weeklyGoal, settings.name, offset)
    const r = await shareOrCopy(text, 'Haftalık antrenman raporu')
    if (r) toast(`Rapor ${r}. WhatsApp'tan antrenörüne gönderebilirsin.`)
    else toast('Kopyalanamadı.')
  }

  const addWeight = (e) => {
    e.preventDefault()
    const v = parseFloat(String(kg).replace(',', '.'))
    if (!v || v < 30 || v > 250) return
    const date = todayStr()
    update((s) => ({
      ...s,
      weights: [...s.weights.filter((w) => w.date !== date), { id: uid(), date, kg: v }].sort((a, b) => (a.date < b.date ? -1 : 1)),
    }))
    setKg('')
    toast('Kilo kaydedildi.')
  }

  const weightSeries = weights.slice(-12).map((w) => ({ label: fmtDate(w.date, false), value: w.kg }))
  const typeTotal = Object.values(st.byType).reduce((a, b) => a + b, 0)

  return (
    <div className="screen">
      <div className="screen-head"><h1>İlerleme</h1></div>

      <div className="card week-card">
        <GoalRing value={st.weekDays} goal={settings.weeklyGoal} />
        <div className="grow">
          <div className="muted small">Bu hafta</div>
          <div className="big">{st.weekMinutes} dk · {st.weekRounds} raunt</div>
          <div className="muted small">
            {st.weekDays >= settings.weeklyGoal
              ? 'Haftalık hedef tamam! 🔥'
              : `Hedefe ${settings.weeklyGoal - st.weekDays} gün kaldı`}
          </div>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat"><div className="stat-num">{st.streak}</div><div className="stat-lbl">hafta hedef serisi</div></div>
        <div className="stat"><div className="stat-num">{st.totalSessions}</div><div className="stat-lbl">antrenman</div></div>
        <div className="stat"><div className="stat-num">{st.totalRounds}</div><div className="stat-lbl">toplam raunt</div></div>
        <div className="stat"><div className="stat-num">{st.avgRpe ? st.avgRpe.toFixed(1) : '–'}</div><div className="stat-lbl">ort. zorluk (30 gün)</div></div>
      </div>

      <div className="card">
        <div className="row between">
          <h3>Son 8 hafta</h3>
          <div className="seg">
            <button className={metric === 'minutes' ? 'active' : ''} onClick={() => setMetric('minutes')}>Dakika</button>
            <button className={metric === 'rounds' ? 'active' : ''} onClick={() => setMetric('rounds')}>Raunt</button>
            <button className={metric === 'days' ? 'active' : ''} onClick={() => setMetric('days')}>Gün</button>
          </div>
        </div>
        <BarChart data={st.weeks} valueKey={metric} />
      </div>

      <div className="card">
        <h3>Zorluk eğilimi</h3>
        {st.rpeSeries.length >= 2
          ? <LineChart data={st.rpeSeries} min={0} max={10} color="var(--orange)" />
          : <p className="muted small">Zorluk puanı verdiğin en az 2 antrenman olunca grafik çıkar.</p>}
      </div>

      {typeTotal > 0 && (
        <div className="card">
          <h3>Antrenman dağılımı</h3>
          {SESSION_TYPES.filter((t) => st.byType[t.id]).sort((a, b) => st.byType[b.id] - st.byType[a.id]).map((t) => {
            const pct = Math.round((st.byType[t.id] / typeTotal) * 100)
            return (
              <div className="dist-row" key={t.id}>
                <span className="dist-lbl">{t.icon} {t.label}</span>
                <div className="dist-bar"><div style={{ width: `${pct}%` }} /></div>
                <span className="dist-pct">{pct}%</span>
              </div>
            )
          })}
        </div>
      )}

      <div className="card">
        <h3>Kilo takibi</h3>
        <form className="row gap" onSubmit={addWeight}>
          <input className="grow" type="text" inputMode="decimal" placeholder="Bugünkü kilon (ör. 74,5)" value={kg} onChange={(e) => setKg(e.target.value)} />
          <button className="btn primary" type="submit">Ekle</button>
        </form>
        {weightSeries.length >= 2 && <LineChart data={weightSeries} color="var(--blue)" />}
        {weightSeries.length === 1 && <p className="muted small">İlk kayıt: {weightSeries[0].value} kg. Grafik ikinci kayıttan sonra çıkar.</p>}
      </div>

      <div className="card">
        <h3>Antrenörüne rapor gönder</h3>
        <p className="muted small">Haftanın özetini hazırlar; WhatsApp veya istediğin uygulamayla paylaşabilirsin.</p>
        <div className="row gap">
          <button className="btn primary grow" onClick={() => shareReport(0)}>Bu hafta</button>
          <button className="btn ghost grow" onClick={() => shareReport(1)}>Geçen hafta</button>
        </div>
      </div>
    </div>
  )
}
