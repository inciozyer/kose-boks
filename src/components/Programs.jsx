import { useState } from 'react'
import { SESSION_TYPES, typeOf, uid, encodeProgram, decodeProgram, clampInt } from '../store.js'
import { fmtDur, fmtClock, planTotalSec, fmtDate, shareOrCopy, copyText } from '../utils.js'
import Modal from './Modal.jsx'
import { askConfirm } from './Confirm.jsx'

const emptyBlock = () => ({ id: uid(), title: 'Torba', rounds: 3, roundSec: 180, restSec: 60, note: '', type: 'torba' })
const emptyProgram = (coach) => ({
  id: uid(), name: '', coach: coach || '', level: 'Başlangıç', description: '',
  days: [{ id: uid(), name: 'Gün 1', blocks: [emptyBlock()] }],
})

export default function Programs({ state, update, onStartDay, toast }) {
  const { programs, sessions, settings } = state
  const coach = settings.coachMode
  const [openId, setOpenId] = useState(null)
  const [draft, setDraft] = useState(null)
  const [importOpen, setImportOpen] = useState(false)
  const [shareFor, setShareFor] = useState(null)

  const open = programs.find((p) => p.id === openId)

  const saveDraft = () => {
    if (!draft.name.trim()) { toast('Programa bir ad ver.'); return }
    if (!draft.days.length || draft.days.some((d) => !d.blocks.length)) { toast('Her günde en az bir blok olmalı.'); return }
    update((s) => {
      const exists = s.programs.some((p) => p.id === draft.id)
      return { ...s, programs: exists ? s.programs.map((p) => (p.id === draft.id ? draft : p)) : [draft, ...s.programs] }
    })
    setOpenId(draft.id)
    setDraft(null)
    toast('Program kaydedildi.')
  }

  const remove = async (p) => {
    if (!(await askConfirm(`“${p.name}” silinsin mi? Günlükteki kayıtların silinmez.`, 'Sil'))) return
    update((s) => ({ ...s, programs: s.programs.filter((x) => x.id !== p.id) }))
    setOpenId(null)
  }

  if (draft) return <Editor draft={draft} setDraft={setDraft} onSave={saveDraft} onCancel={() => setDraft(null)} />

  if (open) {
    return (
      <div className="screen">
        <button className="back" onClick={() => setOpenId(null)}>‹ Programlar</button>
        <div className="screen-head">
          <h1>{open.name}</h1>
        </div>
        <div className="muted small">
          {open.coach && <>Antrenör: <strong>{open.coach}</strong> · </>}{open.level} · {open.days.length} gün
        </div>
        {open.description && <p className="desc">{open.description}</p>}

        <div className="row gap wrap">
          <button className="btn ghost sm" onClick={() => setShareFor(open)}>↗ Paylaş</button>
          {coach && <button className="btn ghost sm" onClick={() => setDraft(JSON.parse(JSON.stringify(open)))}>✎ Düzenle</button>}
          <button className="btn ghost sm" onClick={() => setDraft({ ...JSON.parse(JSON.stringify(open)), id: uid(), name: `${open.name} (kopya)` })}>⧉ Kopyala</button>
          <button className="btn ghost sm danger-text" onClick={() => remove(open)}>Sil</button>
        </div>

        {open.days.map((d) => {
          const done = sessions.filter((s) => s.programId === open.id && s.dayId === d.id)
          const last = done.map((s) => s.date).sort().pop()
          return (
            <div className="card day-card" key={d.id}>
              <div className="row between">
                <div>
                  <h3>{d.name}</h3>
                  <div className="muted small">
                    ≈ {Math.round(planTotalSec(d.blocks) / 60)} dk · {d.blocks.reduce((a, b) => a + b.rounds, 0)} raunt
                    {done.length > 0 && <> · ✓ {done.length} kez (son: {fmtDate(last, false)})</>}
                  </div>
                </div>
                <button className="btn primary sm" onClick={() => onStartDay(open, d)}>▶ Başlat</button>
              </div>
              {d.blocks.map((b) => (
                <div className="block-row" key={b.id}>
                  <span className="block-icon">{typeOf(b.type).icon}</span>
                  <div className="grow">
                    <div>{b.title}</div>
                    <div className="muted small">{b.rounds} × {fmtDur(b.roundSec)}{b.restSec ? ` · ${fmtDur(b.restSec)} dinlenme` : ''}</div>
                    {b.note && <div className="block-note">{b.note}</div>}
                  </div>
                </div>
              ))}
            </div>
          )
        })}
        {shareFor && <ShareModal program={shareFor} onClose={() => setShareFor(null)} toast={toast} />}
      </div>
    )
  }

  return (
    <div className="screen">
      <div className="screen-head">
        <h1>Programlar</h1>
        {coach && <button className="btn primary sm" onClick={() => setDraft(emptyProgram(settings.name))}>+ Yeni</button>}
      </div>

      <div className="mode-switch card">
        <div className="grow">
          <strong>{coach ? '🧑‍🏫 Antrenör modu' : '🥊 Sporcu modu'}</strong>
          <div className="muted small">
            {coach ? 'Program hazırla, düzenle ve sporcularına kod/link olarak gönder.' : 'Antrenöründen gelen programı içe aktar ve takip et.'}
          </div>
        </div>
        <label className="switch">
          <input type="checkbox" checked={coach} onChange={(e) => update((s) => ({ ...s, settings: { ...s.settings, coachMode: e.target.checked } }))} />
          <span />
        </label>
      </div>

      <button className="btn ghost full" onClick={() => setImportOpen(true)}>⤓ Program kodunu içe aktar</button>

      {programs.length === 0 && (
        <div className="empty"><div className="empty-icon">📋</div><p>Program yok.</p></div>
      )}

      {programs.map((p) => (
        <button className="program-card" key={p.id} onClick={() => setOpenId(p.id)}>
          <div className="grow left">
            <strong>{p.name}</strong>
            <div className="muted small">{p.coach ? `${p.coach} · ` : ''}{p.level} · {p.days.length} gün</div>
            {p.description && <div className="program-desc">{p.description}</div>}
          </div>
          <span className="chev">›</span>
        </button>
      ))}

      {importOpen && (
        <ImportModal
          onClose={() => setImportOpen(false)}
          onImport={(p) => {
            update((s) => ({ ...s, programs: [p, ...s.programs] }))
            setImportOpen(false)
            setOpenId(p.id)
            toast(`“${p.name}” eklendi.`)
          }}
        />
      )}
    </div>
  )
}

