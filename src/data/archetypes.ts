// 好運守護原型：小測驗＋在 if 教的行為，對應到九張神諭卡之一
// 這是好玩的原型描述，不是心理測驗。

export type Archetype = { id: number; values: [string, string, string]; line: string; desc: string }

export const ARCHETYPES: Record<number, Archetype> = {
  1: { id: 1, values: ['樂觀', '看見美好', '感染力'], line: '把陰天過成晴天的人',
    desc: '你總能在平凡日子裡找到放晴的那一刻。跟你在一起，身邊的人心情也會跟著亮起來。' },
  2: { id: 2, values: ['從容', '直覺', '剛剛好'], line: '相信一切會剛好的人',
    desc: '你不急不躁，相信事情會被好好安排。也因為這份從容，好運常常剛好留了一個位子給你。' },
  3: { id: 3, values: ['相信機會', '行動力', '好奇'], line: '願意伸手接住機會的人',
    desc: '你願意試試看，也敢期待。機會出現的時候，你通常已經準備好伸出手。' },
  4: { id: 4, values: ['互惠', '信用', '真誠'], line: '走到哪都遇到貴人的人',
    desc: '你重視一來一往的真心。因為你先對人好，所以別人也很願意在你需要時拉你一把。' },
  5: { id: 5, values: ['感恩', '回饋', '守信'], line: '記得說謝謝的人',
    desc: '你記得每一份好運從哪裡來，也總會回頭道謝、把恩情還回去。好運最喜歡這樣的人。' },
  6: { id: 6, values: ['堅持', '守候', '溫柔'], line: '為願望守著一盞燈的人',
    desc: '你是安靜的力量，願意為一個願望慢慢等、慢慢努力，不輕易讓那盞燈熄滅。' },
  7: { id: 7, values: ['平衡', '全方位', '好運體質'], line: '好運像天氣一樣自然的人',
    desc: '你什麼都願意嘗試，分享、祝福、行善樣樣來。好運在你身上，就像天氣一樣自然。' },
  8: { id: 8, values: ['利他', '溫暖', '行動'], line: '先把手伸出去的人',
    desc: '你相信善意會繞一圈再回來，所以總是先付出。世界因為你，多了一點點好。' },
  9: { id: 9, values: ['連結', '陪伴', '傳遞'], line: '把好運一個傳一個的人',
    desc: '你是把人串在一起的人。有你在，大家不只各自好運，還會互相接住。' },
}

/** 每個選項給哪些原型加分：[主要, 次要] */
export const QUIZ: { q: string; options: { text: string; to: number[] }[] }[] = [
  { q: '下雨了，你沒帶傘，你會…', options: [
    { text: '等一下，雨通常很快就停', to: [1, 2] },
    { text: '衝去超商買傘，順便逛逛新東西', to: [3, 7] },
    { text: '問旁邊的人能不能一起撐', to: [4, 9] },
    { text: '把傘讓給更需要的人，淋一下沒關係', to: [8, 6] },
  ] },
  { q: '突然收到一筆意外之財，你會先…', options: [
    { text: '請朋友吃飯，一起開心', to: [9, 1] },
    { text: '捐一部分出去', to: [8, 5] },
    { text: '買張彩券，讓好運延續', to: [3, 2] },
    { text: '存起來，謝謝這份好運', to: [5, 6] },
  ] },
  { q: '朋友說最近很不順，你會…', options: [
    { text: '陪他聊到深夜', to: [6, 9] },
    { text: '幫他介紹可能幫得上忙的人', to: [4, 9] },
    { text: '傳一張好笑的圖，先讓他笑一下', to: [1, 7] },
    { text: '默默幫他點一盞燈', to: [6, 5] },
  ] },
  { q: '你心中最美好的一天是…', options: [
    { text: '一出門就是大晴天', to: [1, 7] },
    { text: '每件事都剛好順順的', to: [2, 7] },
    { text: '收到期待很久的好消息', to: [5, 3] },
    { text: '幫上了某個人的忙', to: [8, 4] },
  ] },
  { q: '如果只能許一個願望，你會許…', options: [
    { text: '身邊的人都平安健康', to: [9, 6] },
    { text: '世界多一點善意', to: [8, 4] },
    { text: '想做的事都能順利實現', to: [3, 2] },
    { text: '每天都有一點小確幸', to: [1, 5] },
  ] },
]

export type Stats = {
  miracles: Record<string, number>
  wishes_fulfilled: number; candles: number; deeds: number; deed_cheers: number
  blessing_cheers: number; miracle_cheers: number; invites: number
  trades_done: number; good_ratings: number; draw_days: number
}

const MIRACLE_TO: Record<string, number> = { 天氣之子: 1, 命帶停車格: 2, 發票中獎: 3, 巧遇貴人: 4, 心想事成: 5, 集氣成真: 9, 其他: 1 }

/** 算分：測驗每題主要 +3、次要 +2；行為依次數加分（上限避免灌水） */
export function scoreArchetype(answers: number[] | null, s: Stats | null, points = 0) {
  const sc: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 }
  answers?.forEach((a, i) => {
    const to = QUIZ[i]?.options[a]?.to ?? []
    if (to[0]) sc[to[0]] += 3
    if (to[1]) sc[to[1]] += 2
  })
  let actions = 0
  if (s) {
    const cap = (n: number, w: number, max = 12) => Math.min(n * w, max)
    for (const [cat, n] of Object.entries(s.miracles ?? {})) { sc[MIRACLE_TO[cat] ?? 1] += cap(n, 1.5); actions += n }
    sc[5] += cap(s.wishes_fulfilled, 3)
    sc[6] += cap(s.candles, 2)
    sc[8] += cap(s.deeds, 2.5) + cap(s.deed_cheers, 0.5, 4)
    sc[9] += cap(s.blessing_cheers, 1) + cap(s.invites, 4)
    sc[1] += cap(s.miracle_cheers, 0.5, 4)
    sc[4] += cap(s.trades_done, 3) + cap(s.good_ratings, 1, 4)
    actions += s.wishes_fulfilled + s.candles + s.deeds + s.blessing_cheers + s.invites + s.trades_done
    // 天氣之子：樣樣都做、資歷深
    const spread = [1, 2, 3, 4, 5, 6, 8, 9].filter((k) => sc[k] >= 3).length
    sc[7] += Math.max(0, spread - 4) * 2 + (points >= 600 ? 4 : 0)
  }
  const ranked = Object.entries(sc).map(([k, v]) => [Number(k), v] as const).sort((a, b) => b[1] - a[1] || a[0] - b[0])
  return { main: ranked[0][0], sub: ranked[1][0], scores: sc, actions }
}
