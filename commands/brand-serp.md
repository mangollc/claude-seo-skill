---
description: Analyze and optimize what appears when someone searches your brand name
argument-hint: "[brand-name]"
---

# Brand SERP Analysis

Follow [evidence sources](../references/provider-routing.md) when choosing DataForSEO, Firecrawl and client data.

1. Load client context from `.seo/`. If brand name provided doesn't match a client, run as standalone
2. Use a matching DataForSEO Google SERP for actual positions when available. Use Firecrawl to discover and read brand results and verify the source pages.
3. For each observed result or clearly labeled discovery hit, identify:
   - URL, domain, page type (homepage, social, review site, news, directory)
   - Sentiment (positive, neutral, negative)
   - Whether the client owns/controls this result
4. Check a directly observed Knowledge Panel or corresponding provider feature for identity and accuracy. Mark unavailable feature data as unmeasured.
5. Map ownership and control. Attach rank only where the scoped result supplies it, and keep Firecrawl discovery order labeled.
6. Identify negative or concerning results that need attention
7. Check competitor brand SERPs for comparison (search competitor brand names)
8. Save analysis to `.seo/clients/{slug}/aeo/brand-serp-{date}.json`
9. Display measured positions where available, type, sentiment and control, plus the source/date and prioritized improvements.

## Evidence and handoff

Use a scoped DataForSEO Google result when available. Report knowledge panel, Local Pack and actual ranks only for recorded result features. Verify ownership, business identity and review counts on the live source or approved export.