function ShareModal({ program, onClose, toast }) {
  const code = encodeProgram({
    name: program.name, coach: program.coach, level: program.level, description: program.description,
    days: program.days.map((d) => ({ name: d.name, blocks: d.blocks.map(({ id, ...b }) => b) })),
  })
  const base = typeof location !== 'undefined' && location.protocol.startsWith('http') ? `${location.origin}${location.pathname}` : ''
  const link = base ? `${base}#p=${code}` : ''
  const message = `🥊 “${program.name}” antrenman programı${program.coach ? ` (${program.coach})` : ''}\n\n${link ? `Açmak için: ${link}\n\nYa da ` : ''}Köşe uygulamasında Programlar › “Program kodunu içe aktar” bölümüne bu kodu yapıştır:\n\n${code}`
  return (
    <Modal title="Programı paylaş" onClose={onClose}>
      <p className="muted small">Sporcun bu mesajı açınca program kendi telefonuna eklenir. Mesajlaşma ve canlı takip bir sonraki aşamada gelecek.</p>
      <textarea className="code-box" readOnly rows="6" value={code} onFocus={(e) => e.target.select()} />
      <div className="row gap">
        <button className="btn primary grow" onClick={async () => { const r = await shareOrCopy(message, program.name); if (r) toast(`Mesaj ${r}.`) }}>Mesaj olarak paylaş</button>
        <button className="btn ghost" onClick={async () => { const r = await copyText(code); toast(r ? 'Kod kopyalandı.' : 'Kopyalanamadı.') }}>Kodu kopyala</button>
      </div>
    </Modal>
  )
}

function ImportModal({ onClose, onImport, initialCode = '' }) {
  const [code, setCode] = useState(initialCode)
  const [err, setErr] = useState('')
  let preview = null
  try { if (code.trim()) preview = decodeProgram(code) } catch { preview = null }
  return (
    <Modal title="Program içe aktar" onClose={onClose}>
      <p className="muted small">Antrenörünün gönderdiği kodu ya da linki yapıştır.</p>
      <textarea className="code-box" rows="5" value={code} placeholder="Kodu buraya yapıştır" onChange={(e) => { setCode(e.target.value); setErr('') }} />
      {preview && (
        <div className="pill block">✓ {preview.name}{preview.coach ? ` · ${preview.coach}` : ''} · {preview.days.length} gün</div>
      )}
      {code.trim() && !preview && <div className="error small">Kod okunamadı. Tamamını kopyaladığından emin ol.</div>}
      {err && <div className="error small">{err}</div>}
      <button className="btn primary full" disabled={!preview} onClick={() => (preview ? onImport(preview) : setErr('Geçersiz kod'))}>Programı ekle</button>
    </Modal>
  )
}

export { ImportModal }

function DurationInput({ label, value, onChange, min = 0 }) {
  const m = Math.floor(value / 60)
  const s = value % 60
  const set = (mm, ss) => onChange(Math.max(min, clampInt(mm, 0, 30, 0) * 60 + clampInt(ss, 0, 59, 0)))
  return (
    <label className="dur-input">
      {label}
      <div className="row">
        <input type="number" inputMode="numeric" min="0" max="30" value={m} onChange={(e) => set(e.target.value, s)} aria-label={`${label} dakika`} />
        <span>:</span>
        <input type="number" inputMode="numeric" min="0" max="59" step="5" value={String(s).padStart(2, '0')} onChange={(e) => set(m, e.target.value)} aria-label={`${label} saniye`} />
      </div>
    </label>
  )
}

