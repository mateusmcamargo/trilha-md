-- =====================================================================
-- A mentor reads the detailed data of a mentee (presences, reflections,
-- certificates and progress) only in the editions where she is the mentor
-- of an active or completed enrollment. Until now, being her mentor in any
-- edition, even a past one, opened all of them.
-- =====================================================================


-- true when the logged mentor is responsible for the mentee in this edition
create or replace function public.is_mentor_of_edition(p_mentee_id uuid, p_edition_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
    select exists (
        select 1 from public.enrollments
         where mentee_id = p_mentee_id and edition_id = p_edition_id
           and mentor_id = auth.uid()
           and status in ('active', 'completed')
    );
$$;

-- same rule, for rows that only know their activity
create or replace function public.is_mentor_of_activity(p_mentee_id uuid, p_activity_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
    select exists (
        select 1 from public.activities a
         where a.id = p_activity_id
           and public.is_mentor_of_edition(p_mentee_id, a.edition_id)
    );
$$;

revoke execute on function
    public.is_mentor_of_edition(uuid, uuid), public.is_mentor_of_activity(uuid, uuid)
    from public, anon;

grant execute on function
    public.is_mentor_of_edition(uuid, uuid), public.is_mentor_of_activity(uuid, uuid)
    to authenticated;


drop policy if exists "attendance_select_mentor" on public.attendance;
create policy "attendance_select_mentor" on public.attendance
    for select using (public.is_mentor_of_activity(mentee_id, activity_id));

drop policy if exists "attendance_update_mentor" on public.attendance;
create policy "attendance_update_mentor" on public.attendance
    for update
    using (public.is_mentor_of_activity(mentee_id, activity_id))
    with check (public.is_mentor_of_activity(mentee_id, activity_id));

drop policy if exists attempts_select on public.attempts;
create policy attempts_select on public.attempts
    for select to authenticated
    using (mentee_id = (select auth.uid()) or public.is_mentor_of_activity(mentee_id, activity_id));

drop policy if exists attempt_answers_select on public.attempt_answers;
create policy attempt_answers_select on public.attempt_answers
    for select to authenticated
    using (exists (
        select 1 from public.attempts t
         where t.id = attempt_id
           and (t.mentee_id = (select auth.uid())
               or public.is_mentor_of_activity(t.mentee_id, t.activity_id))
    ));

drop policy if exists "reflections_select_mentor" on public.reflections;
create policy "reflections_select_mentor" on public.reflections
    for select using (public.is_mentor_of_edition(mentee_id, edition_id));

-- whoever signed it keeps reading it
drop policy if exists "certificates_select_mentor" on public.certificates;
create policy "certificates_select_mentor" on public.certificates
    for select using (
        public.is_mentor_of_edition(mentee_id, edition_id) or mentor_id = (select auth.uid())
    );


comment on function public.is_mentor_of(uuid) is 'Superseded by is_mentor_of_edition and is_mentor_of_activity: it ignores the edition. No policy uses it anymore';