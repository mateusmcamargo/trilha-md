-- =====================================================================
-- Practice: the mentee redoes remote activities she already finished.
-- It gives no XP or streak and creates no attempt. The answers are kept
-- only to build the mistake review: an item leaves it when her latest
-- answer (trail or practice) is right.
-- =====================================================================


create table public.practice_answers (
    id          uuid primary key default gen_random_uuid(),
    mentee_id   uuid not null references public.profiles (id) on delete cascade,
    item_id     uuid not null references public.activity_items (id) on delete cascade,
    answer      jsonb not null,
    is_correct  boolean not null,
    answered_at timestamptz not null default now()
);

create index practice_answers_mentee_item_idx
    on public.practice_answers (mentee_id, item_id, answered_at desc);

comment on table public.practice_answers is 'Respostas da prática: sem XP. Só check_practice_answer escreve';

-- only the rpc writes
revoke all on public.practice_answers from anon;
revoke insert, update, delete, truncate, references, trigger on public.practice_answers from authenticated;

alter table public.practice_answers enable row level security;

-- no screen shows it to mentors
create policy practice_answers_select on public.practice_answers
    for select to authenticated
    using (mentee_id = (select auth.uid()));


-- corrects an item in practice; only for a remote activity she already finished,
-- so practice never reveals the answers before the first attempt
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
         where i.id = p_item_id
           and a.kind = 'remota'
           and public.is_enrolled_in_activity(a.id)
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