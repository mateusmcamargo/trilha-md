-- =====================================================================
-- Practice only covers the trails still open to her (active or
-- completed), like the screens: a dropped enrollment no longer allows it.
-- =====================================================================


-- errors: P0002 item not available for practice
create or replace function public.check_practice_answer(p_item_id uuid, p_answer jsonb)
returns table (is_correct boolean, solution jsonb, explanation text)
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
    v_solution    jsonb;
    v_explanation text;
    v_correct     boolean;
begin
    if not exists (
        select 1
          from public.activity_items i
          join public.activities a on a.id = i.activity_id
          join public.enrollments e on e.edition_id = a.edition_id
         where i.id = p_item_id
           and a.kind = 'remota'
           and e.mentee_id = auth.uid()
           and e.status in ('active', 'completed')
           and exists (
               select 1 from public.attempts t
                where t.activity_id = a.id and t.mentee_id = auth.uid()
                  and t.finished_at is not null
           )
    ) then
        raise exception 'item indisponível para prática' using errcode = 'P0002';
    end if;

    select s.solution, s.explanation into v_solution, v_explanation
      from public.activity_item_solutions s where s.item_id = p_item_id;

    -- same rule as check_answer
    v_correct := coalesce(p_answer = v_solution, false);

    insert into public.practice_answers (mentee_id, item_id, answer, is_correct)
    values (auth.uid(), p_item_id, p_answer, v_correct);

    return query select v_correct, v_solution, v_explanation;
end;
$$;


revoke execute on function public.check_practice_answer(uuid, jsonb) from public, anon;
grant execute on function public.check_practice_answer(uuid, jsonb) to authenticated;