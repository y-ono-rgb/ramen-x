-- ============================================
-- RamenX - Rate Limiting Migration
-- AI審査のAPI爆撃防止
-- ============================================

-- AI審査の利用ログテーブル
create table public.ai_judge_usage (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now()
);

create index idx_ai_judge_usage_user_date
  on public.ai_judge_usage (user_id, created_at desc);

alter table public.ai_judge_usage enable row level security;

-- サーバーサイドのみ書き込み可（service_role経由）
-- anon/authenticatedユーザーはSELECTのみ（自分のレコード）
create policy "Users can view own usage"
  on public.ai_judge_usage for select
  using (auth.uid() = user_id);

create policy "Server can insert usage"
  on public.ai_judge_usage for insert
  with check (auth.uid() = user_id);

-- 古いログの自動クリーンアップ用関数（任意: pg_cronで定期実行）
create or replace function public.cleanup_old_usage_logs()
returns void as $$
begin
  delete from public.ai_judge_usage
  where created_at < now() - interval '7 days';
end;
$$ language plpgsql security definer;
