import { Link } from 'react-router-dom'
import { PageHead } from '../components/Ornaments'

const CONTACT = 'ifjiao.official@gmail.com'
const UPDATED = '2026 年 12 月 12 日'

function Shell({ kicker, title, children }: { kicker: string; title: string; children: React.ReactNode }) {
  return (
    <div className="app">
      <div className="page" style={{ paddingBottom: 40 }}>
        <PageHead kicker={kicker} title={title} sub={`最後更新：${UPDATED}`} />
        <article className="panel" style={{ fontSize: 14, lineHeight: 1.9, color: '#E6DACB', gap: 4 }}>{children}</article>
        <Link to="/" className="btn ghost block">回到 if 教</Link>
      </div>
    </div>
  )
}

const H = ({ children }: { children: React.ReactNode }) => <h2 style={{ fontSize: 16, color: 'var(--gold-2)', margin: '14px 0 2px' }}>{children}</h2>

export function Privacy() {
  return (
    <Shell kicker="PRIVACY" title="隱私權政策">
      <p style={{ margin: 0 }}>if 教（以下稱「本站」）重視每一位奕教徒的隱私。本政策說明本站蒐集哪些資料、怎麼使用，以及你可以怎麼管理自己的資料。</p>
      <H>一、我們蒐集的資料</H>
      <p style={{ margin: 0 }}>1. 登入資料：使用 Google 或 Email 登入時，本站只取得你的 Email 與帳號識別碼，用來辨識你的帳號，不會取得你的 Google 密碼、通訊錄或其他資料。<br />2. 你提供的內容：教名、頭銜、奇蹟貼文、願望、點燈、善行登記、祈福、以物易物需求、出價、對話與評分。<br />3. 系統紀錄：奉獻值、抽卡紀錄、圖卡解鎖、檢舉與處分紀錄。</p>
      <H>二、資料的使用方式</H>
      <p style={{ margin: 0 }}>只用來提供本站功能，例如顯示你的教名、計算奉獻值、維護社群安全。本站不販售、不出租你的資料，也不用於廣告投放。<br />電子報：只有在你主動勾選或在「我的」頁面按下訂閱後，本站才會用你登入的 Email 寄送 if 教消息（新圖卡、節日限定燈、活動）。本站會記錄你同意與取消的時間；你可以隨時在「我的」頁面取消，或寄信要求取消。電子報名單不會提供給任何第三方。</p>
      <H>三、誰看得到你的資料</H>
      <p style={{ margin: 0 }}>1. 公開：教名、頭銜、奇蹟貼文、點燈、祈福公開的那一句話、選擇公開的善行、以物易物需求、評分。<br />2. 只有你自己：許願池的願望與還願心得（除非你在還願時選擇公開分享）、不公開的善行、你的奉獻值紀錄。其他奕教徒看不到；本站管理者只會在處理檢舉、法律要求或系統維護必要時查看。<br />3. 只有交換雙方：以物易物的出價與限時對話。</p>
      <H>四、資料保存與安全</H>
      <p style={{ margin: 0 }}>資料存放於 Supabase 雲端資料庫（主機位於日本東京），並以存取權限規則保護。帳號存續期間保存你的資料；刪除帳號後，相關資料會一併刪除。</p>
      <H>五、你的權利</H>
      <p style={{ margin: 0 }}>依《個人資料保護法》，你可以請求查詢、複製、更正、停止使用或刪除你的個人資料。請寄信到 {CONTACT}，我們會在 14 天內處理。</p>
      <H>六、政策更新</H>
      <p style={{ margin: 0 }}>本政策如有修改，會公布在本頁並更新日期。</p>
    </Shell>
  )
}

export function Terms() {
  return (
    <Shell kicker="TERMS" title="服務條款與社群守則">
      <p style={{ margin: 0 }}>歡迎來到 if 教。使用本站即表示你同意以下條款。</p>
      <H>一、本站是什麼</H>
      <p style={{ margin: 0 }}>if 教是一個分享日常小奇蹟、許願、點燈祈福與以物易物的趣味社群。神諭卡、頭銜與奉獻值都是娛樂用途，不代表任何宗教、占卜或投資建議。</p>
      <H>二、社群守則</H>
      <p style={{ margin: 0 }}>善待彼此。禁止詐騙、騷擾、仇恨言論、色情或暴力內容、冒用他人身分、張貼他人個資、廣告洗版，以及任何違法行為。</p>
      <H>三、以物易物</H>
      <p style={{ margin: 0 }}>本站只提供媒合與站內限時對話，不參與、不擔保任何交換，也不經手任何金錢。交換內容、品質、面交安全與後續爭議，由交換雙方自行負責。請遵守站內的交換安全守則，不先匯款、不提供帳戶密碼或驗證碼。</p>
      <H>四、點燈（付費服務）</H>
      <p style={{ margin: 0 }}>小燭免費（燃 24 小時，每人同時一盞）、祈願燭 NT$30（燃 7 天）、長明燈 NT$60（燃 30 天），價格以燭光殿頁面顯示為準。付款由綠界科技代收，本站不會取得你的信用卡資料。點燈屬於非以有形媒介提供、一經提供即完成的線上數位服務，付款完成後立即點亮，經你在付款前勾選同意，不適用七天解除權，恕不退費。若付款成功但燈沒有亮起，請來信，我們會補點或退款。</p>
      <H>五、捐款與善行</H>
      <p style={{ margin: 0 }}>捐款請透過公益團體的官方管道完成，本站不經手任何款項。站內的善行與捐款金額由使用者自行登記，僅供參考。</p>
      <H>六、違規處理</H>
      <p style={{ margin: 0 }}>檢舉成立或交換評分過低者：第一次禁言 7 天、第二次 30 天、第三次停權。情節重大者得直接停權並刪除內容。</p>
      <H>七、內容權利</H>
      <p style={{ margin: 0 }}>你發布的內容權利屬於你；你同意本站為了提供服務而顯示這些內容。網站設計與神諭卡插畫的權利屬於本站。</p>
      <H>八、聯絡我們</H>
      <p style={{ margin: 0 }}>任何問題請寄信到 {CONTACT}。</p>
    </Shell>
  )
}
