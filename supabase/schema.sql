-- ============================================================
-- if 教 資料庫結構（Supabase / Postgres）
-- 原則：
--  * 每張表都開 RLS（列層級安全），預設誰都看不到，再一條條開放。
--  * 許願內容只有本人讀得到；全站只公開「數量」。
--  * 奉獻值由資料庫自動加，前端不能自己改分數。
--  * 被水桶（禁言）的人不能發文、留言、出價、傳訊息。
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- 奕教徒 ----------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 10),
  title_lv int not null default 1,
  points int not null default 0,
  devotion_cards int not null default 0,      -- 奉獻卡（可累積）
  free_card_week text,                        -- 已用掉免費卡的週次，例如 2026-W50
  invited_by uuid references public.profiles,
  muted_until timestamptz,                    -- 水桶到期時間
  strikes int not null default 0,             -- 違規次數：1=7天 2=30天 3=停權
  banned boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "所有人可看教名與頭銜" on public.profiles for select using (true);
create policy "本人可建立自己的資料" on public.profiles for insert with check (auth.uid() = id);
-- 本人只能改教名、頭銜；分數、水桶等欄位由下面的觸發器保護
create policy "本人可修改教名" on public.profiles for update using (auth.uid() = id);

create or replace function public.protect_profile() returns trigger language plpgsql set search_path = public as $$
begin
  -- 只有資料庫自己的函式（會設定 ifjiao.trusted）才能改分數、卡片與處分
  if coalesce(current_setting('ifjiao.trusted', true), '') <> 'on' then
    new.points := old.points; new.devotion_cards := old.devotion_cards; new.free_card_week := old.free_card_week;
    new.muted_until := old.muted_until; new.strikes := old.strikes; new.banned := old.banned;
    new.invited_by := old.invited_by;
    if new.title_lv > (select coalesce(max(lv),1) from public.title_levels where need <= old.points) then
      new.title_lv := old.title_lv;
    end if;
  end if;
  return new;
end $$;

create table public.title_levels (lv int primary key, name text not null, need int not null);
insert into public.title_levels values
  (1,'初心信徒',0),(2,'晴天使者',50),(3,'小確幸收集者',150),(4,'車位守護者',300),
  (5,'中獎先知',600),(6,'善的循環者',1000),(7,'天氣之子',1600);
alter table public.title_levels enable row level security;
create policy "公開" on public.title_levels for select using (true);

create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile();

create table public.blocks (
  blocker uuid not null references public.profiles on delete cascade,
  blocked uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked)
);
alter table public.blocks enable row level security;
create policy "本人" on public.blocks for all using (auth.uid() = blocker) with check (auth.uid() = blocker);

-- 能不能發言（沒被停權、沒在水桶中）
create or replace function public.can_speak(uid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles p where p.id = uid and not p.banned and (p.muted_until is null or p.muted_until < now()))
$$;

-- ---------- 奉獻值帳本 ----------
create table public.devotion_log (
  id bigserial primary key,
  user_id uuid not null references public.profiles on delete cascade,
  action text not null,
  points int not null,
  created_at timestamptz not null default now()
);
alter table public.devotion_log enable row level security;
create policy "本人看自己的紀錄" on public.devotion_log for select using (auth.uid() = user_id);

-- 加分：每跨過 50 點送一張奉獻卡
create or replace function public.add_points(uid uuid, act text, pts int) returns void
language plpgsql security definer set search_path = public as $$
declare before int;
begin
  perform set_config('ifjiao.trusted', 'on', true);
  select points into before from profiles where id = uid for update;
  if before is null then return; end if;
  insert into devotion_log(user_id, action, points) values (uid, act, pts);
  update profiles set points = points + pts,
    devotion_cards = devotion_cards + ((before + pts) / 50 - before / 50)
  where id = uid;
end $$;
revoke all on function public.add_points(uuid, text, int) from public, anon, authenticated;

-- ---------- 神諭抽卡與圖卡 ----------
create table public.draws (
  user_id uuid not null references public.profiles on delete cascade,
  day date not null,
  card_id int not null check (card_id between 1 and 9),
  primary key (user_id, day)
);
alter table public.draws enable row level security;
create policy "本人" on public.draws for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table public.unlocked_cards (
  user_id uuid not null references public.profiles on delete cascade,
  card_id int not null check (card_id between 1 and 9),
  unlocked_at timestamptz not null default now(),
  primary key (user_id, card_id)
);
alter table public.unlocked_cards enable row level security;
create policy "本人看自己的收藏" on public.unlocked_cards for select using (auth.uid() = user_id);

