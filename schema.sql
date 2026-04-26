-- Supabase SQL Editor で実行してください

create table public.posts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  email text not null,
  content text not null check (char_length(content) between 1 and 140),
  created_at timestamptz default now()
);

create index posts_created_at_idx on public.posts(created_at desc);

alter table public.posts enable row level security;

-- 誰でも投稿を読める
create policy "posts_select" on public.posts
  for select using (true);

-- ログインユーザーのみ自分の投稿を作成できる
create policy "posts_insert" on public.posts
  for insert with check (auth.uid() = user_id);

-- 自分の投稿のみ削除できる
create policy "posts_delete" on public.posts
  for delete using (auth.uid() = user_id);

-- Realtime を有効化
alter publication supabase_realtime add table public.posts;
