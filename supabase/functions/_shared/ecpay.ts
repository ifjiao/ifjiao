// 綠界共用設定與檢查碼（CheckMacValue，SHA256）
// 正式收款前，請在 Supabase 後台 Edge Functions → Secrets 設定：
//   ECPAY_MODE=prod、ECPAY_MERCHANT_ID、ECPAY_HASH_KEY、ECPAY_HASH_IV
// 沒設定時使用綠界公開的測試帳號（不會真的扣款）。

export const MODE = (Deno.env.get('ECPAY_MODE') ?? '').trim() === 'prod' ? 'prod' : 'stage'
export const MERCHANT_ID = MODE === 'prod' ? (Deno.env.get('ECPAY_MERCHANT_ID') ?? '').trim() : '3002607'
const HASH_KEY = MODE === 'prod' ? (Deno.env.get('ECPAY_HASH_KEY') ?? '').trim() : 'pwFHCqoQZGmho4w6'
const HASH_IV = MODE === 'prod' ? (Deno.env.get('ECPAY_HASH_IV') ?? '').trim() : 'EkRm7iFT261dpevs'
export const CHECKOUT_URL = MODE === 'prod'
  ? 'https://payment.ecpay.com.tw/Cashier/AioCheckOut/V5'
  : 'https://payment-stage.ecpay.com.tw/Cashier/AioCheckOut/V5'

// 綠界要求的網址編碼（同 .NET HttpUtility.UrlEncode，再轉小寫）
function ecpayEncode(s: string) {
  return encodeURIComponent(s)
    .replace(/%20/g, '+')
    .replace(/'/g, '%27')
    .replace(/~/g, '%7e')
    .toLowerCase()
    .replace(/%2d/g, '-').replace(/%5f/g, '_').replace(/%2e/g, '.')
    .replace(/%21/g, '!').replace(/%2a/g, '*').replace(/%28/g, '(').replace(/%29/g, ')')
}

export async function checkMac(params: Record<string, string>) {
  const keys = Object.keys(params).filter((k) => k !== 'CheckMacValue')
    .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
  const raw = `HashKey=${HASH_KEY}&` + keys.map((k) => `${k}=${params[k]}`).join('&') + `&HashIV=${HASH_IV}`
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ecpayEncode(raw)))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()
}

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
