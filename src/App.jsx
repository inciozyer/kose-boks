import { useCallback, useEffect, useRef, useState } from 'react'
import { loadState, saveState, resetState, uid, decodeProgram } from './store.js'
import { todayStr } from './utils.js'
import Timer from './components/Timer.jsx'
import Programs, { ImportModal } from './components/Programs.jsx'
import Log from './components/Log.jsx'
import Progress from './components/Progress.jsx'
import SessionForm from './components/SessionForm.jsx'
import Modal from './components/Modal.jsx'
import Stepper from './components/Stepper.jsx'
import ConfirmHost, { askConfirm } from './components/Confirm.jsx'

const TABS = [
  { id: 'timer', label: 'Zamanlayıcı', icon: '⏱' },
  { id: 'programs', label: 'Programlar', icon: '📋' },
  { id: 'log', label: 'Günlük', icon: '📓' },
  { id: 'progress', label: 'İlerleme', icon: '📈' },
]

export default function App() {
  const [state, setState] = useState(loadState)
  const [tab, setTab] = useState('timer')
  const [plan, setPlan] = useState(null)
  const [form, setForm] = useState(null) // { initial }
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [linkCode, setLinkCode] = useState(null)
  const [toastMsg, setToastMsg] = useState('')
  const toastTimer = useRef(null)

  useEffect(() => { saveState(state) }, [state])

  const update = useCallback((fn) => setState((s) => fn(s)), [])
  const toast = useCallback((msg) => {
    setToastMsg(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToastMsg(''), 2800)
  }, [])

  // Antrenörden gelen link: ...#p=KOD
  useEffect(() => {
    try {
      const m = location.hash.match(/[#&]p=([^&]+)/)
      if (m) {
        decodeProgram(m[1])
        setLinkCode(m[1])
        setTab('programs')
        history.replaceState(null, '', location.pathname + location.search)
      }
    } catch { /* geçersiz link */ }
  }, [])

  const startDay = (program, day) => {
    setPlan({ programId: program.id, programName: program.name, dayId: day.id, dayName: day.name, blocks: day.blocks })
    setTab('timer')
  }

  const saveSession = (data) => {
    update((s) => {
      if (data.id) return { ...s, sessions: s.sessions.map((x) => (x.id === data.id ? { ...x, ...data } : x)) }
      return { ...s, sessions: [...s.sessions, { ...data, id: uid(), createdAt: Date.now() }] }
    })
    setForm(null)
    if (!data.id) { setPlan(null); toast('Antrenman kaydedildi. 💪') }
  }

  const deleteSession = async (id) => {
    if (!(await askConfirm('Bu antrenman kaydı silinsin mi?', 'Sil'))) return
    update((s) => ({ ...s, sessions: s.sessions.filter((x) => x.id !== id) }))
    setForm(null)
  }

  const greeting = () => {
    const h = new Date().getHours()
    const g = h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar'
    return state.settings.name ? `${g}, ${state.settings.name}` : g
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img className="logo" src="./icon.svg" alt="" width="36" height="36" />
          <div>
            <div className="brand-name">Köşe</div>
            <div className="muted tiny">{greeting()}</div>
          </div>
        </div>
        <button className="icon-btn" onClick={() => setSettingsOpen(true)} aria-label="Ayarlar">⚙</button>
      </header>

      <main className="content">
        {/* Zamanlayıcı hep açık kalır; sekme değişince antrenman sıfırlanmaz */}
        <div hidden={tab !== 'timer'}>
          <Timer
            cfg={state.timer}
            setCfg={(timer) => update((s) => ({ ...s, timer }))}
            plan={plan}
            clearPlan={() => setPlan(null)}
            settings={state.settings}
            onFinished={(w) => setForm({ initial: { date: todayStr(), notes: '', rpe: 6, ...w } })}
          />
        </div>
        {tab === 'programs' && <Programs state={state} update={update} onStartDay={startDay} toast={toast} />}
        {tab === 'log' && <Log sessions={state.sessions} onAdd={() => setForm({ initial: {} })} onEdit={(s) => setForm({ initial: s })} />}
        {tab === 'progress' && <Progress state={state} update={update} toast={toast} />}
      </main>

      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            <span className="tab-icon">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {form && (
        <SessionForm
          initial={form.initial}
          onSave={saveSession}
          onClose={() => setForm(null)}
          onDelete={form.initial.id ? () => deleteSession(form.initial.id) : null}
        />
      )}

      {linkCode && (
        <ImportModal
          initialCode={linkCode}
          onClose={() => setLinkCode(null)}
          onImport={(p) => {
            update((s) => ({ ...s, programs: [p, ...s.programs] }))
            setLinkCode(null)
            toast(`“${p.name}” eklendi.`)
          }}
        />
      )}

      {settingsOpen && <Settings state={state} update={update} setState={setState} onClose={() => setSettingsOpen(false)} toast={toast} />}

      <ConfirmHost />
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
    </div>
  )
}

function Settings({ state, update, setState, onClose, toast }) {
  const s = state.settings
  const setS = (k, v) => update((st) => ({ ...st, settings: { ...st.settings, [k]: v } }))
  const fileRef = useRef(null)

  const exportData = () => {
    try {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `kose-yedek-${todayStr()}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    } catch { toast('Yedek indirilemedi.') }
  }

  const importData = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const data = JSON.parse(reader.result)
        if (!Array.isArray(data.sessions) || !Array.isArray(data.programs)) throw new Error()
        if (!(await askConfirm('Mevcut verilerin bu yedekle değiştirilecek. Devam edilsin mi?', 'Yükle'))) return
        setState({ ...loadState(), ...data })
        toast('Yedek yüklendi.')
        onClose()
      } catch { toast('Yedek dosyası okunamadı.') }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <Modal title="Ayarlar" onClose={onClose}>
      <div className="form">
        <label>Adın<input value={s.name} placeholder="Raporlarda ve programlarda görünür" onChange={(e) => setS('name', e.target.value)} /></label>
        <Stepper label="Haftalık hedef (gün)" value={s.weeklyGoal} min={1} max={7} step={1} format={(v) => v} onChange={(v) => setS('weeklyGoal', v)} />
        <label className="toggle-row">
          <span>Sesler (gong, uyarı)</span>
          <span className="switch"><input type="checkbox" checked={s.sound} onChange={(e) => setS('sound', e.target.checked)} /><span /></span>
        </label>
        <label className="toggle-row">
          <span>Titreşim</span>
          <span className="switch"><input type="checkbox" checked={s.vibrate} onChange={(e) => setS('vibrate', e.target.checked)} /><span /></span>
        </label>
        <label className="toggle-row">
          <span>Antrenör modu</span>
          <span className="switch"><input type="checkbox" checked={s.coachMode} onChange={(e) => setS('coachMode', e.target.checked)} /><span /></span>
        </label>

        <h3>Veriler</h3>
        <p className="muted small">Veriler yalnızca bu cihazda saklanır. Telefon değiştirirken yedek al.</p>
        <div className="row gap">
          <button className="btn ghost grow" onClick={exportData}>Yedeği indir</button>
          <button className="btn ghost grow" onClick={() => fileRef.current?.click()}>Yedek yükle</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importData} />
        </div>
        <button
          className="btn danger full"
          onClick={async () => {
            if (await askConfirm('Tüm antrenman kayıtları, programlar ve ayarlar silinecek. Emin misin?', 'Sıfırla')) {
              setState(resetState())
              toast('Veriler sıfırlandı.')
              onClose()
            }
          }}
        >
          Tüm verileri sıfırla
        </button>
        <p className="muted tiny center">Köşe v0.1 · Aşama 1</p>
      </div>
    </Modal>
  )
}
