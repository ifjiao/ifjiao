// 建立點燈訂單，回傳要送到綠界付款頁的表單欄位
import { createClient } from 'npm:@supabase/supabase-js@2'
import { CHECKOUT_URL, MERCHANT_ID, MODE, checkMac, cors } from '../_shared/ecpay.ts'

const SITE = 'https://ifjiao.github.io/ifjiao/'

function taipeiNow() {
  const d = new Date(Date.now() + 8 * 3600 * 1000)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}/${p(d.getUTCMonth() + 1)}/${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const auth = req.headers.get('Authorization') ?? ''
    const asUser = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } })
    const { data: { user } } = await asUser.auth.getUser()
    if (!user) return json({ error: '請先登入' }, 401)

    const { kind, agreed } = await req.json()
    if (!agreed) return json({ error: '請先勾選同意條款' }, 400)

    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: prof } = await admin.from('profiles').select('id, banned').eq('id', user.id).maybeSingle()
    if (!prof || prof.banned) return json({ error: '帳號無法點燈' }, 403)
    const { data: price } = await admin.from('candle_prices').select('kind, price, hours').eq('kind', kind).maybeSingle()
    if (!price) return json({ error: '沒有這種燈' }, 400)
    if (price.price <= 0) return json({ error: '這盞燈免費，不需要付款' }, 400)

    const tradeNo = ('IF' + Date.now().toString(36) + crypto.randomUUID().replace(/-/g, '').slice(0, 8)).toUpperCase().slice(0, 20)
    const { error } = await admin.from('candle_orders').insert({ trade_no: tradeNo, user_id: user.id, kind, amount: price.price })
    if (error) return json({ error: '建立訂單失敗' }, 500)

    const fields: Record<string, string> = {
      MerchantID: MERCHANT_ID,
      MerchantTradeNo: tradeNo,
      MerchantTradeDate: taipeiNow(),
      PaymentType: 'aio',
      TotalAmount: String(price.price),
      TradeDesc: 'if教點燈',
      ItemName: `if教 ${kind}`,
      ReturnURL: `${url}/functions/v1/ecpay-notify`,
      ChoosePayment: 'ALL',
      IgnorePayment: 'WebATM',
      ClientBackURL: `${SITE}candles?order=${tradeNo}`,
      EncryptType: '1',
    }
    fields.CheckMacValue = await checkMac(fields)
    return json({ action: CHECKOUT_URL, fields, mode: MODE, tradeNo })
  } catch (e) {
    console.error(e)
    return json({ error: '系統忙碌，請稍後再試' }, 500)
  }
})
