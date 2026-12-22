---
description: Find pages on the same site competing for the same keywords with fix recommendations
argument-hint: "[client-name]"
---

# Cannibalization Detection

Follow [evidence sources](../references/provider-routing.md) when choosing DataForSEO, Firecrawl and client data.

1. Load client context and URL list from `.seo/clients/{slug}/technical/sitemap-urls.txt`
2. If no URL list exists, save `firecrawl map "{domain}"` output to `.seo/clients/{slug}/technical/sitemap-urls.txt`, or use a provided URL export.
3. Scrape title tags and H1s from all key pages (service pages, blog posts, landing pages)
4. Group pages by similar title keywords — pages sharing the same primary keyword target are candidates
5. For each candidate group, confirm that its URLs target the same intent and check observed Google results or query-by-URL Search Console data. Use matching DataForSEO SERP evidence if available. Firecrawl can identify additional candidates. If the user has rows that hold both query and page, run `landing-pages` as [Search Console exports](../references/search-console.md) describes, and add the queries that it finds to the candidates.
6. For each confirmed cannibalization case, recommend one of:
   - **Merge**: the pages serve the same intent and consolidation has evidence-backed benefit. Preserve useful content, inbound paths and a redirect/retest plan.
   - **Differentiate**: pages serve different intents — adjust titles/content to target distinct keywords
   - **Canonical**: the pages are materially duplicate and one should be the preferred version
7. Save results to `.seo/clients/{slug}/content/cannibalization.json`
8. Display: list of cannibalized keyword groups, affected URLs, recommended action for each

## Evidence and handoff

Use matching DataForSEO SERP or Search Console export when present. Co-ranking is an observation. Confirm conflict with shared intent and URL-by-query history when possible. Recommend a canonical only for materially duplicate content and include a retest for any merge or redirect.
