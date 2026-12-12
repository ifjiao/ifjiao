// 把奇蹟／願望做成一張 1080×1350 的分享圖（IG 直式貼文尺寸），再交給手機的分享選單
import { SITE } from './supabase'

export type ShareInfo = {
  kicker: string // 上方小標，例如「願望實現了」
  body: string // 主要內容
  stat?: string // 例如「12 位奕教徒集氣・6 小時內實現」
  author?: string // 「晴天的小星星」
  cardImg?: string // 有的話，畫上神諭卡圖（守護原型小卡用）
}

const W = 1080, H = 1350

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const ch of para) {
      if (ctx.measureText(line + ch).width > max && line) {
        // 標點不放行首：把前一個字一起帶到下一行
        if ('」』，。！？、；：）'.includes(ch) && line.length > 1) { lines.push(line.slice(0, -1)); line = line.slice(-1) + ch }
        else { lines.push(line); line = ch }
      } else line += ch
    }
    lines.push(line)
  }
  return lines
}

async function loadFonts() {
  try {
    await Promise.all([
      document.fonts.load('700 60px "ZevHeiTC-N Web"', '奕教'),
      document.fonts.load('400 120px "Great Vibes"', 'if'),
      document.fonts.load('600 30px Cinzel', 'IF'),
    ])
  } catch { /* 字型沒載到就用預設字型 */ }
}

function loadImg(src: string) {
  return new Promise<HTMLImageElement | null>((res) => {
    const i = new Image(); i.crossOrigin = 'anonymous'
    i.onload = () => res(i); i.onerror = () => res(null); i.src = src
  })
}

