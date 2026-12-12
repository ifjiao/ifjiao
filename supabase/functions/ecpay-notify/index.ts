// 綠界付款結果通知（ReturnURL）：驗證檢查碼 → 點亮燈 → 回應 1|OK
import { createClient } from 'npm:@supabase/supabase-js@2'
import { MERCHANT_ID, checkMac } from '../_shared/ecpay.ts'

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('0|method', { status: 405 })
  const form = await req.formData()
  const p: Record<string, string> = {}
  for (const [k, v] of form.entries()) p[k] = String(v)

  const expected = await checkMac(p)
  if (p.CheckMacValue !== expected || p.MerchantID !== MERCHANT_ID) {
    console.error('CheckMacValue 不符', p.MerchantTradeNo)
    return new Response('0|CheckMacValue Error', { status: 400 })
  }

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  if (p.RtnCode === '1') {
    const { data, error } = await admin.rpc('fulfil_candle_order', {
      p_trade_no: p.MerchantTradeNo,
      p_amount: Number(p.TradeAmt),
      p_ecpay_no: p.TradeNo,
      p_payment_type: p.PaymentType,
    })
    if (error) { console.error(error); return new Response('0|db error', { status: 500 }) }
    console.log('訂單', p.MerchantTradeNo, data)
  } else if (p.RtnCode !== '2' && p.RtnCode !== '10100073') {
    // 2 = ATM 取號成功、10100073 = 超商代碼取號成功，都還沒付款，先不動
    await admin.rpc('fail_candle_order', { p_trade_no: p.MerchantTradeNo })
  }
  return new Response('1|OK', { headers: { 'Content-Type': 'text/plain' } })
})
