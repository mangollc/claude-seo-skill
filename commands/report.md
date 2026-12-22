---
description: Generate a monthly SEO report for a client from all collected data.
argument-hint: "[client-name] [month]"
---

# Monthly Report

1. Load client context from `.seo/clients/{slug}/config.json`. If month is omitted use the current month. Read [evidence sources](../references/provider-routing.md) and [search guidance](../references/search-guidance.md).
2. Gather data from `technical/` (site issues and fixes), `keywords/` (query research and movements), `content/` (pages published, scores and gaps), `local/` (GBP/reviews), `backlinks/` (verified link changes), `aeo/` (sampled answers and source evidence), `authority/` (verified mentions and review work), `search-console/` (saved Search Console calculations), and `review/` (worklist, approvals, QA). Reuse scoped files in `.dataforseo/` when present. A missing directory is an evidence gap.
3. Filter underlying evidence to the requested month and mark the current month in progress. Exclude synthetic test data, drafts reported as published, and collection previews. Compare with the previous month's report when available. Compare metrics only across compatible scope and dates. Report AI results per engine and surface with planned, completed and known-source counts. Link retained prompt records. Include Search Console and Bing aggregate measurement separately where available. If the user has Search Console exports for the requested month and the month before, run `compare` as [Search Console exports](../references/search-console.md) describes. Months differ in length, so report its averages per day. For Google AI features, use the generative AI performance report (clicks, impressions, CTR) and the Insights query groups with their impression share. Name any core or spam update that ran in the period.
4. Use the monthly template from seo-backlinks. Present measured outcomes, supported interpretations, concrete next actions, owners, approvals and a retest date. Verify evidence links, date ranges and which changes actually shipped. Write a client-facing executive summary.
5. Save to `.seo/clients/{slug}/reports/monthly-{year}-{month}.md` as before. Display the summary, key metrics and the path to the full report.
