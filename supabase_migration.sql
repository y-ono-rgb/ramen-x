-- ============================================
-- RamenX - Supabase Migration (Phase 1)
-- ラーメン特化SNS データベーススキーマ
-- ============================================

-- 1. Posts テーブル
create table public.posts (
  id          uuid primary key default gen_random_uuid(),
  content     text not null check (char_length(content) <= 1000),
  image_url   text,
  user_id     uuid not null references auth.users(id) on delete cascade,
  is_certified_ramen boolean not null default false,
  created_at  timestamptz not null default now()
);

-- インデックス
create index idx_posts_created_at on public.posts (created_at desc);
create index idx_posts_user_id    on public.posts (user_id);

-- RLS (Row Level Security) 有効化
alter table public.posts enable row level security;

-- RLS ポリシー: 誰でも閲覧可、本人のみ投稿・削除
create policy "Posts are viewable by everyone"
  on public.posts for select using (true);

create policy "Users can insert their own posts"
  on public.posts for insert with check (auth.uid() = user_id);

create policy "Users can delete their own posts"
  on public.posts for delete using (auth.uid() = user_id);

-- 2. Profiles テーブル (Auth連携用)
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  username    text unique not null check (char_length(username) between 1 and 30),
  avatar_url  text,
  bio         text check (char_length(bio) <= 200),
  created_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Profiles are viewable by everyone"
  on public.profiles for select using (true);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

-- 新規ユーザー登録時に自動でプロフィール作成
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', 'user_' || left(new.id::text, 8))
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Storage バケット作成
insert into storage.buckets (id, name, public)
values ('ramen-images', 'ramen-images', true);

-- Storage RLS: 誰でも閲覧可、認証ユーザーのみアップロード
create policy "Ramen images are publicly accessible"
  on storage.objects for select
  using (bucket_id = 'ramen-images');

create policy "Authenticated users can upload images"
  on storage.objects for insert
  with check (
    bucket_id = 'ramen-images'
    and auth.role() = 'authenticated'
  );

create policy "Users can delete own images"
  on storage.objects for delete
  using (
    bucket_id = 'ramen-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- 4. タイムライン取得用ビュー (プロフィール結合)
create or replace view public.timeline_posts as
  select
    p.id,
    p.content,
    p.image_url,
    p.user_id,
    p.is_certified_ramen,
    p.created_at,
    pr.username,
    pr.avatar_url
  from public.posts p
  left join public.profiles pr on p.user_id = pr.id
  order by p.created_at desc;