-- ---------- 奇蹟牆 ----------
create table public.miracles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles on delete cascade,  -- null = 神殿小精靈（系統）
  category text not null check (category in ('天氣之子','命帶停車格','發票中獎','巧遇貴人','心想事成','其他')),
  body text not null check (char_length(body) between 2 and 300),
  is_system boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.miracles enable row level security;
create policy "公開閱讀" on public.miracles for select using (not hidden);
create policy "發文" on public.miracles for insert with check (auth.uid() = user_id and not is_system and public.can_speak(auth.uid()));
create policy "刪自己的" on public.miracles for delete using (auth.uid() = user_id);

create table public.miracle_cheers (
  miracle_id uuid not null references public.miracles on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  primary key (miracle_id, user_id)
);
alter table public.miracle_cheers enable row level security;
create policy "公開" on public.miracle_cheers for select using (true);
create policy "沾喜氣" on public.miracle_cheers for insert with check (auth.uid() = user_id);

create or replace function public.on_miracle() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.user_id is not null then perform add_points(new.user_id, '分享奇蹟', 2); end if;
  return new;
end $$;
create trigger miracles_points after insert on public.miracles for each row execute function public.on_miracle();

-- ---------- 許願池（私密） ----------
create table public.wishes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  category text not null default '小確幸',
  body text not null check (char_length(body) between 1 and 500),
  fulfilled_at timestamptz,
  thanks text check (char_length(thanks) <= 300),
  created_at timestamptz not null default now()
);
alter table public.wishes enable row level security;
create policy "只有本人" on public.wishes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.on_wish_fulfilled() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.fulfilled_at is null and new.fulfilled_at is not null then perform add_points(new.user_id, '還願', 10); end if;
  return new;
end $$;
create trigger wishes_points after update on public.wishes for each row execute function public.on_wish_fulfilled();

-- ---------- 燭光殿 ----------
create table public.candles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  kind text not null check (kind in ('小燭','祈願燭','長明燈')),
  lit_at timestamptz not null default now(),
  burns_until timestamptz not null
);
alter table public.candles enable row level security;
create policy "公開" on public.candles for select using (true);
-- 金流接上之前，點燈先免費，但每人同時最多 3 盞
create policy "點燈" on public.candles for insert with check (
  auth.uid() = user_id
  and (select count(*) from public.candles c where c.user_id = auth.uid() and c.burns_until > now()) < 3);

create or replace function public.on_candle() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.lit_at := now();
  new.burns_until := now() + case new.kind when '小燭' then interval '1 day' when '祈願燭' then interval '7 days' else interval '30 days' end;
  return new;
end $$;
create trigger candles_time before insert on public.candles for each row execute function public.on_candle();
create or replace function public.on_candle_points() returns trigger language plpgsql security definer set search_path = public as $$
begin perform add_points(new.user_id, '點燈', 5); return new; end $$;
create trigger candles_points after insert on public.candles for each row execute function public.on_candle_points();

-- ---------- 善行 ----------
create table public.good_deeds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  kind text not null check (kind in ('捐款','捐血','志工','助人','其他')),
  note text check (char_length(note) <= 200),
  amount int check (amount >= 0),
  created_at timestamptz not null default now()
);
alter table public.good_deeds enable row level security;
create policy "公開" on public.good_deeds for select using (true);
create policy "登記" on public.good_deeds for insert with check (auth.uid() = user_id and public.can_speak(auth.uid()));
create or replace function public.on_deed() returns trigger language plpgsql security definer set search_path = public as $$
begin perform add_points(new.user_id, '善行', 5); return new; end $$;
create trigger deeds_points after insert on public.good_deeds for each row execute function public.on_deed();

-- ---------- 強力祈福 ----------
create table public.blessings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  public_line text not null check (char_length(public_line) between 2 and 60),
  card_type text not null check (card_type in ('免費卡','奉獻卡')),
  expires_at timestamptz not null default now() + interval '24 hours',
  created_at timestamptz not null default now()
);
alter table public.blessings enable row level security;
create policy "公開" on public.blessings for select using (true);

