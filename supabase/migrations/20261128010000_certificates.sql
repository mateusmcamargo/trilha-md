-- =====================================================================
-- Certificates, written only through RPCs:
--   the mentee requests it  -> pending_signature
--   her mentor signs it     -> signed, and the enrollment becomes completed
-- Anyone with the code can read a signed one (get_certificate).
-- =====================================================================


-- trail finished: the edition has remote activities and she finished every one of them
-- (in-person events don't count, same rule as the trail screen)
create or replace function public.has_completed_trail(p_mentee_id uuid, p_edition_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
    select exists (
        select 1 from public.activities where edition_id = p_edition_id and kind = 'remota'
    ) and not exists (
        select 1 from public.activities a
         where a.edition_id = p_edition_id and a.kind = 'remota'
           and not exists (
               select 1 from public.attempts t
                where t.activity_id = a.id and t.mentee_id = p_mentee_id and t.finished_at is not null
           )
    );
$$;

-- only for the RPCs: otherwise anyone could check someone else's progress
revoke execute on function public.has_completed_trail(uuid, uuid) from public, anon, authenticated;


-- same as in the reflections migration, now using the helper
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

    if not public.has_completed_trail(auth.uid(), v_edition) then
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


-- writing goes through the RPCs below
drop policy if exists "certificates_insert_mentor" on public.certificates;

revoke insert, update, delete on public.certificates from authenticated;


-- the mentee asks for the certificate of her active trail; returns its code
-- errors: 42501 no active enrollment, CT001 trail not finished, CT002 no trail reflection, CT003 no mentor
create or replace function public.request_certificate()
returns text
language plpgsql security definer set search_path = ''
as $$
declare
    v_edition uuid;
    v_mentor  uuid;
    -- 12 random hex digits (48 bits), as XXXX-XXXX-XXXX
    v_random  text := upper(replace(gen_random_uuid()::text, '-', ''));
    v_code    text;
begin
    if auth.uid() is null then
        raise exception 'não autenticada' using errcode = '42501';
    end if;

    select edition_id, mentor_id into v_edition, v_mentor
      from public.enrollments
     where mentee_id = auth.uid() and status = 'active'
     order by enrolled_at desc
     limit 1;

    if v_edition is null then
        raise exception 'sem matrícula ativa' using errcode = '42501';
    end if;

    if not public.has_completed_trail(auth.uid(), v_edition) then
        raise exception 'a trilha ainda não foi concluída' using errcode = 'CT001';
    end if;

    if not exists (
        select 1 from public.reflections
         where mentee_id = auth.uid() and edition_id = v_edition and activity_id is null
    ) then
        raise exception 'falta a reflexão da trilha' using errcode = 'CT002';
    end if;

    if v_mentor is null then
        raise exception 'matrícula sem mentora' using errcode = 'CT003';
    end if;

    -- asking again keeps the code; a pending request follows the current mentor
    insert into public.certificates as c (mentee_id, edition_id, mentor_id, certificate_code)
    values (
        auth.uid(), v_edition, v_mentor,
        substr(v_random, 1, 4) || '-' || substr(v_random, 5, 4) || '-' || substr(v_random, 9, 4)
    )
    on conflict (mentee_id, edition_id)
    do update set mentor_id = case when c.status = 'signed' then c.mentor_id else excluded.mentor_id end
    returning c.certificate_code into v_code;

    return v_code;
end;
$$;


-- the responsible mentor signs a pending certificate; returns its code
-- errors: P0002 not found, 42501 not her mentee or enrollment not active, CT004 already signed,
--         CT001 trail not finished
create or replace function public.sign_certificate(p_certificate_id uuid)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
    v_certificate public.certificates;
    v_enrollment  public.enrollments;
begin
    if auth.uid() is null then
        raise exception 'não autenticada' using errcode = '42501';
    end if;

    select * into v_certificate
      from public.certificates
     where id = p_certificate_id
       for update;

    if not found then
        raise exception 'certificado não encontrado' using errcode = 'P0002';
    end if;

    -- the current mentor, not the one saved with the request
    select * into v_enrollment
      from public.enrollments
     where mentee_id = v_certificate.mentee_id and edition_id = v_certificate.edition_id
       and mentor_id = auth.uid()
       for update;

    if not found then
        raise exception 'apenas a mentora responsável assina' using errcode = '42501';
    end if;

    if v_certificate.status = 'signed' then
        raise exception 'certificado já assinado' using errcode = 'CT004';
    end if;

    if v_enrollment.status <> 'active' then
        raise exception 'matrícula não está ativa' using errcode = '42501';
    end if;

    if not public.has_completed_trail(v_certificate.mentee_id, v_certificate.edition_id) then
        raise exception 'a trilha ainda não foi concluída' using errcode = 'CT001';
    end if;

    update public.certificates
       set status = 'signed', signed_at = now(), mentor_id = auth.uid()
     where id = v_certificate.id;

    -- the signature is what closes the trail: enrollments only change through RPCs
    update public.enrollments
       set status = 'completed'
     where id = v_enrollment.id;

    return v_certificate.certificate_code;
end;
$$;


-- public verification: only signed certificates, only with the exact code,
-- and only what is printed on them
create or replace function public.get_certificate(p_code text)
returns table (
    mentee_name      text,
    edition_name     text,
    edition_subtitle text,
    mentor_name      text,
    enrolled_at      timestamptz,
    signed_at        timestamptz,
    certificate_code text
)
language sql stable security definer set search_path = ''
as $$
    select mentee.full_name, edition.name, edition.subtitle, mentor.full_name,
           enrollment.enrolled_at, c.signed_at, c.certificate_code
      from public.certificates c
      join public.profiles mentee on mentee.id = c.mentee_id
      join public.profiles mentor on mentor.id = c.mentor_id
      join public.editions edition on edition.id = c.edition_id
      join public.enrollments enrollment
        on enrollment.mentee_id = c.mentee_id and enrollment.edition_id = c.edition_id
     where c.certificate_code = upper(trim(p_code))
       and c.status = 'signed'
       and mentee.deleted_at is null;
$$;


revoke execute on function public.request_certificate(), public.sign_certificate(uuid) from public, anon;

grant execute on function public.request_certificate(), public.sign_certificate(uuid) to authenticated;

grant execute on function public.get_certificate(text) to anon, authenticated;


comment on table public.certificates is 'Certificate of a trail. Requested by the mentee and signed by her responsible mentor, only through RPCs';
comment on column public.certificates.mentor_id is 'Mentor who signed it; before that, the mentor who is going to sign';
comment on column public.certificates.file_url is 'Unused: the certificate is the /certificate/[code] page';