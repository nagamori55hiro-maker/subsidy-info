insert into public.subsidy_sources (id, name, url, source_type, is_active)
values (
  '22222222-2222-2222-2222-222222222222',
  'MVP seed source',
  'https://example.com',
  'seed',
  true
)
on conflict (id) do nothing;

insert into public.subsidies (
  id,
  source_id,
  title,
  region,
  prefecture,
  city,
  target,
  summary,
  deadline,
  official_url,
  content_hash
)
values (
  '33333333-3333-3333-3333-333333333333',
  '22222222-2222-2222-2222-222222222222',
  '小規模事業者向け販路開拓補助金',
  '東京都',
  '東京都',
  '',
  '中小企業・個人事業主',
  '東京都の小規模事業者向け販路開拓支援制度です。広告費・販促費の一部が補助されます。',
  '2026-07-31',
  'https://example.com',
  encode(digest('小規模事業者向け販路開拓補助金|2026-07-31|https://example.com', 'sha256'), 'hex')
)
on conflict (content_hash) do nothing;
