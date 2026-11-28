-- =====================================================================
-- Reflections in two layers, written only through RPCs:
--   activity_id filled -> reflection of an in-person event (one per event)
--   activity_id null   -> reflection of the whole trail (one per edition)
-- =====================================================================


-- with "set null", deleting an event would turn its reflection into a trail one
alter table public.reflections drop constraint if exists reflections_activity_id_fkey;
alter table public.reflections
    add constraint reflections_activity_id_fkey
    foreign key (activity_id) references public.activities(id) on delete cascade;


-- the text is optional in the event reflection and required in the trail one
alter table public.reflections alter column content drop not null;

-- coalesce: a null result would pass the check
alter table public.reflections
    add constraint reflections_trail_content_check
    check (activity_id is not null or coalesce(content ~ '\S', false));

alter table public.reflections
    add constraint reflections_content_length_check
    check (content is null or length(content) <= 2000);


create unique index reflections_one_per_event
    on public.reflections (mentee_id, activity_id) where activity_id is not null;

create unique index reflections_one_per_trail
    on public.reflections (mentee_id, edition_id) where activity_id is null;


-- activity_id must be an in-person event of the same edition
create or replace function public.check_reflection_edition()
returns trigger
language plpgsql set search_path = ''
as $$
begin
    if new.activity_id is not null and not exists (
        select 1 from public.activities
         where id = new.activity_id and edition_id = new.edition_id and kind = 'presencial'
    ) then
        raise exception 'a atividade não é um encontro presencial da edição informada' using errcode = '23514';
    end if;
    return new;
end;
$$;


-- the mentee only reads her own rows; writing goes through the RPCs below
drop policy if exists "reflections_all_own_mentee" on public.reflections;

drop policy if exists "reflections_select_own" on public.reflections;
create policy "reflections_select_own" on public.reflections
    for select using (mentee_id = (select auth.uid()));

revoke insert, update, delete on public.reflections from authenticated;


-- rates an event she attended (creates or edits)
-- errors: 22023 invalid rating, P0002 event not found, 42501 enrollment not active, RF001 no presence
create or replace function public.save_event_reflection(
    p_activity_id uuid,
    p_rating smallint,
    p_content text
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
    v_edition uuid;
    v_content text := nullif(regexp_replace(p_content, '^\s+|\s+$', '', 'g'), '');
    v_id      uuid;
begin
    if auth.uid() is null then
        raise exception 'não autenticada' using errcode = '42501';
    end if;

    if p_rating is null or p_rating not between 1 and 5 then
        raise exception 'a nota vai de 1 a 5' using errcode = '22023';
    end if;

    select edition_id into v_edition
      from public.activities
     where id = p_activity_id and kind = 'presencial';

    if v_edition is null then
        raise exception 'encontro não encontrado' using errcode = 'P0002';
    end if;

    if not exists (
        select 1 from public.enrollments
         where edition_id = v_edition and mentee_id = auth.uid() and status = 'active'
    ) then
        raise exception 'matrícula não está ativa' using errcode = '42501';
    end if;

    if not exists (
        select 1 from public.attendance
         where activity_id = p_activity_id and mentee_id = auth.uid() and status = 'presente'
    ) then
        raise exception 'presença não confirmada' using errcode = 'RF001';
    end if;

    insert into public.reflections (mentee_id, edition_id, activity_id, rating, content)
    values (auth.uid(), v_edition, p_activity_id, p_rating, v_content)
    on conflict (mentee_id, activity_id) where activity_id is not null
    do update set rating = excluded.rating, content = excluded.content
    returning id into v_id;

    return v_id;
end;
$$;


-- rates the trail of the active enrollment, once every remote activity is finished
-- errors: 22023 invalid rating, 42501 no active enrollment, RF002 trail not finished, RF003 empty text
create or replace function public.save_trail_reflection(
    p_rating smallint,
    p_content text
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
    v_edition uuid;
    v_content text := nullif(regexp_replace(p_content, '^\s+|\s+$', '', 'g'), '');
    v_id      uuid;
begin
    if auth.uid() is null then
        raise exception 'não autenticada' using errcode = '42501';
    end if;

    if p_rating is null or p_rating not between 1 and 5 then
        raise exception 'a nota vai de 1 a 5' using errcode = '22023';
    end if;

    select edition_id into v_edition
      from public.enrollments
     where mentee_id = auth.uid() and status = 'active'
     order by enrolled_at desc
     limit 1;

    if v_edition is null then
        raise exception 'sem matrícula ativa' using errcode = '42501';
    end if;

    -- same rule as the trail screen: in-person events don't count
    if not exists (
        select 1 from public.activities where edition_id = v_edition and kind = 'remota'
    ) or exists (
        select 1 from public.activities a
         where a.edition_id = v_edition and a.kind = 'remota'
           and not exists (
               select 1 from public.attempts t
                where t.activity_id = a.id and t.mentee_id = auth.uid() and t.finished_at is not null
           )
    ) then
        raise exception 'a trilha ainda não foi concluída' using errcode = 'RF002';
    end if;

    if v_content is null then
        raise exception 'o texto é obrigatório' using errcode = 'RF003';
    end if;

    insert into public.reflections (mentee_id, edition_id, activity_id, rating, content)
    values (auth.uid(), v_edition, null, p_rating, v_content)
    on conflict (mentee_id, edition_id) where activity_id is null
    do update set rating = excluded.rating, content = excluded.content
    returning id into v_id;

    return v_id;
end;
$$;


revoke execute on function
    public.save_event_reflection(uuid, smallint, text), public.save_trail_reflection(smallint, text)
    from public, anon;

grant execute on function
    public.save_event_reflection(uuid, smallint, text), public.save_trail_reflection(smallint, text)
    to authenticated;


comment on table public.reflections is 'Mentee reflections: one per attended event (activity_id) and one per trail (activity_id null). Written only through RPCs';
comment on column public.reflections.activity_id is 'In-person event being rated; null in the trail reflection';
comment on column public.reflections.rating is 'Rating of the event or of the trail, from 1 to 5';
comment on column public.reflections.content is 'Optional in the event reflection, required in the trail one';