function Editor({ draft, setDraft, onSave, onCancel }) {
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }))
  const setDay = (di, fn) => setDraft((d) => ({ ...d, days: d.days.map((x, i) => (i === di ? fn(x) : x)) }))
  const setBlock = (di, bi, patch) => setDay(di, (day) => ({ ...day, blocks: day.blocks.map((b, i) => (i === bi ? { ...b, ...patch } : b)) }))
  const moveBlock = (di, bi, dir) => setDay(di, (day) => {
    const blocks = [...day.blocks]
    const j = bi + dir
    if (j < 0 || j >= blocks.length) return day
    ;[blocks[bi], blocks[j]] = [blocks[j], blocks[bi]]
    return { ...day, blocks }
  })

  return (
    <div className="screen">
      <div className="screen-head">
        <button className="back" onClick={onCancel}>‹ Vazgeç</button>
        <button className="btn primary sm" onClick={onSave}>Kaydet</button>
      </div>
      <div className="form">
        <label>Program adı<input value={draft.name} placeholder="ör. Turnuva Hazırlığı — 6 Hafta" onChange={(e) => set('name', e.target.value)} /></label>
        <div className="row gap">
          <label className="grow">Antrenör<input value={draft.coach} placeholder="Adın" onChange={(e) => set('coach', e.target.value)} /></label>
          <label className="grow">Seviye
            <select value={draft.level} onChange={(e) => set('level', e.target.value)}>
              <option>Başlangıç</option><option>Orta</option><option>İleri</option>
            </select>
          </label>
        </div>
        <label>Açıklama<textarea rows="2" value={draft.description} placeholder="Haftada kaç gün, hedef ne?" onChange={(e) => set('description', e.target.value)} /></label>
      </div>

      {draft.days.map((day, di) => (
        <div className="card editor-day" key={day.id}>
          <div className="row gap">
            <input className="grow day-name" value={day.name} onChange={(e) => setDay(di, (d) => ({ ...d, name: e.target.value }))} />
            <button className="icon-btn" title="Günü sil" onClick={() => setDraft((d) => ({ ...d, days: d.days.filter((_, i) => i !== di) }))}>🗑</button>
          </div>
          <div className="muted small">≈ {fmtClock(planTotalSec(day.blocks))} toplam</div>

          {day.blocks.map((b, bi) => (
            <div className="editor-block" key={b.id}>
              <div className="row gap">
                <select value={b.type} onChange={(e) => setBlock(di, bi, { type: e.target.value })} aria-label="Tür">
                  {SESSION_TYPES.map((t) => <option key={t.id} value={t.id}>{t.icon} {t.label}</option>)}
                </select>
                <input className="grow" value={b.title} placeholder="Blok adı" onChange={(e) => setBlock(di, bi, { title: e.target.value })} />
              </div>
              <div className="row gap end">
                <label className="rounds-input">Raunt
                  <input type="number" inputMode="numeric" min="1" max="30" value={b.rounds} onChange={(e) => setBlock(di, bi, { rounds: clampInt(e.target.value, 1, 30, 1) })} />
                </label>
                <DurationInput label="Süre" value={b.roundSec} min={5} onChange={(v) => setBlock(di, bi, { roundSec: v })} />
                <DurationInput label="Dinlenme" value={b.restSec} onChange={(v) => setBlock(di, bi, { restSec: v })} />
              </div>
              <input value={b.note} placeholder="Sporcuya not (kombinasyon, tempo…)" onChange={(e) => setBlock(di, bi, { note: e.target.value })} />
              <div className="row gap block-tools">
                <button className="icon-btn" onClick={() => moveBlock(di, bi, -1)} disabled={bi === 0} aria-label="Yukarı">↑</button>
                <button className="icon-btn" onClick={() => moveBlock(di, bi, 1)} disabled={bi === day.blocks.length - 1} aria-label="Aşağı">↓</button>
                <span className="grow" />
                <button className="icon-btn" onClick={() => setDay(di, (d) => ({ ...d, blocks: d.blocks.filter((_, i) => i !== bi) }))} aria-label="Bloğu sil">✕</button>
              </div>
            </div>
          ))}
          <button className="btn ghost full sm" onClick={() => setDay(di, (d) => ({ ...d, blocks: [...d.blocks, emptyBlock()] }))}>+ Blok ekle</button>
        </div>
      ))}
      <button className="btn ghost full" onClick={() => setDraft((d) => ({ ...d, days: [...d.days, { id: uid(), name: `Gün ${d.days.length + 1}`, blocks: [emptyBlock()] }] }))}>+ Gün ekle</button>
      <button className="btn primary full" onClick={onSave}>Programı kaydet</button>
    </div>
  )
}
