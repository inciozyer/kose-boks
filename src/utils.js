import { typeOf } from './store.js'

export const pad = (n) => String(n).padStart(2, '0')

export function fmtClock(totalSec) {
  const s = Math.max(0, Math.ceil(totalSec))
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`
}

export function fmtDur(sec) {
  if (sec < 60) return `${sec} sn`
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return s ? `${m}:${pad(s)} dk` : `${m} dk`
}

export function todayStr(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const GUNLER = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt']
const AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']

export function fmtDate(str, withDay = true) {
  const d = parseDate(str)
  const base = `${d.getDate()} ${AYLAR[d.getMonth()]}`
  return withDay ? `${base} ${GUNLER[d.getDay()]}` : base
}

export const dayName = (str) => GUNLER[parseDate(str).getDay()]

// Hafta pazartesi başlar
export function weekStart(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const diff = (x.getDay() + 6) % 7
  x.setDate(x.getDate() - diff)
  return x
}

export function addDays(d, n) {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export function sessionsInWeek(sessions, start) {
  const a = todayStr(start)
  const b = todayStr(addDays(start, 6))
  return sessions.filter((s) => s.date >= a && s.date <= b)
}

export function planTotalSec(blocks, prepSec = 0) {
  let t = prepSec
  blocks.forEach((b, i) => {
    t += b.rounds * b.roundSec + (b.rounds - 1) * b.restSec
    if (i < blocks.length - 1) t += b.restSec
  })
  return t
}

export function rpeColor(r) {
  if (r >= 9) return 'var(--red)'
  if (r >= 7) return 'var(--orange)'
  if (r >= 5) return 'var(--gold)'
  return 'var(--green)'
}

export function computeStats(sessions, weeklyGoal) {
  const now = new Date()
  const thisWeek = weekStart(now)
  const weekSessions = sessionsInWeek(sessions, thisWeek)
  const distinctDays = (list) => new Set(list.map((s) => s.date)).size

  // Son 8 hafta (dakika ve raunt)
  const weeks = []
  for (let i = 7; i >= 0; i--) {
    const ws = addDays(thisWeek, -7 * i)
    const list = sessionsInWeek(sessions, ws)
    weeks.push({
      label: `${ws.getDate()} ${AYLAR[ws.getMonth()]}`,
      minutes: list.reduce((a, s) => a + (s.minutes || 0), 0),
      rounds: list.reduce((a, s) => a + (s.rounds || 0), 0),
      days: distinctDays(list),
    })
  }

  // Hedef serisi: haftalık hedefi tutturan ardışık haftalar (bu hafta hâlâ sürüyorsa sayılmaz ama bozmaz)
  let streak = 0
  const thisWeekDone = distinctDays(weekSessions) >= weeklyGoal
  for (let i = thisWeekDone ? 0 : 1; i < 520; i++) {
    const list = sessionsInWeek(sessions, addDays(thisWeek, -7 * i))
    if (distinctDays(list) >= weeklyGoal) streak++
    else break
  }

  const sorted = [...sessions].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt - b.createdAt))
  const rpeSeries = sorted.filter((s) => s.rpe).slice(-15).map((s) => ({ label: fmtDate(s.date, false), value: s.rpe }))

  const byType = {}
  sessions.forEach((s) => { byType[s.type] = (byType[s.type] || 0) + (s.minutes || 0) })

  const last30 = todayStr(addDays(now, -29))
  const recent = sessions.filter((s) => s.date >= last30)
  const avgRpe = recent.length ? recent.reduce((a, s) => a + (s.rpe || 0), 0) / recent.filter((s) => s.rpe).length || 0 : 0

  return {
    weekDays: distinctDays(weekSessions),
    weekMinutes: weekSessions.reduce((a, s) => a + (s.minutes || 0), 0),
    weekRounds: weekSessions.reduce((a, s) => a + (s.rounds || 0), 0),
    totalSessions: sessions.length,
    totalRounds: sessions.reduce((a, s) => a + (s.rounds || 0), 0),
    totalMinutes: sessions.reduce((a, s) => a + (s.minutes || 0), 0),
    avgRpe,
    streak,
    weeks,
    rpeSeries,
    byType,
  }
}

export function weeklyReport(sessions, weeklyGoal, name, weekOffset = 0) {
  const ws = addDays(weekStart(new Date()), -7 * weekOffset)
  const we = addDays(ws, 6)
  const list = sessionsInWeek(sessions, ws).sort((a, b) => (a.date < b.date ? -1 : 1))
  const days = new Set(list.map((s) => s.date)).size
  const mins = list.reduce((a, s) => a + (s.minutes || 0), 0)
  const rounds = list.reduce((a, s) => a + (s.rounds || 0), 0)
  const rated = list.filter((s) => s.rpe)
  const avg = rated.length ? (rated.reduce((a, s) => a + s.rpe, 0) / rated.length).toFixed(1) : '-'
  const lines = [
    `🥊 Köşe — Haftalık Antrenman Raporu${name ? ` (${name})` : ''}`,
    `${fmtDate(todayStr(ws), false)} – ${fmtDate(todayStr(we), false)}`,
    '',
    `Antrenman günü: ${days}/${weeklyGoal}`,
    `Toplam süre: ${mins} dk`,
    `Toplam raunt: ${rounds}`,
    `Ortalama zorluk: ${avg}/10`,
  ]
  if (list.length) {
    lines.push('', 'Seanslar:')
    list.forEach((s) => {
      const t = typeOf(s.type)
      let l = `• ${dayName(s.date)} ${t.label} — ${s.minutes} dk`
      if (s.rounds) l += `, ${s.rounds} raunt`
      if (s.rpe) l += `, zorluk ${s.rpe}/10`
      if (s.programName) l += ` [${s.programName}${s.dayName ? ' / ' + s.dayName : ''}]`
      lines.push(l)
      if (s.notes) lines.push(`   “${s.notes}”`)
    })
  }
  return lines.join('\n')
}

export async function shareOrCopy(text, title = 'Köşe') {
  try {
    if (navigator.share) {
      await navigator.share({ title, text })
      return 'paylaşıldı'
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return null
  }
  return copyText(text)
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return 'kopyalandı'
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    let ok = false
    try { ok = document.execCommand('copy') } catch { ok = false }
    ta.remove()
    return ok ? 'kopyalandı' : null
  }
}
