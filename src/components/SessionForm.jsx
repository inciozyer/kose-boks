import { useState } from 'react'
import { SESSION_TYPES } from '../store.js'
import { todayStr, rpeColor } from '../utils.js'
import Modal from './Modal.jsx'

const RPE_TEXT = {
  1: 'Çok hafif', 2: 'Hafif', 3: 'Rahat', 4: 'Orta', 5: 'Orta-zor',
  6: 'Zor', 7: 'Epey zor', 8: 'Çok zor', 9: 'Neredeyse maksimum', 10: 'Maksimum',
}

export default function SessionForm({ initial, onSave, onClose, onDelete }) {
  const [f, setF] = useState({
    date: todayStr(), type: 'torba', minutes: 45, rounds: 0, rpe: 6, notes: '',
    ...initial,
  })
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }))
  const submit = (e) => {
    e.preventDefault()
    onSave({
      ...f,
      minutes: Math.max(1, parseInt(f.minutes, 10) || 1),
      rounds: Math.max(0, parseInt(f.rounds, 10) || 0),
      rpe: parseInt(f.rpe, 10) || null,
      notes: f.notes.trim(),
    })
  }

  return (
    <Modal title={initial?.id ? 'Antrenmanı düzenle' : 'Antrenmanı kaydet'} onClose={onClose}>
      <form onSubmit={submit} className="form">
        {f.programName && (
          <div className="pill">📋 {f.programName}{f.dayName ? ` · ${f.dayName}` : ''}</div>
        )}
        <label>
          Tarih
          <input type="date" value={f.date} max={todayStr()} onChange={(e) => set('date', e.target.value)} required />
        </label>
        <div className="field-label">Tür</div>
        <div className="type-grid">
          {SESSION_TYPES.map((t) => (
            <button type="button" key={t.id} className={`type-btn ${f.type === t.id ? 'active' : ''}`} onClick={() => set('type', t.id)}>
              <span>{t.icon}</span>{t.label}
            </button>
          ))}
        </div>
        <div className="row gap">
          <label className="grow">
            Süre (dk)
            <input type="number" inputMode="numeric" min="1" max="600" value={f.minutes} onChange={(e) => set('minutes', e.target.value)} required />
          </label>
          <label className="grow">
            Raunt
            <input type="number" inputMode="numeric" min="0" max="200" value={f.rounds} onChange={(e) => set('rounds', e.target.value)} />
          </label>
        </div>
        <label>
          Zorluk: <strong style={{ color: rpeColor(f.rpe) }}>{f.rpe}/10 — {RPE_TEXT[f.rpe]}</strong>
          <input type="range" min="1" max="10" value={f.rpe} onChange={(e) => set('rpe', parseInt(e.target.value, 10))} />
        </label>
        <label>
          Notlar
          <textarea rows="3" placeholder="Ne iyi gitti, neye çalışmalısın? (ör. sol kroşede gard düşüyor)" value={f.notes} onChange={(e) => set('notes', e.target.value)} />
        </label>
        <div className="row gap">
          {onDelete && <button type="button" className="btn danger" onClick={onDelete}>Sil</button>}
          <button type="submit" className="btn primary grow">Kaydet</button>
        </div>
      </form>
    </Modal>
  )
}
