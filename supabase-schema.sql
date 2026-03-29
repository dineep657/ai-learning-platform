-- ============================================================
-- LearnAI — Supabase Database Schema
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- 1. Documents table — one row per uploaded PDF
create table if not exists documents (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  name          text not null,
  storage_path  text not null,         -- path in Supabase Storage bucket
  page_count    int default 0,
  status        text not null default 'processing',  -- 'processing' | 'ready' | 'error'
  progress      int default 0,         -- 0-100 percentage
  created_at    timestamptz default now()
);

-- 2. AI content table — stores generated summary, quiz, flashcards per document
create table if not exists ai_content (
  id            uuid primary key default gen_random_uuid(),
  document_id   uuid not null references documents(id) on delete cascade,
  summary       text,                  -- JSON string: { title, overview, keyPoints, conclusion }
  quiz          text,                  -- JSON string: [{ question, options, answer, explanation }]
  flashcards    text,                  -- JSON string: [{ front, back }]
  generated_at  timestamptz default now()
);

-- 3. Quiz scores — tracks user performance per document
create table if not exists quiz_scores (
  id            uuid primary key default gen_random_uuid(),
  document_id   uuid not null references documents(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  score         int not null,          -- number of correct answers
  total         int not null,          -- total questions
  completed_at  timestamptz default now(),
  unique (document_id, user_id)        -- one score per user per document (upserted)
);

-- ── Row Level Security ──
-- Each user can only see/modify their own data.

alter table documents enable row level security;
alter table ai_content enable row level security;
alter table quiz_scores enable row level security;

-- Documents: users own their rows
create policy "users own their documents"
  on documents for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- AI content: readable if user owns the parent document
create policy "users read their ai content"
  on ai_content for select
  using (
    exists (
      select 1 from documents d
      where d.id = ai_content.document_id
        and d.user_id = auth.uid()
    )
  );

create policy "users insert their ai content"
  on ai_content for insert
  with check (
    exists (
      select 1 from documents d
      where d.id = ai_content.document_id
        and d.user_id = auth.uid()
    )
  );

create policy "users update their ai content"
  on ai_content for update
  using (
    exists (
      select 1 from documents d
      where d.id = ai_content.document_id
        and d.user_id = auth.uid()
    )
  );

-- Quiz scores: users own their rows
create policy "users own their quiz scores"
  on quiz_scores for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── Storage bucket ──
-- Run this manually in Supabase Dashboard → Storage → New bucket
-- Bucket name: pdfs
-- Make it private (not public)
-- Or use the SQL below:

insert into storage.buckets (id, name, public)
  values ('pdfs', 'pdfs', false)
  on conflict do nothing;

-- Storage RLS: users can only read/write their own folder (user_id/...)
create policy "users upload to own folder"
  on storage.objects for insert
  with check (
    bucket_id = 'pdfs' and
    (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "users read own files"
  on storage.objects for select
  using (
    bucket_id = 'pdfs' and
    (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "users delete own files"
  on storage.objects for delete
  using (
    bucket_id = 'pdfs' and
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- ── Indexes for query performance ──
create index if not exists idx_documents_user_id on documents(user_id);
create index if not exists idx_ai_content_document_id on ai_content(document_id);
create index if not exists idx_quiz_scores_document_id on quiz_scores(document_id);
create index if not exists idx_quiz_scores_user_id on quiz_scores(user_id);
