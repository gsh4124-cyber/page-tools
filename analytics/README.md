# Search landing pages and AI referral counts

Match the visible heading and snippet to the question. Keep the tool available first, then provide a worked comparison and a contextual link. Use Search Console query and page reports to compare impressions, clicks and CTR over equal completed periods. Exclude the deployment day. Ranking, snippets and citations remain up to each search provider.

| Site | Entry question | What to inspect |
| --- | --- | --- |
| Random Ppobgi | 순서 뽑기, 랜덤 팀 나누기 | Fixed presenter, team size vs team count, odds with and without replacement |
| DEVICE CHECKUP | 터치 테스트, 불량화소 테스트 | Missing touch positions vs multiple contacts, screen vs captured image |
| Bible Reader | 위로 성경 구절, Bible Louis Segond en ligne, Библия Синодальный перевод | Related passages, reference examples and direct links to the corresponding translation |
| 계산모아 | 84제곱미터 몇평, 에어컨 전기세 | Private vs supply area, before/after bills and explicit assumptions |

## Counters

`tools/entry_reporting.py` includes `tools/ai-entry.js` before asset fingerprinting. Keep the same counter at the end of Calculatormoa's `common.js` and bump its cache version when changing it. Run `node --test analytics/ai-entry.test.cjs` here. The SQL and function source in this directory document the deployed server components. The existing Bible counter remains on the default route. Do not replay the migration or send synthetic entries to production.

The browser recognizes six HTTPS service domains and their subdomains. It accepts an allowlisted utm_source only when the referrer is absent. No identity, path, prompt or raw referrer goes into the aggregate table. GPC, QA, obvious automation, history navigation and reloads are skipped. Browser tests must also use the protected context described in AGENTS.md.

Use the private project SQL editor with authorized read access. Last 28 completed days in Korea:

```sql
select entry_day, product, source, sum(entries) as arrivals
from public.page_ai_entries_daily
where entry_day >= (now() at time zone 'Asia/Seoul')::date - 28
  and entry_day < (now() at time zone 'Asia/Seoul')::date
group by entry_day, product, source
order by entry_day desc, product, source;
```

Counts represent recognized arrivals, not unique people, citations or crawler visits. An untagged app, concealed referrer, blocker or Google AI Overview may be invisible here. Tags and headers can be spoofed. Compare trends with the separate service counters. Keep raw reports and credentials private.