create table public.blessing_cheers (
  blessing_id uuid not null references public.blessings on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  primary key (blessing_id, user_id)
);
alter table public.blessing_cheers enable row level security;
create policy "公開" on public.blessing_cheers for select using (true);
create policy "集氣" on public.blessing_cheers for insert with check (auth.uid() = user_id);
create or replace function public.on_cheer() returns trigger language plpgsql security definer set search_path = public as $$
begin perform add_points(new.user_id, '幫人集氣', 1); return new; end $$;
create trigger cheers_points after insert on public.blessing_cheers for each row execute function public.on_cheer();

-- 使用祈福卡：先用本週免費卡，沒有就扣一張奉獻卡
create or replace function public.use_blessing_card(line text) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); wk text := to_char(now() at time zone 'Asia/Taipei', 'IYYY-"W"IW'); p profiles; bid uuid; t text;
begin
  if not can_speak(uid) then raise exception '目前無法使用'; end if;
  perform set_config('ifjiao.trusted', 'on', true);
  select * into p from profiles where id = uid for update;
  if p.free_card_week is distinct from wk then
    update profiles set free_card_week = wk where id = uid; t := '免費卡';
  elsif p.devotion_cards > 0 then
    update profiles set devotion_cards = devotion_cards - 1 where id = uid; t := '奉獻卡';
  else
    raise exception '沒有可用的祈福卡';
  end if;
  insert into blessings(user_id, public_line, card_type) values (uid, line, t) returning id into bid;
  return bid;
end $$;

-- ---------- 以物易物 ----------
create table public.trades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  kind text not null check (kind in ('物品','專業技能','勞力代辦')),
  need text not null check (char_length(need) between 2 and 100),
  offer text not null check (char_length(offer) between 2 and 100),
  area text check (char_length(area) <= 20),
  status text not null default '開放中' check (status in ('開放中','交換中','已完成','已關閉')),
  created_at timestamptz not null default now()
);
alter table public.trades enable row level security;
create policy "公開" on public.trades for select using (true);
create policy "發布" on public.trades for insert with check (auth.uid() = user_id and public.can_speak(auth.uid()));
create policy "本人更新" on public.trades for update using (auth.uid() = user_id);

create table public.trade_offers (
  id uuid primary key default gen_random_uuid(),
  trade_id uuid not null references public.trades on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  offer text not null check (char_length(offer) between 2 and 150),
  status text not null default '待回覆' check (status in ('待回覆','已同意','已婉拒')),
  created_at timestamptz not null default now()
);
alter table public.trade_offers enable row level security;
create policy "雙方看得到" on public.trade_offers for select using (
  auth.uid() = user_id or auth.uid() = (select t.user_id from public.trades t where t.id = trade_id));
create policy "出價" on public.trade_offers for insert with check (
  auth.uid() = user_id and public.can_speak(auth.uid())
  and auth.uid() <> (select t.user_id from public.trades t where t.id = trade_id)
  and not exists (select 1 from public.blocks b where (b.blocker = auth.uid() and b.blocked = (select t.user_id from public.trades t where t.id = trade_id))
                                                 or (b.blocked = auth.uid() and b.blocker = (select t.user_id from public.trades t where t.id = trade_id))));

create policy "發布者回覆出價" on public.trade_offers for update using (
  auth.uid() = (select t.user_id from public.trades t where t.id = trade_id));

create table public.chats (
  id uuid primary key default gen_random_uuid(),
  trade_id uuid not null references public.trades on delete cascade,
  offer_id uuid not null references public.trade_offers on delete cascade,
  owner_id uuid not null references public.profiles,   -- 發布需求的人
  partner_id uuid not null references public.profiles, -- 出價的人
  agreed_terms text not null,
  expires_at timestamptz not null,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint 最長三個月 check (expires_at <= created_at + interval '3 months')
);
alter table public.chats enable row level security;
create policy "只有雙方" on public.chats for select using (auth.uid() in (owner_id, partner_id));

