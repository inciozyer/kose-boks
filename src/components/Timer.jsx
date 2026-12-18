import { useEffect, useMemo, useRef, useState } from 'react'
import { TIMER_PRESETS, typeOf } from '../store.js'
import { fmtClock, fmtDur, planTotalSec } from '../utils.js'
import { initAudio, bell, beep, clack, vibrate } from '../audio.js'
import Stepper from './Stepper.jsx'

function buildPhases(blocks, prepSec) {
  const ph = []
  if (prepSec > 0) ph.push({ kind: 'prep', dur: prepSec, title: 'Hazırlan', next: blocks[0]?.title })
  blocks.forEach((b, bi) => {
    for (let r = 1; r <= b.rounds; r++) {
      ph.push({ kind: 'round', dur: b.roundSec, title: b.title, note: b.note, round: r, rounds: b.rounds, blockIdx: bi, type: b.type })
      const lastRound = r === b.rounds
      if (!lastRound && b.restSec > 0) {
        ph.push({ kind: 'rest', dur: b.restSec, title: 'Dinlenme', next: `${b.title} · Raunt ${r + 1}`, blockIdx: bi })
      } else if (lastRound && bi < blocks.length - 1) {
        ph.push({ kind: 'rest', dur: Math.max(b.restSec, 15), title: 'Blok arası', next: blocks[bi + 1].title, blockIdx: bi })
      }
    }
  })
  return ph
}

