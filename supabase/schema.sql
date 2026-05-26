-- texts: 관리자가 등록한 원문
create table texts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  created_at timestamptz default now()
);

-- transcription_sessions: 사용자의 필사 세션
create table transcription_sessions (
  id uuid primary key,
  user_id uuid references auth.users not null,
  text_id uuid references texts not null,
  started_at timestamptz not null,
  completed_at timestamptz,
  created_at timestamptz default now()
);

-- transcription_pages: 페이지별 저장 기록
create table transcription_pages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  text_id uuid references texts not null,
  session_id uuid not null,
  page_index int not null,
  storage_path text not null,
  saved_at timestamptz not null,
  unique(user_id, text_id, session_id, page_index)
);

-- RLS 활성화
alter table texts enable row level security;
alter table transcription_sessions enable row level security;
alter table transcription_pages enable row level security;

-- texts: 모든 인증 사용자 읽기, 관리자만 쓰기/삭제
create policy "texts_read" on texts
  for select to authenticated using (true);

create policy "texts_admin_insert" on texts
  for insert to authenticated
  with check ((auth.jwt() ->> 'email') = 'thedahye@gmail.com');

create policy "texts_admin_delete" on texts
  for delete to authenticated
  using ((auth.jwt() ->> 'email') = 'thedahye@gmail.com');

-- sessions: 본인 것만
create policy "sessions_own" on transcription_sessions
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- pages: 본인 것만
create policy "pages_own" on transcription_pages
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
