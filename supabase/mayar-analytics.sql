create table if not exists public.mayar_analytics_events (
 id bigint generated always as identity primary key,
 created_at timestamptz not null default now(),
 event_type text not null check(event_type in ('visit','product_view','performance')),
 visitor_id text not null, ip_hash text not null, device_type text, page_path text,
 product_id text, product_name text, duration_ms integer, load_ms integer, referrer text
);
create index if not exists mayar_analytics_created_idx on public.mayar_analytics_events(created_at desc);
create index if not exists mayar_analytics_product_idx on public.mayar_analytics_events(product_id,created_at desc);
create index if not exists mayar_analytics_visitor_idx on public.mayar_analytics_events(visitor_id,created_at desc);
alter table public.mayar_analytics_events enable row level security;
revoke all on public.mayar_analytics_events from anon,authenticated;
grant all on public.mayar_analytics_events to service_role;