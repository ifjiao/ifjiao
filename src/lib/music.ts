// if 教原創配樂：用瀏覽器即時合成，不需要音樂檔、沒有版權問題。
// 空靈長音（慢慢換和弦）＋偶爾響起的小鈴聲＋殘響。
// 瀏覽器規定一定要使用者點一下才能出聲，所以由按鈕呼叫 start()。

type Listener = (on: boolean) => void

let ctx: AudioContext | null = null
let master: GainNode | null = null
let timers: number[] = []
let on = false
const listeners = new Set<Listener>()

const PREF = 'if_music'
export const musicWanted = () => { try { return localStorage.getItem(PREF) !== 'off' } catch { return true } }
const savePref = (v: boolean) => { try { localStorage.setItem(PREF, v ? 'on' : 'off') } catch { /* 無痕模式 */ } }

export const isMusicOn = () => on
export function onMusic(fn: Listener) { listeners.add(fn); return () => { listeners.delete(fn) } }
const emit = () => listeners.forEach((f) => f(on))

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

// D 小調的神秘和弦進行：Dm9 → B♭maj7 → Gm9 → A7sus4
const CHORDS = [
  [38, 50, 57, 60, 64, 65],
  [34, 46, 53, 57, 62, 65],
  [31, 43, 53, 58, 62, 65],
  [33, 45, 52, 57, 62, 64],
]
// 鈴聲用 D 小調五聲音階（高音區）
const BELLS = [74, 77, 79, 81, 84, 86, 89]

function makeReverb(c: AudioContext) {
  const len = c.sampleRate * 4.5
  const buf = c.createBuffer(2, len, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6
  }
  const conv = c.createConvolver()
  conv.buffer = buf
  return conv
}

function setup() {
  const c = new AudioContext()
  const out = c.createGain()
  out.gain.value = 0
  out.connect(c.destination)

  const reverb = makeReverb(c)
  const wet = c.createGain(); wet.gain.value = 0.55
  const dry = c.createGain(); dry.gain.value = 0.45
  reverb.connect(wet).connect(out)

  const bus = c.createGain()
  bus.connect(dry).connect(out)
  bus.connect(reverb)

  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = 0.4
  lp.connect(bus)
  // 濾波器慢慢呼吸
  const lfo = c.createOscillator(); lfo.frequency.value = 0.05
  const lfoAmt = c.createGain(); lfoAmt.gain.value = 450
  lfo.connect(lfoAmt).connect(lp.frequency); lfo.start()

  ctx = c; master = out
  return { c, lp, bus }
}

function padChord(c: AudioContext, dest: AudioNode, notes: number[], start: number, dur: number) {
  for (const n of notes) {
    for (const det of [-7, 7]) {
      const o = c.createOscillator()
      o.type = n < 48 ? 'sine' : 'triangle'
      o.frequency.value = hz(n)
      o.detune.value = det
      const g = c.createGain()
      const peak = n < 48 ? 0.09 : 0.032
      g.gain.setValueAtTime(0, start)
      g.gain.linearRampToValueAtTime(peak, start + 3.5)
      g.gain.setValueAtTime(peak, start + dur - 1)
      g.gain.linearRampToValueAtTime(0, start + dur + 3)
      o.connect(g).connect(dest)
      o.start(start); o.stop(start + dur + 3.2)
    }
  }
}

function bell(c: AudioContext, dest: AudioNode, t: number) {
  const n = BELLS[Math.floor(Math.random() * BELLS.length)]
  const vol = 0.035 + Math.random() * 0.03
  for (const [ratio, amt] of [[1, 1], [2.76, 0.35], [5.4, 0.12]] as const) {
    const o = c.createOscillator()
    o.type = 'sine'
    o.frequency.value = hz(n) * ratio
    const g = c.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol * amt, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 4 / ratio + 0.5)
    o.connect(g).connect(dest)
    o.start(t); o.stop(t + 5)
  }
}

function run(c: AudioContext, lp: AudioNode, bus: AudioNode) {
  const DUR = 9
  let i = 0
  let next = c.currentTime + 0.1
  const schedule = () => {
    // 提前排好下一個和弦
    while (next < c.currentTime + DUR) {
      padChord(c, lp, CHORDS[i % CHORDS.length], next, DUR)
      i++; next += DUR
    }
  }
  schedule()
  timers.push(window.setInterval(schedule, 2000))
  const ring = () => {
    if (!on) return
    const t = c.currentTime + 0.05
    bell(c, bus, t)
    if (Math.random() < 0.4) bell(c, bus, t + 0.35 + Math.random() * 0.4)
    timers.push(window.setTimeout(ring, 2500 + Math.random() * 4500))
  }
  timers.push(window.setTimeout(ring, 2500))
}

export async function startMusic() {
  if (on) return
  on = true; savePref(true); emit()
  try {
    if (!ctx) { const { c, lp, bus } = setup(); run(c, lp, bus) }
    await ctx!.resume()
    const t = ctx!.currentTime
    master!.gain.cancelScheduledValues(t)
    master!.gain.setValueAtTime(master!.gain.value, t)
    master!.gain.linearRampToValueAtTime(0.8, t + 3)
  } catch { on = false; emit() }
}

export function stopMusic() {
  if (!on) return
  on = false; savePref(false); emit()
  if (!ctx || !master) return
  const c = ctx, t = c.currentTime
  master.gain.cancelScheduledValues(t)
  master.gain.setValueAtTime(master.gain.value, t)
  master.gain.linearRampToValueAtTime(0, t + 1.2)
  timers.forEach((id) => { clearTimeout(id); clearInterval(id) })
  timers = []
  ctx = null; master = null
  window.setTimeout(() => c.close(), 1500)
}

// 切到背景（鎖螢幕、換 App）就先暫停，回來再繼續
document.addEventListener('visibilitychange', () => {
  if (!ctx) return
  if (document.hidden) ctx.suspend()
  else if (on) ctx.resume()
})
