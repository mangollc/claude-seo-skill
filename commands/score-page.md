---
description: Score a page's on-page SEO (0-100) with actionable fixes
argument-hint: "[url] [target-keyword]"
---

# Score Page

Follow [evidence sources](../references/provider-routing.md) when choosing DataForSEO, Firecrawl and client data. The rubric follows [search guidance](../references/search-guidance.md), so it does not score length or keyword density.

1. Resolve client or standalone context and retrieve page content, raw HTML and metadata. Check the rendered page where available.
2. If no target keyword provided, infer from the page title and H1
3. Run the full on-page scoring rubric from the seo-content skill across all 10 categories:
   - Title tag (15 pts), Meta description (10 pts), H1 (10 pts), Heading hierarchy (10 pts)
   - Content depth (15 pts), Keyword usage (10 pts), Internal links (10 pts)
   - Image optimization (10 pts), URL structure (5 pts), Social meta (5 pts)
4. Compare coverage and first-hand evidence with the top 5 organic competitors for the target query where measured. Reuse scoped DataForSEO SERP evidence when available, and use Firecrawl to read competitor pages.
5. For suitable English text, calculate Flesch-Kincaid from measured words, sentences and syllables. Mark an estimate or unavailable result explicitly, and use an appropriate language-specific assessment for other languages.
6. Run E-E-A-T quick assessment
7. Save detailed score to `.seo/clients/{slug}/content/page-scores/{url-slug}-score.json`
8. Display the rubric score, evaluated and missing checks, top fixes, and measured or estimated readability. Preserve the 0–100 scale for complete coverage and identify provisional partial scores.

## Evidence and handoff

When comparing competitors, use results scoped to the target query, date, location and device when available. Keep any provider position or visibility evidence separate from the existing 100-point page rubric.
