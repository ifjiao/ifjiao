// 九張神諭卡。圖檔是原始 PNG 的 WebP 副本（只縮小，不裁切，維持 2:3）。
// 原始 PNG 保留在 Google 雲端硬碟「06 專案交接」。

const B = import.meta.env.BASE_URL

export type OracleCard = {
  id: number
  roman: string
  name: string
  img: string
  oracle: string
  good: string
  unlock: string
  /** 抽卡權重：數字越大越容易抽到 */
  weight: number
}

export const CARDS: OracleCard[] = [
  { id: 1, roman: 'I', name: '晴空', img: B + 'cards/card01.webp',
    oracle: '今天出門，雨會等你進門才下。', good: '赴約、洗車、曬棉被',
    unlock: '入教即獲得', weight: 3 },
  { id: 2, roman: 'II', name: '命帶車位', img: B + 'cards/card02.webp',
    oracle: '繞一圈就好，有個位置正在等你。', good: '逛百貨、看醫生、接送家人',
    unlock: '分享 5 則奇蹟', weight: 3 },
  { id: 3, roman: 'III', name: '發票之神', img: B + 'cards/card03.webp',
    oracle: '小小的好運正在排隊找你，記得收好每一張發票。', good: '對獎、整理錢包',
    unlock: '分享第一則中獎奇蹟', weight: 3 },
  { id: 4, roman: 'IV', name: '巧遇貴人', img: B + 'cards/card04.webp',
    oracle: '今天遇見的人，可能就是你在等的那個答案。', good: '赴邀約、主動打招呼',
    unlock: '幫人集氣 10 次', weight: 3 },
  { id: 5, roman: 'V', name: '還願之月', img: B + 'cards/card05.webp',
    oracle: '先前許下的願望有了回音，記得回來說聲謝謝。', good: '還願、寫感謝的話',
    unlock: '還願 3 次', weight: 3 },
  { id: 6, roman: 'VI', name: '燭光', img: B + 'cards/card06.webp',
    oracle: '你點亮的那份心意，正在照亮另一個人。', good: '點燈、陪伴、說好話',
    unlock: '在燭光殿點一盞燈', weight: 3 },
  { id: 7, roman: 'VII', name: '天氣之子', img: B + 'cards/card07.webp',
    oracle: '你走到哪，天就晴到哪。今天整座城市都站在你這邊。', good: '出遊、拍照、做重要決定',
    unlock: '升到第 VII 位階', weight: 1 },
  { id: 8, roman: 'VIII', name: '善的循環', img: B + 'cards/card08.webp',
    oracle: '給出去的善意會繞一圈回來，而且會變大。', good: '捐血、幫忙、分享',
    unlock: '完成 5 件善行', weight: 3 },
  { id: 9, roman: 'IX', name: '羈絆', img: B + 'cards/card09.webp',
    oracle: '有人正在想你。傳個訊息給很久沒聯絡的那個人吧。', good: '聯絡老朋友、約吃飯',
    unlock: '傳教成功 3 人', weight: 3 },
]

export const cardById = (id: number) => CARDS.find((c) => c.id === id)!

/** 真正的隨機數（用瀏覽器的加密亂數，比 Math.random 更均勻） */
export function rand() {
  const a = new Uint32Array(1)
  crypto.getRandomValues(a)
  return a[0] / 2 ** 32
}

export function drawCard(): OracleCard {
  const total = CARDS.reduce((s, c) => s + c.weight, 0)
  let r = rand() * total
  for (const c of CARDS) {
    r -= c.weight
    if (r < 0) return c
  }
  return CARDS[0]
}

export const TITLES = [
  { lv: 1, roman: 'I', name: '初心信徒', need: 0 },
  { lv: 2, roman: 'II', name: '晴天使者', need: 50 },
  { lv: 3, roman: 'III', name: '小確幸收集者', need: 150 },
  { lv: 4, roman: 'IV', name: '車位守護者', need: 300 },
  { lv: 5, roman: 'V', name: '中獎先知', need: 600 },
  { lv: 6, roman: 'VI', name: '善的循環者', need: 1000 },
  { lv: 7, roman: 'VII', name: '天氣之子', need: 1600 },
]

export function levelFor(points: number) {
  let cur = TITLES[0]
  for (const t of TITLES) if (points >= t.need) cur = t
  const next = TITLES.find((t) => t.need > points)
  return { cur, next }
}
