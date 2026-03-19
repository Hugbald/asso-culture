-- ============================================================
-- Association Culturelle — Admin Full Access Policies
-- Grants admin role full management rights across all tables.
-- ============================================================

-- Helper: reusable expression for "current user is admin"
-- (used inline in each policy below)

-- ============================================================
-- SURVEYS: admin can update and delete any survey
-- ============================================================
create policy "Admins can update any survey"
  on public.surveys for update
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Admins can delete any survey"
  on public.surveys for delete
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Authors can also delete their own surveys
create policy "Authors can delete own surveys"
  on public.surveys for delete
  using (auth.uid() = author_id);

-- ============================================================
-- SURVEY QUESTIONS: admin can manage any survey's questions
-- ============================================================
create policy "Admins can manage any survey questions"
  on public.survey_questions for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- ============================================================
-- COMMENTS: admin can delete any comment (moderation)
-- ============================================================
create policy "Admins can delete any comment"
  on public.comments for delete
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- ============================================================
-- EVENTS: admin can update and delete any event
-- ============================================================
create policy "Admins can update any event"
  on public.events for update
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Admins can delete any event"
  on public.events for delete
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- ============================================================
-- EVENT NIGHTS: admin can manage nights for any event
-- ============================================================
create policy "Admins can manage any event nights"
  on public.event_nights for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- ============================================================
-- EVENT MEALS: admin can manage meals for any event
-- ============================================================
create policy "Admins can manage any event meals"
  on public.event_meals for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- ============================================================
-- STORAGE: admin can delete any file in post-images bucket
-- ============================================================
create policy "Admins can delete any post image"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'post-images'
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );
