-- Anime Rivals — restaura o preenchimento automático de user_id
--
-- O schema original tinha `user_id ... default auth.uid()` nas tabelas em que
-- o usuário grava. A recriação em 0001 perdeu esse default, e inserts que não
-- enviam user_id passaram a falhar (opiniões e Top 10 não salvavam).
-- O app agora envia user_id explicitamente; este default deixa o banco igual
-- ao original e protege qualquer insert que não envie o campo.
-- As policies de RLS continuam exigindo auth.uid() = user_id.

alter table public.hot_takes          alter column user_id set default auth.uid();
alter table public.blind_rankings     alter column user_id set default auth.uid();
alter table public.hot_take_reactions alter column user_id set default auth.uid();

-- Também volta o que o schema original tinha e a recriação perdeu:
-- perfil apagado junto com a conta e índices das consultas "minhas".
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_user_id_fkey'
  ) then
    alter table public.profiles
      add constraint profiles_user_id_fkey
      foreign key (user_id) references auth.users (id) on delete cascade;
  end if;
end $$;

create index if not exists hot_takes_user_updated_idx
  on public.hot_takes (user_id, updated_at desc);
create index if not exists hot_take_reactions_user_idx
  on public.hot_take_reactions (user_id);