export async function makeShareImage(info: ShareInfo): Promise<Blob> {
  await loadFonts()
  const art = info.cardImg ? await loadImg(info.cardImg) : null
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')!
  const zh = '"ZevHeiTC-N Web", "PingFang TC", "Noto Sans TC", sans-serif'

  // 夜空背景
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#2A1F45'); bg.addColorStop(1, '#14101F')
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(W / 2, 430, 40, W / 2, 430, 620)
  glow.addColorStop(0, 'rgba(227,201,142,.22)'); glow.addColorStop(1, 'rgba(227,201,142,0)')
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H)
  // 星星（固定位置，每張圖一樣）
  ctx.fillStyle = 'rgba(246,236,214,.7)'
  for (const [x, y, r] of [[120, 160, 3], [930, 220, 2.5], [200, 980, 2], [880, 1060, 3], [960, 420, 2], [990, 640, 2], [80, 560, 2.5]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill()
  }
  // 金色雙框
  ctx.strokeStyle = '#C9A35C'; ctx.lineWidth = 3
  ctx.strokeRect(48, 48, W - 96, H - 96)
  ctx.lineWidth = 1; ctx.strokeRect(64, 64, W - 128, H - 128)

  ctx.textAlign = 'center'
  if (art) return drawArchetype(c, ctx, info, art, zh)
  ctx.fillStyle = '#E3C98E'
  ctx.font = '400 150px "Great Vibes", cursive'
  ctx.fillText('if', W / 2 - 20, 260)
  ctx.font = `800 64px ${zh}`
  ctx.fillText('教', W / 2 + 70, 248)
  ctx.font = '600 24px Cinzel, serif'
  ctx.fillStyle = '#C9A35C'
  ctx.fillText('T H E   C H U R C H   O F   I F', W / 2, 310)

  ctx.font = `700 46px ${zh}`
  ctx.fillStyle = '#E3C98E'
  ctx.fillText(`✦ ${info.kicker} ✦`, W / 2, 420)

  // 主文：字多就縮小
  let size = 58
  let lines: string[] = []
  for (; size >= 34; size -= 4) {
    ctx.font = `700 ${size}px ${zh}`
    lines = wrap(ctx, info.body, W - 240)
    if (lines.length * size * 1.5 <= 520) break
  }
  if (lines.length * size * 1.5 > 520) lines = lines.slice(0, Math.floor(520 / (size * 1.5)) - 1).concat('…')
  ctx.fillStyle = '#F6ECD6'
  const lh = size * 1.5
  let y = 720 - (lines.length * lh) / 2 + size
  for (const l of lines) { ctx.fillText(l, W / 2, y); y += lh }

  if (info.stat) {
    ctx.font = `700 38px ${zh}`
    const tw = ctx.measureText(info.stat).width + 80
    ctx.fillStyle = 'rgba(201,163,92,.18)'
    ctx.strokeStyle = '#C9A35C'; ctx.lineWidth = 2
    const bx = (W - tw) / 2, by = 1030
    ctx.beginPath(); ctx.roundRect(bx, by, tw, 76, 38); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#E3C98E'
    ctx.fillText(info.stat, W / 2, by + 51)
  }
  ctx.font = `500 30px ${zh}`
  ctx.fillStyle = '#B8A98C'
  if (info.author) ctx.fillText(`— ${info.author}`, W / 2, 1170)
  ctx.font = '600 28px Cinzel, serif'
  ctx.fillStyle = '#C9A35C'
  ctx.fillText(SITE.replace(/^https?:\/\//, '').replace(/\/$/, ''), W / 2, 1245)

  return new Promise((res) => c.toBlob((b) => res(b!), 'image/png'))
}

// 守護原型小卡：上面神諭卡，下面原型名稱、核心價值、一句話
function drawArchetype(c: HTMLCanvasElement, ctx: CanvasRenderingContext2D, info: ShareInfo, art: HTMLImageElement, zh: string): Promise<Blob> {
  ctx.fillStyle = '#C9A35C'
  ctx.font = '600 24px Cinzel, serif'
  ctx.fillText('I F   ·   M Y   G U A R D I A N', W / 2, 128)
  ctx.font = `700 40px ${zh}`
  ctx.fillStyle = '#E3C98E'
  ctx.fillText(`✦ ${info.kicker} ✦`, W / 2, 190)
  const cw = 360, ch = 540, cx = (W - cw) / 2, cy = 225
  ctx.save(); ctx.shadowColor = 'rgba(227,201,142,.45)'; ctx.shadowBlur = 40
  ctx.drawImage(art, cx, cy, cw, ch); ctx.restore()
  ctx.strokeStyle = '#C9A35C'; ctx.lineWidth = 3; ctx.strokeRect(cx, cy, cw, ch)
  const lines = info.body.split('\n')
  let y = 850
  lines.forEach((l, i) => {
    ctx.font = i === 0 ? `800 60px ${zh}` : i === 1 ? `700 36px ${zh}` : `500 32px ${zh}`
    ctx.fillStyle = i === 0 ? '#F6ECD6' : i === 1 ? '#E3C98E' : '#D9CBB0'
    for (const w of wrap(ctx, l, W - 220)) { ctx.fillText(w, W / 2, y); y += i === 0 ? 76 : 52 }
    y += 8
  })
  if (info.stat) { ctx.font = `600 28px ${zh}`; ctx.fillStyle = '#B8A98C'; ctx.fillText(info.stat, W / 2, 1190) }
  ctx.font = '600 28px Cinzel, serif'
  ctx.fillStyle = '#C9A35C'
  ctx.fillText(SITE.replace(/^https?:\/\//, '').replace(/\/$/, ''), W / 2, 1250)
  return new Promise((res) => c.toBlob((b) => res(b!), 'image/png'))
}

/** 產生分享圖，手機上直接開分享選單（IG、LINE、Threads…）；不支援的話下載圖片並複製文字 */
export async function shareCard(info: ShareInfo, text: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const blob = await makeShareImage(info)
  const file = new File([blob], 'if教.png', { type: 'image/png' })
  const full = `${text}\n${SITE}`
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text: full })
      return 'shared'
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'cancelled'
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = 'if教分享圖.png'
  document.body.appendChild(a); a.click(); a.remove()
  try { await navigator.clipboard.writeText(full) } catch { /* 忽略 */ }
  return 'downloaded'
}
