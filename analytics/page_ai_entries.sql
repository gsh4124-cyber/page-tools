-- Remote schema reference. Already applied as page_ai_entry_daily_totals.
create table public.page_ai_entries_daily (
  entry_day date not null,
  product text not null check (product in ('picker','bible','device','calc')),
  source text not null check (source in ('chatgpt','perplexity','claude','gemini','copilot','grok')),
  entries bigint not null check (entries > 0),
  primary key (entry_day, product, source)
);
alter table public.page_ai_entries_daily enable row level security;
revoke all on public.page_ai_entries_daily from public,anon,authenticated;
grant select,insert,update on public.page_ai_entries_daily to service_role;
create function public.count_ai_entry(p_product text, p_source text)
returns void language sql security invoker set search_path = '' as $$
  insert into public.page_ai_entries_daily as daily (entry_day, product, source, entries)
  values ((now() at time zone 'Asia/Seoul')::date,p_product,p_source,1)
  on conflict(entry_day, product, source) do update set entries=daily.entries+1;
$$;
revoke all on function public.count_ai_entry(text,text) from public,anon,authenticated;
grant execute on function public.count_ai_entry(text,text) to service_role;
