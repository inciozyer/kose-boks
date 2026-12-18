// Web Audio ile gong, uyarı ve geri sayım sesleri (dosya gerektirmez, çevrimdışı çalışır)
let ctx = null

export function initAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext
      if (AC) ctx = new AC()
    }
    if (ctx && ctx.state === 'suspended') ctx.resume()
  } catch { ctx = null }
}

function tone(freq, start, dur, type = 'sine', gain = 0.3) {
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.value = freq
  g.gain.setValueAtTime(0.0001, start)
  g.gain.exponentialRampToValueAtTime(gain, start + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  o.connect(g).connect(ctx.destination)
  o.start(start)
  o.stop(start + dur + 0.05)
}

// Boks gongu: metalik, birkaç harmonik
export function bell(times = 1) {
  if (!ctx) return
  const t0 = ctx.currentTime + 0.02
  for (let i = 0; i < times; i++) {
    const s = t0 + i * 0.32
    tone(830, s, 1.4, 'sine', 0.32)
    tone(1660 * 1.007, s, 0.9, 'sine', 0.12)
    tone(2490 * 1.013, s, 0.5, 'triangle', 0.05)
  }
}

export function beep(freq = 1000, dur = 0.12, gain = 0.18) {
  if (!ctx) return
  tone(freq, ctx.currentTime + 0.01, dur, 'square', gain)
}

// Raunt bitimine 10 sn kala: tahta takırtısı benzeri çift tık
export function clack() {
  if (!ctx) return
  const t = ctx.currentTime + 0.01
  tone(1900, t, 0.06, 'square', 0.2)
  tone(1900, t + 0.14, 0.06, 'square', 0.2)
}

export function vibrate(pattern) {
  try { if (navigator.vibrate) navigator.vibrate(pattern) } catch { /* yoksay */ }
}
