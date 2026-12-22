---
description: Head-to-head SEO comparison between client and a competitor
argument-hint: "[client-domain-or-name] [competitor-domain]"
---

# Competitor Compare

Compares two sites on technical SEO, content, keywords, AI visibility and brand signals. Follow [evidence sources](../references/provider-routing.md) and [search guidance](../references/search-guidance.md).

1. Load client context from `.seo/`. If no client matches, treat the first argument as the client domain and run standalone
2. The second argument is always the competitor domain
3. Run modules A–E, in parallel where possible
4. Show a side-by-side scorecard with prioritized actions

## Comparison Modules

### A. Technical SEO Head-to-Head
```bash
# Scrape both homepages. rawHtml keeps head tags and JSON-LD
firecrawl scrape "{client-domain}" --format markdown,rawHtml,links --json -o .seo/clients/{slug}/competitors/.firecrawl/compare-client-home.json
firecrawl scrape "{competitor-domain}" --format markdown,rawHtml,links --json -o .seo/clients/{slug}/competitors/.firecrawl/compare-comp-home.json

# Check HTTP headers for both
curl -sI "{client-domain}"
curl -sI "{competitor-domain}"

# Discover URLs on both sites
firecrawl map "{client-domain}" -o .seo/clients/{slug}/competitors/.firecrawl/compare-client-urls.txt
firecrawl map "{competitor-domain}" -o .seo/clients/{slug}/competitors/.firecrawl/compare-comp-urls.txt
```

| Technical factor | Client | Competitor | Ahead |
|------------------|--------|------------|-------|
| HTTPS + HSTS | ✓/✗ | ✓/✗ | — |
| XML sitemap present | ✓/✗ | ✓/✗ | — |
| Robots.txt allows search crawlers | ✓/✗ | ✓/✗ | — |
| Main content in the initial HTML | ✓/✗ | ✓/✗ | — |
| Structured data types on homepage | list | list | — |
| Organization sameAs | ✓/✗ | ✓/✗ | — |
| OG / Twitter meta | ✓/✗ | ✓/✗ | — |
| Core Web Vitals | measured value or unmeasured | measured value or unmeasured | — |
| Discovered URLs | count | count | — |
| Blog / content section | ✓/✗ | ✓/✗ | — |

`firecrawl map` counts discovered URLs. It does not count indexed pages.

### B. Content Comparison
For the top 5 shared topics, find and read the page that serves each topic on both sites:

```bash
firecrawl search "{shared-topic-1} site:{client-domain}" --limit 3 -o .seo/clients/{slug}/competitors/.firecrawl/compare-client-topic1.json --json
firecrawl search "{shared-topic-1} site:{competitor-domain}" --limit 3 -o .seo/clients/{slug}/competitors/.firecrawl/compare-comp-topic1.json --json
```

| Topic | Client page | Competitor page | What theirs adds | What ours adds | First-hand evidence | Better for the reader |
|-------|-------------|-----------------|------------------|----------------|---------------------|-----------------------|
| topic 1 | /page-1 | /comp-page | Price table, 2 worked examples | Local permit steps | Theirs: own test data | Competitor |
| topic 2 | missing | /comp-page | Full answer | — | None | Competitor |

Judge the reader's task, the evidence and the accuracy. Do not score length.

### C. Keyword Coverage Comparison
Compare 20-30 target keywords with observed positions for both domains. Use DataForSEO Google results or a rank export with the same market, language, device and date. Search Console covers only the client. The search below finds candidate pages, and its order is not a Google rank:

```bash
firecrawl search "{keyword}" --limit 10 -o .seo/clients/{slug}/competitors/.firecrawl/compare-serp-{kw-slug}.json --json
```

Report how many keywords were measured, then:
- **Client in the top 10**: count
- **Competitor in the top 10**: count
- **Both in the top 10**: count (contested)
- **Only the competitor**: count (gap keywords)
- **Only the client**: count (moat keywords)

List the top 5 gap keywords by buyer fit. Without observed positions, list candidate gaps from page coverage and mark rank unmeasured.

### D. AI Visibility Comparison
Use matching `prompt-tracker` records, or observed Google AI Overviews, for the same prompts and market. Ordinary web results are not AI visibility evidence.

| Prompt | Surface and date | Sources known? | Client cited? | Competitor cited? |
|--------|------------------|----------------|---------------|-------------------|
| prompt 1 | Google AI Overview, {date} | Yes | No | Yes |
| prompt 2 | ChatGPT, {date} | Unknown | — | — |

Report "cited in X of Y completed samples with known sources" for each domain and surface. If no samples exist, mark this module unmeasured and offer to set up `prompt-tracker`.

### E. Brand Signals Comparison
```bash
firecrawl search "\"{client-brand}\"" --limit 10 -o .seo/clients/{slug}/competitors/.firecrawl/compare-brand-client.json --json
firecrawl search "\"{competitor-brand}\"" --limit 10 -o .seo/clients/{slug}/competitors/.firecrawl/compare-brand-comp.json --json
```

Check for:
- Wikipedia or Wikidata entries
- A Knowledge Panel, only when it was observed
- Independent coverage, with links and dates
- Official social profiles

## Output Format

Score each category out of 10 from the checks that ran. Write `unmeasured` for a category without evidence, and total only the scored categories.

```
## SEO Comparison: {client-brand} vs {competitor-brand}
Date: {date}

---

### Overall Score

| Category | Client | Competitor | Gap | Evidence |
|----------|--------|------------|-----|----------|
| Technical SEO | X/10 | X/10 | ±X | {checks run} |
| Content | X/10 | X/10 | ±X | {pages read} |
| Keyword Coverage | X/10 or unmeasured | X/10 or unmeasured | ±X | {source, market, date} |
| AI Visibility | X/10 or unmeasured | X/10 or unmeasured | ±X | {samples} |
| Brand Signals | X/10 | X/10 | ±X | {sources} |
| **TOTAL (scored categories)** | **X/{max}** | **X/{max}** | ±X | |

---

### Where the Competitor Leads (Your Priorities)

1. {Finding} — {specific gap and its evidence}
   → Action: {what to do to close this gap}

### Where You Lead (Protect These)

1. {Finding} — {what you do better}
   → Action: {how to maintain it}

### Content Gaps to Close (Top 5)

1. "{topic}" — Competitor page: {url} | Reader task: {task} | What you can add: {first-hand evidence}

---

### 90-Day Action Plan

**Month 1:** {actions}
**Month 2:** {actions}
**Month 3:** {actions and the retest}
```

5. Save the full comparison to `.seo/clients/{slug}/competitors/compare-{comp-slug}-{date}.json`
6. Offer to:
   - Run `/content-brief {keyword}` for a content gap
   - Run `/audit {competitor-domain}` for a deeper technical breakdown
   - Run `/enhance-aeo` to find questions and check AI samples