export default function Timer({ cfg, setCfg, plan: selectedPlan, clearPlan, settings, onFinished }) {
  const liveMeta = useRef(selectedPlan)
  const blocks = useMemo(
    () => (selectedPlan ? selectedPlan.blocks : [{ title: 'Raunt', rounds: cfg.rounds, roundSec: cfg.roundSec, restSec: cfg.restSec, type: 'torba' }]),
    [selectedPlan, cfg.rounds, cfg.roundSec, cfg.restSec],
  )
  const planPhases = useMemo(() => buildPhases(blocks, cfg.prepSec), [blocks, cfg.prepSec])

  const [status, setStatus] = useState('idle') // idle | running | paused | done
  // Antrenman başlayınca fazlar sabitlenir; o sırada başka program seçilse de akış bozulmaz
  const liveRef = useRef(planPhases)
  const phases = status === 'idle' ? planPhases : liveRef.current
  const plan = status === 'idle' ? selectedPlan : liveMeta.current
  const [idx, setIdx] = useState(0)
  const [remain, setRemain] = useState(phases[0]?.dur || 0)
  const rt = useRef({ endAt: 0, idx: 0, fired: new Set(), pausedRem: 0 })
  const wakeRef = useRef(null)
  const settingsRef = useRef(settings)
  settingsRef.current = settings

  // Ayar değişirse ve çalışmıyorsa sıfırla
  useEffect(() => {
    if (status === 'idle') {
      setIdx(0)
      setRemain(phases[0]?.dur || 0)
    }
  }, [phases]) // eslint-disable-line react-hooks/exhaustive-deps

  const sound = (fn) => { if (settingsRef.current.sound) fn() }
  const buzz = (p) => { if (settingsRef.current.vibrate) vibrate(p) }

  const onEnterPhase = (ph, prev) => {
    if (ph.kind === 'round') { sound(() => bell(1)); buzz([300]) }
    else if (ph.kind === 'rest' && prev?.kind === 'round') { sound(() => bell(2)); buzz([200, 100, 200]) }
  }

  // Zamanlayıcı döngüsü — ekran arka plandayken de doğru kalması için gerçek saate göre hesaplar
  useEffect(() => {
    if (status !== 'running') return undefined
    const tick = () => {
      const r = rt.current
      let rem = (r.endAt - Date.now()) / 1000
      if (rem <= 0) {
        let i = r.idx
        while (rem <= 0 && i < phases.length - 1) {
          i++
          r.endAt += phases[i].dur * 1000
          rem = (r.endAt - Date.now()) / 1000
        }
        if (rem <= 0) {
          setStatus('done')
          setRemain(0)
          sound(() => bell(3))
          buzz([400, 150, 400, 150, 400])
          return
        }
        onEnterPhase(phases[i], phases[i - 1])
        r.idx = i
        setIdx(i)
      }
      const ph = phases[r.idx]
      const whole = Math.ceil(rem)
      const key = `${r.idx}-${whole}`
      if (!r.fired.has(key)) {
        r.fired.add(key)
        if (ph.kind === 'round' && whole === cfg.warnSec && ph.dur > cfg.warnSec + 5) { sound(clack); buzz([80, 80, 80]) }
        if ((ph.kind === 'rest' || ph.kind === 'prep') && whole <= 3 && whole >= 1) sound(() => beep(whole === 1 ? 1200 : 900))
      }
      setRemain(rem)
    }
    tick()
    const t = setInterval(tick, 100)
    return () => clearInterval(t)
  }, [status, phases, cfg.warnSec]) // eslint-disable-line react-hooks/exhaustive-deps

  // Ekranın kararmasını engelle
  const lockScreen = async () => {
    try { if ('wakeLock' in navigator) wakeRef.current = await navigator.wakeLock.request('screen') } catch { /* yoksay */ }
  }
  const unlockScreen = () => { try { wakeRef.current?.release() } catch { /* yoksay */ } wakeRef.current = null }
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === 'visible' && status === 'running') lockScreen() }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [status])
  useEffect(() => () => unlockScreen(), [])

  const start = () => {
    initAudio()
    const r = rt.current
    if (status === 'paused') {
      r.endAt = Date.now() + r.pausedRem * 1000
    } else {
      liveRef.current = planPhases
      liveMeta.current = selectedPlan
      r.idx = 0
      r.fired = new Set()
      r.endAt = Date.now() + planPhases[0].dur * 1000
      setIdx(0)
      onEnterPhase(planPhases[0], null)
    }
    setStatus('running')
    lockScreen()
  }
  const pause = () => {
    rt.current.pausedRem = Math.max(0, (rt.current.endAt - Date.now()) / 1000)
    setStatus('paused')
    unlockScreen()
  }
  const reset = () => {
    setStatus('idle')
    setIdx(0)
    setRemain(planPhases[0]?.dur || 0)
    rt.current.fired = new Set()
    unlockScreen()
  }
  const skip = () => {
    const r = rt.current
    const now = Date.now()
    if (status === 'running') r.endAt = now
    else if (status === 'paused') {
      if (r.idx >= phases.length - 1) { setStatus('done'); setRemain(0); return }
      r.idx++
      r.pausedRem = phases[r.idx].dur
      setIdx(r.idx)
      setRemain(phases[r.idx].dur)
    }
  }

  // Yapılan iş: tamamlanan fazlar + mevcut fazın geçen kısmı
  const doneWork = () => {
    let sec = 0
    let rounds = 0
    const minutesByType = {}
    const upto = status === 'done' ? phases.length : idx
    for (let i = 0; i < upto; i++) {
      if (phases[i].kind === 'prep') continue
      sec += phases[i].dur
      if (phases[i].kind === 'round') {
        rounds++
        minutesByType[phases[i].type] = (minutesByType[phases[i].type] || 0) + phases[i].dur
      }
    }
    if (status !== 'done' && phases[idx] && phases[idx].kind !== 'prep') {
      const part = phases[idx].dur - remain
      sec += part
      if (phases[idx].kind === 'round' && part > phases[idx].dur * 0.5) rounds++
    }
    const type = Object.entries(minutesByType).sort((a, b) => b[1] - a[1])[0]?.[0] || 'torba'
    return { minutes: Math.max(1, Math.round(sec / 60)), rounds, type }
  }

  const finish = () => {
    const w = doneWork()
    onFinished({
      ...w,
      programId: plan?.programId,
      programName: plan?.programName,
      dayId: plan?.dayId,
      dayName: plan?.dayName,
    })
    reset()
  }

  const ph = phases[idx] || phases[0]
  const progress = ph ? 1 - Math.max(0, remain) / ph.dur : 0
  const totalSec = planTotalSec(blocks, cfg.prepSec)
  const phaseClass = status === 'done' ? 'done' : status === 'idle' ? 'idle' : ph.kind
  const warn = ph?.kind === 'round' && status === 'running' && remain <= cfg.warnSec
  const R = 132
  const C = 2 * Math.PI * R

  return (
    <div className={`timer-screen phase-${phaseClass}`}>
      {plan && (
        <div className="plan-banner">
          <div>
            <div className="muted small">{plan.programName}</div>
            <strong>{plan.dayName}</strong>
          </div>
          {status === 'idle' && <button className="btn ghost sm" onClick={clearPlan}>Planı kaldır</button>}
        </div>
      )}

      <div className={`ring-wrap ${warn ? 'warn' : ''}`}>
        <svg viewBox="0 0 300 300" className="ring">
          <circle cx="150" cy="150" r={R} className="ring-bg" />
          <circle
            cx="150" cy="150" r={R} className="ring-fg"
            strokeDasharray={C}
            strokeDashoffset={status === 'idle' ? C : C * (1 - progress)}
            transform="rotate(-90 150 150)"
          />
        </svg>
        <div className="ring-center">
          {status === 'done' ? (
            <>
              <div className="phase-label">BİTTİ</div>
              <div className="clock">🥊</div>
              <div className="sub">Eline sağlık!</div>
            </>
          ) : status === 'idle' ? (
            <>
              <div className="phase-label">{plan ? `${blocks.length} BLOK` : `${cfg.rounds} RAUNT`}</div>
              <div className="clock">{fmtClock(totalSec)}</div>
              <div className="sub">toplam süre</div>
            </>
          ) : (
            <>
              <div className="phase-label">
                {ph.kind === 'round' ? `RAUNT ${ph.round}/${ph.rounds}` : ph.kind === 'prep' ? 'HAZIRLAN' : ph.title.toUpperCase()}
              </div>
              <div className="clock">{fmtClock(remain)}</div>
              <div className="sub">
                {ph.kind === 'round' ? (plan ? ph.title : 'Çalış!') : ph.next ? `Sıradaki: ${ph.next}` : ''}
              </div>
            </>
          )}
        </div>
      </div>

      {status !== 'idle' && status !== 'done' && ph.kind === 'round' && ph.note && (
        <div className="coach-note">📋 {ph.note}</div>
      )}

      <div className="timer-controls">
        {status === 'idle' && <button className="btn primary xl" onClick={start}>▶ Başlat</button>}
        {status === 'running' && (
          <>
            <button className="btn ghost" onClick={skip} title="Fazı atla">⏭</button>
            <button className="btn primary xl" onClick={pause}>❚❚ Duraklat</button>
            <button className="btn ghost" onClick={reset} title="Sıfırla">⟲</button>
          </>
        )}
        {status === 'paused' && (
          <div className="paused-actions">
            <button className="btn primary xl" onClick={start}>▶ Devam</button>
            <div className="row gap">
              <button className="btn ghost" onClick={skip}>⏭ Atla</button>
              <button className="btn ghost" onClick={reset}>⟲ Sıfırla</button>
              <button className="btn ghost" onClick={finish}>✓ Bitir & kaydet</button>
            </div>
          </div>
        )}
        {status === 'done' && (
          <div className="paused-actions">
            <button className="btn primary xl" onClick={finish}>📝 Günlüğe kaydet</button>
            <button className="btn ghost" onClick={reset}>Kaydetmeden kapat</button>
          </div>
        )}
      </div>

      {status === 'idle' && !plan && (
        <div className="card">
          <div className="chips">
            {TIMER_PRESETS.map((p) => {
              const active = p.rounds === cfg.rounds && p.roundSec === cfg.roundSec && p.restSec === cfg.restSec
              return (
                <button
                  key={p.id}
                  className={`chip ${active ? 'active' : ''}`}
                  onClick={() => setCfg({ ...cfg, rounds: p.rounds, roundSec: p.roundSec, restSec: p.restSec })}
                >
                  {p.name}
                </button>
              )
            })}
          </div>
          <div className="steppers">
            <Stepper label="Raunt" value={cfg.rounds} min={1} max={30} step={1} format={(v) => v} onChange={(v) => setCfg({ ...cfg, rounds: v })} />
            <Stepper label="Raunt süresi" value={cfg.roundSec} min={15} max={600} step={15} format={fmtClock} onChange={(v) => setCfg({ ...cfg, roundSec: v })} />
            <Stepper label="Dinlenme" value={cfg.restSec} min={0} max={300} step={15} format={fmtClock} onChange={(v) => setCfg({ ...cfg, restSec: v })} />
            <Stepper label="Hazırlık" value={cfg.prepSec} min={0} max={60} step={5} format={(v) => `${v} sn`} onChange={(v) => setCfg({ ...cfg, prepSec: v })} />
            <Stepper label="Son uyarı" value={cfg.warnSec} min={0} max={30} step={5} format={(v) => (v ? `${v} sn` : 'Kapalı')} onChange={(v) => setCfg({ ...cfg, warnSec: v })} />
          </div>
        </div>
      )}

      {status === 'idle' && plan && (
        <div className="card">
          {plan.blocks.map((b) => (
            <div className="block-row" key={b.id}>
              <span className="block-icon">{typeOf(b.type).icon}</span>
              <div className="grow">
                <div>{b.title}</div>
                <div className="muted small">
                  {b.rounds} × {fmtDur(b.roundSec)}{b.restSec ? ` · ${fmtDur(b.restSec)} dinlenme` : ''}
                </div>
              </div>
            </div>
          ))}
          <div className="steppers">
            <Stepper label="Hazırlık" value={cfg.prepSec} min={0} max={60} step={5} format={(v) => `${v} sn`} onChange={(v) => setCfg({ ...cfg, prepSec: v })} />
            <Stepper label="Son uyarı" value={cfg.warnSec} min={0} max={30} step={5} format={(v) => (v ? `${v} sn` : 'Kapalı')} onChange={(v) => setCfg({ ...cfg, warnSec: v })} />
          </div>
        </div>
      )}

      {status === 'idle' && (
        <p className="muted small center">Raunt başında tek gong, sonunda çift gong, son {cfg.warnSec || '—'} saniyede tık sesi çalar. Antrenman sırasında ekran açık kalır.</p>
      )}
    </div>
  )
}
