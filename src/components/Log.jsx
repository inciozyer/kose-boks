import { useMemo, useState } from 'react'
import { SESSION_TYPES, typeOf } from '../store.js'
import { fmtDate, rpeColor } from '../utils.js'

export default function Log({ sessions, onAdd, onEdit }) {
  const [filter, setFilter] = useState('hepsi')

  const groups = useMemo(() => {
    const list = sessions
      .filter((s) => filter === 'hepsi' || s.type === filter)
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt))
    const g = []
    list.forEach((s) => {
      const month = s.date.slice(0, 7)
      let grp = g[g.length - 1]
      if (!grp || grp.month !== month) { grp = { month, items: [] }; g.push(grp) }
      grp.items.push(s)
    })
    return g
  }, [sessions, filter])

  const usedTypes = SESSION_TYPES.filter((t) => sessions.some((s) => s.type === t.id))
  const monthName = (m) => {
    const [y, mo] = m.split('-').map(Number)
    return new Date(y, mo - 1, 1).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })
  }

  return (
    <div className="screen">
      <div className="screen-head">
        <h1>Antrenman Günlüğü</h1>
        <button className="btn primary sm" onClick={onAdd}>+ Ekle</button>
      </div>

      {usedTypes.length > 1 && (
        <div className="chips scroll">
          <button className={`chip ${filter === 'hepsi' ? 'active' : ''}`} onClick={() => setFilter('hepsi')}>Hepsi</button>
          {usedTypes.map((t) => (
            <button key={t.id} className={`chip ${filter === t.id ? 'active' : ''}`} onClick={() => setFilter(t.id)}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      )}

      {sessions.length === 0 && (
        <div className="empty">
          <div className="empty-icon">📓</div>
          <p>Henüz kayıt yok.</p>
          <p className="muted small">Zamanlayıcıyla bir antrenman bitirdiğinde ya da “+ Ekle” ile elle girdiğinde burada görünür.</p>
        </div>
      )}

      {groups.map((g) => (
        <section key={g.month}>
          <h3 className="month-title">{monthName(g.month)}</h3>
          {g.items.map((s) => {
            const t = typeOf(s.type)
            return (
              <button className="log-item" key={s.id} onClick={() => onEdit(s)}>
                <div className="log-icon">{t.icon}</div>
                <div className="grow left">
                  <div className="row between">
                    <strong>{t.label}</strong>
                    <span className="muted small">{fmtDate(s.date)}</span>
                  </div>
                  <div className="muted small">
                    {s.minutes} dk{s.rounds ? ` · ${s.rounds} raunt` : ''}
                    {s.programName ? ` · ${s.dayName || s.programName}` : ''}
                  </div>
                  {s.notes && <div className="log-note">{s.notes}</div>}
                </div>
                {s.rpe ? <div className="rpe-badge" style={{ borderColor: rpeColor(s.rpe), color: rpeColor(s.rpe) }}>{s.rpe}</div> : null}
              </button>
            )
          })}
        </section>
      ))}
    </div>
  )
}
