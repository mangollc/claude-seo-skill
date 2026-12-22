---
description: Check a brand's measured visibility and readiness for Google AI Overviews, ChatGPT, Gemini, Claude, and Perplexity.
argument-hint: "[brand-name or domain] [target-queries...]"
---

# AEO Check

1. Load client context from `.seo/`. If brand/domain doesn't match a client, run as a standalone check.
2. Use the supplied queries or the client's top five target questions. Preserve exact wording for any engine observation. Ask for 3–5 queries if the user supplied neither keywords nor a site-specific source.
3. Read [evidence sources](../references/provider-routing.md) and [search guidance](../references/search-guidance.md). For each query, reuse matching archived captures from `prompt-tracker` or import directly observed answers. For Google AI Overviews, check an observed Google result or an approved DataForSEO SERP sample. Request new paid samples only under the shared provider rules.
4. Record engine, surface, query, market, date, answer/source evidence, brand mentions, client and competitor source URLs. Label what was tested and leave unavailable observations unmeasured. Use Firecrawl to research candidate pages and review any actual cited URLs.
5. Check eligibility first: the page is indexed, can show a snippet, and the site is included in Search generative AI features in Search Console. With access, add clicks, impressions and CTR from the generative AI performance report as separate aggregate evidence. Then run the existing brand authority signals and per-page AEO readiness checks. Separate site readiness and actions from visibility samples. State how many queries completed and how many have known citations on each surface.
6. Save results to `.seo/clients/{slug}/aeo/ai-overview-audit-{date}.json` as before when a client is identified. Keep the query-level evidence link and status in the output.
