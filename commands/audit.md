---
description: Run a full technical SEO audit on a website with prioritized fix list
argument-hint: "[url]"
---

# Technical SEO Audit

Follow [evidence sources](../references/provider-routing.md) when choosing DataForSEO, Firecrawl and client data. Apply [search guidance](../references/search-guidance.md) to every recommendation.

1. Load client context from `.seo/`. If the URL doesn't match any client, offer to run `/new-client` first or run a standalone audit
2. Run the full audit workflow from the seo-technical-audit skill, executing these in parallel where possible:
   - URL discovery with `firecrawl map`
   - Robots.txt and sitemap validation, including which search and AI crawlers are allowed. Report the effect of each block from the search guidance, and confirm the owner's intent before calling it a fault
   - HTTP headers check on homepage + 5 key pages
   - Meta tags audit on 10-20 pages
   - Schema markup validation
   - Internal linking analysis
   - Core Web Vitals (if API key available)
   - Image optimization check
   - Mobile friendliness check
   - JavaScript rendering check when the initial HTML lacks the main content
3. Add scoped search evidence for priority queries if it is available, and compile results into a scored report (0-100 overall, per-category breakdown)
4. Save full audit to `.seo/clients/{slug}/technical/audit-{date}.json`
5. Display: overall score, category scores, top 10 priority fixes ranked by impact/effort ratio

## Evidence and handoff

With Search Console access, check manual actions, indexing and the Search generative AI control. Note an `llms.txt` file if one exists, without scoring it. Cross-check initial HTML and the rendered browser output for representative URLs where possible. Log index evidence from an authorized inspection result separately from crawlability, and note which UI or server surface showed the issue.
