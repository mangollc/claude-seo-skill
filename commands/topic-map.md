---
description: Build a topical authority map with pillar pages and cluster content architecture
argument-hint: "[client-name] [topic]"
---

# Topical Authority Map

1. Load client context and existing keyword clusters from `.seo/clients/{slug}/keywords/clusters.json`
2. Reuse existing keyword evidence when available. Otherwise use the supplied topic and page inventory to draft a candidate map with unmeasured demand clearly marked.
3. For the topic, identify the existing or proposed pillar page and what the reader needs it to answer.
4. Map distinct supporting articles from the keyword clusters. Plan one page for each distinct reader task, and put wording variants on the same page. Many near-identical pages can break Google's scaled content policy ([search guidance](../references/search-guidance.md)). Use 8–15 as a planning example, and let evidenced intent gaps determine the actual number.
5. For each cluster article, define: title, target keyword, URL slug, content type, and status (exists or gap)
6. Map internal linking: each cluster links to pillar, pillar links to all clusters, related clusters interlink
7. Check which pages already exist on the client's site by cross-referencing with `.seo/clients/{slug}/technical/sitemap-urls.txt`
8. Save topic map to `.seo/clients/{slug}/keywords/topic-map.json`
9. Display: pillar page definition, list of cluster articles with gap/exists status, internal link map, content priority order

## Evidence and handoff

Use [evidence sources](../references/provider-routing.md). For each proposed page also capture intent, existing URL overlap, buyer evidence, the recommended page format and a measurable outcome. Use DataForSEO estimates or actual results where available, with source and scope.
