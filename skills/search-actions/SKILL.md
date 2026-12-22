---
name: search-actions
description: Diagnose content decay, low CTR, internal link gaps, query and landing conflicts, and SEO changes. Draft refresh and consolidation plans with verification.
argument-hint: "[client-slug] [decay|ctr|links|merge|change] [scope]"
disable-model-invocation: true
---

# Search actions

Follow [evidence sources](../../references/provider-routing.md) for client resolution, provider selection and local output. Apply the traffic drop, core update and measurement rules in [search guidance](../../references/search-guidance.md). Honor the requested action or format, completing the relevant steps below.

Use the page and query inventory, crawl observations and, where available, authorized Search Console data. Compare like-for-like windows by market, device and search type. Note indexing events, releases and unusual demand. When the user has Search Console exports, run the helper in [Search Console exports](../../references/search-console.md) and report its numbers with their limits.

| Request | Evidence and deliverable |
| --- | --- |
| Decay | Compare clicks, impressions, position and CTR by URL and query across comparable periods. With exports, run `compare` and work on the largest drops. Check the Search Status Dashboard for updates first, then test seasonality and search feature shifts. Draft targeted corrections and preserve useful facts and links. |
| CTR | Identify high-impression pages with weak CTR at similar positions. With an export, run `low-ctr`. Read the generative AI performance report separately, because its CTR is not comparable with normal results. Review intent, title, description, results context and device. Draft concise variants and one measurement window. |
| Internal links | Find relevant inbound source pages, orphaned priority URLs and conflicts. With an export, run `positions` to find queries just below the top results, and check the links to their pages first. Return source and target URLs, anchor, placement and why it helps. Verify rendered links and target status. |
| Merge | Investigate URL/query overlap with intent, clicks, backlinks, internal links and canonical history. With rows that hold both query and page, run `landing-pages`. Identify survivor, content migration, redirect, sitemap and links. Include rollback and a live retest. |
| Change | For a domain move, include the Change of Address step from the search guidance. Record publish date, URL, measurement baseline, period, traffic and conversion signals, concurrent changes and unresolved attribution. With exports from before and after the change, run `compare`. Compare archived AI samples only with like-for-like capture settings. |

Save the evidence, proposed changes and retest plan under `review/`. Draft redirects and content transactions for review. Obtain a separately requested publication action before making external edits.
