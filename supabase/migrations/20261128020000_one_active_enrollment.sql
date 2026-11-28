-- =====================================================================
-- One active enrollment per mentee. The next trail only comes after her
-- certificate is signed, which turns the current enrollment into completed.
-- =====================================================================


-- the rule holds even with two requests at the same time
create unique index if not exists enrollments_one_active_per_mentee
    on public.enrollments (mentee_id)
    where status = 'active';

comment on index public.enrollments_one_active_per_mentee is 'One trail at a time: the next one only after the certificate is signed';


-- same as in the seed migration, now refusing a finished or closed enrollment and a second active trail;
-- returns the enrollment id (the existing one if she is already active in this edition)
-- errors: 42501 not logged in, P0002 invalid code, 22023 invalid mentor,
--         EN001 trail already completed, EN002 enrollment closed, EN003 already in a trail
create or replace function public.join_edition(p_access_code text, p_mentor_id uuid default null)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
    v_edition_id    uuid;
    v_enrollment_id uuid;
    v_status        text;
begin
    if auth.uid() is null then
        raise exception 'não autenticada' using errcode = '42501';
    end if;

    select id into v_edition_id
      from public.editions
     where access_code = trim(p_access_code)
       and status in ('planning', 'active');

    if v_edition_id is null then
        raise exception 'código de acesso inválido' using errcode = 'P0002';
    end if;

    -- already enrolled in this edition: only an active enrollment is returned
    select id, status into v_enrollment_id, v_status
      from public.enrollments
     where edition_id = v_edition_id and mentee_id = auth.uid();

    if v_enrollment_id is not null then
        if v_status = 'completed' then
            raise exception 'você já concluiu esta trilha' using errcode = 'EN001';
        end if;

        if v_status <> 'active' then
            raise exception 'matrícula encerrada' using errcode = 'EN002';
        end if;

        return v_enrollment_id;
    end if;

    if exists (
        select 1 from public.enrollments
         where mentee_id = auth.uid() and status = 'active'
    ) then
        raise exception 'você já está em uma trilha' using errcode = 'EN003';
    end if;

    if p_mentor_id is not null and not exists (
        select 1 from public.profiles where id = p_mentor_id and role = 'mentor'
    ) then
        raise exception 'mentora inválida' using errcode = '22023';
    end if;

    begin
        insert into public.enrollments (edition_id, mentee_id, mentor_id, status)
        values (v_edition_id, auth.uid(), p_mentor_id, 'active')
        on conflict (edition_id, mentee_id) do nothing
        returning id into v_enrollment_id;
    exception
        -- race: another request made a different enrollment active in the meantime
        when unique_violation then
            raise exception 'você já está em uma trilha' using errcode = 'EN003';
    end;

    -- race: another request enrolled her in this edition between the select and the insert
    if v_enrollment_id is null then
        select id into v_enrollment_id
          from public.enrollments
         where edition_id = v_edition_id and mentee_id = auth.uid();
    end if;

    return v_enrollment_id;
end;
$$;


revoke execute on function public.join_edition(text, uuid) from public, anon;
grant execute on function public.join_edition(text, uuid) to authenticated;