// Tüm veriler cihazda (localStorage) tutulur. Aşama 2'de bulut senkronu eklenecek.
const KEY = 'kose_v1'

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4)

export const SESSION_TYPES = [
  { id: 'torba', label: 'Torba', icon: '🥊' },
  { id: 'mitts', label: 'Mitts / Pad', icon: '🧤' },
  { id: 'sparring', label: 'Sparring', icon: '🤼' },
  { id: 'golge', label: 'Gölge boksu', icon: '👤' },
  { id: 'ip', label: 'İp', icon: '🪢' },
  { id: 'kondisyon', label: 'Kondisyon', icon: '💪' },
  { id: 'kosu', label: 'Koşu', icon: '🏃' },
  { id: 'teknik', label: 'Teknik', icon: '🎯' },
]
export const typeOf = (id) => SESSION_TYPES.find((t) => t.id === id) || SESSION_TYPES[0]

export const TIMER_PRESETS = [
  { id: 'amator', name: 'Amatör maç', rounds: 3, roundSec: 180, restSec: 60 },
  { id: 'pro', name: 'Profesyonel', rounds: 12, roundSec: 180, restSec: 60 },
  { id: 'torba', name: 'Torba', rounds: 6, roundSec: 180, restSec: 30 },
  { id: 'kondisyon', name: 'Kondisyon', rounds: 10, roundSec: 60, restSec: 30 },
  { id: 'ip', name: 'İp', rounds: 3, roundSec: 180, restSec: 30 },
]

const block = (title, rounds, roundSec, restSec, note = '', type = 'torba') => ({
  id: uid(), title, rounds, roundSec, restSec, note, type,
})

const SAMPLE_PROGRAMS = [
  {
    id: 'ornek-temel',
    name: 'Temel Boks — 4 Hafta',
    coach: 'Köşe (örnek)',
    level: 'Başlangıç',
    description: 'Haftada 3 gün. Duruş, jab-düz, savunma ve temel kondisyon. Her hafta raunt sayısını 1 artırabilirsin.',
    days: [
      {
        id: 'ornek-temel-a', name: 'Gün A — Teknik & Torba',
        blocks: [
          block('Isınma: İp', 3, 180, 30, 'Hafif tempo, ayak bileklerinden zıpla.', 'ip'),
          block('Gölge boksu', 3, 180, 60, 'Duruş ve gard. Jab, jab-düz, geri çekil.', 'golge'),
          block('Torba: Düz kombinasyonlar', 4, 180, 60, '1-2, 1-1-2, 1-2-3. Her vuruştan sonra gard yerine.', 'torba'),
          block('Bitiriş: Hızlı yumruk', 3, 30, 30, '30 sn durmadan düz yumruk.', 'kondisyon'),
        ],
      },
      {
        id: 'ornek-temel-b', name: 'Gün B — Savunma & Ayak Oyunu',
        blocks: [
          block('Isınma: İp', 3, 180, 30, '', 'ip'),
          block('Ayak oyunu', 3, 120, 45, 'İleri-geri, yanlara pivot. Ayaklar çapraz olmasın.', 'teknik'),
          block('Gölge: Kayma ve eğilme', 4, 180, 60, 'Slip-sol, slip-sağ, eğil-çık, karşı yumruk.', 'golge'),
          block('Torba: Savunma + karşılık', 4, 180, 60, 'Kay, sonra 2-3. Hareket halinde kal.', 'torba'),
        ],
      },
      {
        id: 'ornek-temel-c', name: 'Gün C — Kondisyon',
        blocks: [
          block('Isınma: İp', 2, 180, 30, '', 'ip'),
          block('Torba: Tempo raundu', 6, 120, 30, 'Son 20 saniyede patlama.', 'torba'),
          block('Burpee + şınav', 5, 45, 15, '', 'kondisyon'),
          block('Core: Plank', 3, 60, 20, '', 'kondisyon'),
        ],
      },
    ],
  },
  {
    id: 'ornek-kondisyon',
    name: 'Sabah Kondisyonu — 45 dk',
    coach: 'Köşe (örnek)',
    level: 'Orta',
    description: 'Hafta içi her sabah yapılabilecek tek günlük blok.',
    days: [
      {
        id: 'ornek-kondisyon-a', name: 'Sabah seansı',
        blocks: [
          block('İp', 3, 180, 30, '', 'ip'),
          block('Gölge boksu', 3, 180, 30, 'Her raunt bir kombinasyona odaklan.', 'golge'),
          block('Torba', 5, 180, 60, 'Raunt 1-2 teknik, 3-4 güç, 5 hız.', 'torba'),
          block('Kondisyon', 6, 40, 20, 'Squat-jump, mekik, şınav dönüşümlü.', 'kondisyon'),
        ],
      },
    ],
  },
]

const DEFAULTS = {
  sessions: [],
  programs: SAMPLE_PROGRAMS,
  weights: [],
  timer: { rounds: 3, roundSec: 180, restSec: 60, prepSec: 10, warnSec: 10 },
  settings: { name: '', coachMode: false, weeklyGoal: 5, sound: true, vibrate: true },
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw)
      return {
        ...DEFAULTS, ...s,
        timer: { ...DEFAULTS.timer, ...(s.timer || {}) },
        settings: { ...DEFAULTS.settings, ...(s.settings || {}) },
      }
    }
  } catch { /* depolama kapalı olabilir */ }
  return JSON.parse(JSON.stringify(DEFAULTS))
}

export function saveState(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* yoksay */ }
}

export function resetState() {
  try { localStorage.removeItem(KEY) } catch { /* yoksay */ }
  return JSON.parse(JSON.stringify(DEFAULTS))
}

// --- Program paylaşımı (antrenör -> sporcu) ---
// Program JSON'u UTF-8 güvenli base64url koda çevrilir; link veya kod olarak gönderilir.
export function encodeProgram(p) {
  const clean = { v: 1, ...p }
  const bytes = new TextEncoder().encode(JSON.stringify(clean))
  let bin = ''
  bytes.forEach((b) => { bin += String.fromCharCode(b) })
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeProgram(code) {
  const trimmed = code.trim().replace(/^.*[#&]p=/, '')
  const b64 = trimmed.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64 + '==='.slice((b64.length + 3) % 4))
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  const p = JSON.parse(new TextDecoder().decode(bytes))
  if (!p || !p.name || !Array.isArray(p.days)) throw new Error('Geçersiz program kodu')
  // Yeni kimlikler ver ki aynı program iki kez eklenince çakışmasın
  return {
    id: uid(),
    name: String(p.name),
    coach: String(p.coach || ''),
    level: String(p.level || ''),
    description: String(p.description || ''),
    days: p.days.map((d) => ({
      id: uid(),
      name: String(d.name || 'Gün'),
      blocks: (d.blocks || []).map((b) => ({
        id: uid(),
        title: String(b.title || 'Blok'),
        rounds: clampInt(b.rounds, 1, 30, 3),
        roundSec: clampInt(b.roundSec, 5, 1800, 180),
        restSec: clampInt(b.restSec, 0, 600, 60),
        note: String(b.note || ''),
        type: String(b.type || 'torba'),
      })),
    })),
  }
}

export function clampInt(v, min, max, fallback) {
  const n = parseInt(v, 10)
  if (Number.isNaN(n)) return fallback
  return Math.min(max, Math.max(min, n))
}