-- 發布者同意出價 → 開啟限時對話（天數 1～92）
create or replace function public.accept_offer(oid uuid, days int) returns uuid
language plpgsql security definer set search_path = public as $$
declare o trade_offers; t trades; cid uuid;
begin
  select * into o from trade_offers where id = oid;
  select * into t from trades where id = o.trade_id;
  if t.user_id <> auth.uid() then raise exception '只有發布者可以同意'; end if;
  if t.status <> '開放中' or o.status <> '待回覆' then raise exception '這筆交換已經不能同意了'; end if;
  if days < 1 or days > 92 then raise exception '期限必須在 1 天到 3 個月之間'; end if;
  update trade_offers set status = case when id = oid then '已同意' else status end where trade_id = t.id;
  update trades set status = '交換中' where id = t.id;
  insert into chats(trade_id, offer_id, owner_id, partner_id, agreed_terms, expires_at)
    values (t.id, oid, t.user_id, o.user_id, t.need || ' ⇄ ' || o.offer, now() + make_interval(days => days))
    returning id into cid;
  return cid;
end $$;

create table public.messages (
  id bigserial primary key,
  chat_id uuid not null references public.chats on delete cascade,
  sender uuid not null references public.profiles,
  body text not null check (char_length(body) between 1 and 1000),
  flagged boolean not null default false,  -- 出現匯款、加 LINE、連結等字眼
  created_at timestamptz not null default now()
);
alter table public.messages enable row level security;
create policy "雙方可讀" on public.messages for select using (
  exists (select 1 from public.chats c where c.id = chat_id and auth.uid() in (c.owner_id, c.partner_id)));
create policy "對話期間可傳" on public.messages for insert with check (
  sender = auth.uid() and public.can_speak(auth.uid())
  and exists (select 1 from public.chats c where c.id = chat_id and auth.uid() in (c.owner_id, c.partner_id)
              and c.closed_at is null and c.expires_at > now()));

create or replace function public.flag_message() returns trigger language plpgsql set search_path = public as $$
begin
  new.flagged := new.body ~* '(https?://|www\.|line|賴|匯款|轉帳|訂金|押金|帳號|驗證碼|atm|超商代碼|點數卡)';
  return new;
end $$;
create trigger messages_flag before insert on public.messages for each row execute function public.flag_message();

