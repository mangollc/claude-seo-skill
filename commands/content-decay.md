---
description: Detect stale or declining content that needs refreshing with priority ranking
argument-hint: "[client-name]"
---

# Content Decay Detection

Follow [evidence sources](../references/provider-routing.md) when choosing DataForSEO, Firecrawl and client data. Apply the traffic drop rules in [search guidance](../references/search-guidance.md).

1. Load the client and discovered URL inventory. If the list is missing, discover URLs or use a supplied export before sampling.
2. Identify content pages by page type and visible content. URL patterns such as /blog/ or /guide/ are discovery clues, and flat or localized paths may also contain articles.
3. Scrape a sample of 15-20 content pages with firecrawl (run in parallel). If Search Console exports are available, put the pages with the largest measured drops first.
4. For each page, check decay signals:
   - Time-sensitive claims or year labels that are outdated for the page’s intent
   - "Published" or "updated" dates older than 12 months
   - Important questions or supporting evidence missing from the page
   - References to deprecated tools, old product versions, or discontinued services
   - Time-sensitive comparison labels that conflict with verified current facts
5. Compare high-priority candidates with current competitors from scoped organic results when available. For confirmed decline, attach matching Search Console date, query and landing data.
6. Rank by refresh priority: high (multiple decay signals + competitive pressure), medium (1-2 signals), low (minor freshness issues)
7. Save results to `.seo/clients/{slug}/content/content-decay.json`
8. Display prioritized refresh candidates and any measured declines, with evidence and a retest for each.

## Evidence and handoff

Check the Search Status Dashboard before you explain a decline. If a core update ran, wait a full week after it ended and compare with a week before it started. Leave pages with a small drop alone. Refresh a page's date only when its content changed substantially, and delete content only as a last resort.

If Search Console exports are available, compare like-for-like windows and include clicks, impressions, CTR and position. Run `compare` as [Search Console exports](../references/search-console.md) describes, and say how much of each drop comes from impressions, position and CTR. Keep observed loss separate from content freshness indicators. Use a scoped current SERP for competitor changes and test seasonality before recommending a rewrite.