-- 完成交換：關閉對話、雙方各 +10
create or replace function public.complete_trade(cid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c chats;
begin
  select * into c from chats where id = cid;
  if auth.uid() not in (c.owner_id, c.partner_id) then raise exception '不是這場交換的人'; end if;
  if c.closed_at is not null then return; end if;
  update chats set closed_at = now() where id = cid;
  update trades set status = '已完成' where id = c.trade_id;
  perform add_points(c.owner_id, '完成以物易物', 10);
  perform add_points(c.partner_id, '完成以物易物', 10);
end $$;

create table public.ratings (
  chat_id uuid not null references public.chats on delete cascade,
  rater uuid not null references public.profiles,
  ratee uuid not null references public.profiles,
  stars int not null check (stars between 1 and 5),
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  primary key (chat_id, rater)
);
alter table public.ratings enable row level security;
create policy "公開" on public.ratings for select using (true);
create policy "交換完成後評分" on public.ratings for insert with check (
  rater = auth.uid() and exists (select 1 from public.chats c where c.id = chat_id and c.closed_at is not null
    and ((c.owner_id = auth.uid() and c.partner_id = ratee) or (c.partner_id = auth.uid() and c.owner_id = ratee))));

-- 評分平均與交換次數（市集與對話頁顯示用）
create or replace view public.trader_stats with (security_invoker = on) as
  select ratee as user_id, round(avg(stars)::numeric, 1) as avg_stars, count(*) as rated
  from public.ratings group by ratee;

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null references public.profiles,
  target_user uuid not null references public.profiles,
  chat_id uuid references public.chats,
  miracle_id uuid references public.miracles,
  reason text not null check (char_length(reason) between 2 and 500),
  status text not null default '待審' check (status in ('待審','成立','不成立')),
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
create policy "檢舉" on public.reports for insert with check (reporter = auth.uid());
create policy "看自己送出的" on public.reports for select using (reporter = auth.uid());

-- 檢舉成立 或 平均評分低於 2（至少 3 筆）→ 水桶：第 1 次 7 天、第 2 次 30 天、第 3 次停權
create or replace function public.apply_strike(uid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare s int;
begin
  perform set_config('ifjiao.trusted', 'on', true);
  update profiles set strikes = strikes + 1 where id = uid returning strikes into s;
  if s = 1 then update profiles set muted_until = now() + interval '7 days' where id = uid;
  elsif s = 2 then update profiles set muted_until = now() + interval '30 days' where id = uid;
  else update profiles set banned = true where id = uid; end if;
end $$;
revoke all on function public.apply_strike(uuid) from public, anon, authenticated;

create or replace function public.on_report_decided() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.status <> '成立' and new.status = '成立' then perform apply_strike(new.target_user); end if;
  return new;
end $$;
create trigger reports_strike after update on public.reports for each row execute function public.on_report_decided();

create or replace function public.on_rating() returns trigger language plpgsql security definer set search_path = public as $$
declare a numeric; n int;
begin
  select avg(stars), count(*) into a, n from ratings where ratee = new.ratee;
  if n >= 3 and a < 2 and not exists (select 1 from profiles where id = new.ratee and muted_until > now()) then
    perform apply_strike(new.ratee);
  end if;
  return new;
end $$;
create trigger ratings_strike after insert on public.ratings for each row execute function public.on_rating();

-- ---------- 傳教 ----------
create or replace function public.claim_invite(inviter uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if inviter = auth.uid() then return; end if;
  perform set_config('ifjiao.trusted', 'on', true);
  update profiles set invited_by = inviter where id = auth.uid() and invited_by is null
    and created_at > now() - interval '1 day';
  if found then
    perform add_points(inviter, '傳教成功', 10);
    perform add_points(auth.uid(), '受邀入教', 10);
  end if;
end $$;

-- ---------- 全站統計（只回傳數字，不含內容） ----------
create or replace function public.site_stats() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'miracles_today', (select count(*) from miracles where created_at >= date_trunc('day', now() at time zone 'Asia/Taipei') at time zone 'Asia/Taipei' and not is_system),
    'wishes_fulfilled_month', (select count(*) from wishes where fulfilled_at >= date_trunc('month', now())),
    'thanks_month', (select count(*) from wishes where thanks is not null and fulfilled_at >= date_trunc('month', now())),
    'candles_lit', (select count(*) from candles where burns_until > now()),
    'good_deeds', (select count(*) from good_deeds),
    'donated', (select coalesce(sum(amount), 0) from good_deeds where kind = '捐款'),
    'members', (select count(*) from profiles)
  )
$$;

-- 解鎖圖卡（依條件自動檢查）
create or replace function public.refresh_unlocks() returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); lv int;
begin
  if uid is null or not exists (select 1 from profiles where id = uid) then return; end if;
  select coalesce(max(t.lv),1) into lv from title_levels t, profiles p where p.id = uid and t.need <= p.points;
  insert into unlocked_cards(user_id, card_id)
  select uid, c from (values
    (1, true),
    (2, (select count(*) from miracles where user_id = uid) >= 5),
    (3, exists (select 1 from miracles where user_id = uid and category = '發票中獎')),
    (4, (select count(*) from blessing_cheers where user_id = uid) >= 10),
    (5, (select count(*) from wishes where user_id = uid and fulfilled_at is not null) >= 3),
    (6, exists (select 1 from candles where user_id = uid)),
    (7, lv >= 7),
    (8, (select count(*) from good_deeds where user_id = uid) >= 5),
    (9, (select count(*) from profiles where invited_by = uid) >= 3)
  ) as v(c, ok) where ok
  on conflict do nothing;
end $$;

-- 即時更新：燭火、集氣、對話
alter publication supabase_realtime add table public.candles, public.blessing_cheers, public.messages, public.miracles;

-- ============================================================
-- 之後的修正（已套用在 Supabase：tighten_function_grants、protect_profile_by_role、anti_farming）
-- 完整內容請看 Supabase 後台 Database → Migrations。重點：
--  * 一般使用者（anon/authenticated）直接改資料時，分數、卡片、處分、系統貼文、祈福、交換狀態都被觸發器鎖住
--  * 每種動作每天加分上限：分享奇蹟 5、善行 3、幫人集氣 20、點燈 3
--  * 還願後不能取消再還一次
--  * 觸發器函式不能被直接呼叫；需登入的函式不開放給訪客
-- ============================================================
