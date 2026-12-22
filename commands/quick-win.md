---
description: Scan a site for the top 10 fastest, highest-impact SEO improvements
argument-hint: "[domain or client-name]"
---

# Quick Win Scanner

Finds useful fixes that take hours, not weeks, and ranks them by effort and impact. Follow [evidence sources](../references/provider-routing.md) and [search guidance](../references/search-guidance.md).

1. Load client context from `.seo/`. If no client matches, run standalone on the provided domain
2. Run discovery scans A–F, in parallel where possible
3. Score each finding by effort (low/medium/high) × impact (low/medium/high)
4. Display the prioritized top 10

## Discovery Scans

### A. Crawl, Index and Meta Tag Quick Wins
```bash
firecrawl scrape "{domain}" --format markdown,rawHtml,links --json -o .seo/clients/{slug}/quick-win/.firecrawl/home.json
firecrawl map "{domain}" -o .seo/clients/{slug}/quick-win/.firecrawl/all-urls.txt
curl -sS --max-time 30 "{domain}/robots.txt" -o .seo/clients/{slug}/quick-win/.firecrawl/robots.txt
```

Then scrape 10-15 key pages with `rawHtml` and check for:
- **Important pages blocked or set to `noindex`** by mistake
- **Search crawlers blocked** — `Googlebot`, `OAI-SearchBot`, `Claude-SearchBot` or `PerplexityBot`, when the owner wants to appear there. Blocks on `GPTBot`, `ClaudeBot`, `CCBot` or `Google-Extended` limit model training and are often deliberate. Confirm intent first
- **Canonical tags that point to the wrong URL**
- **Missing, duplicate or vague titles** — the same title on 2+ pages, or a title that does not describe the page
- **Titles that hide the important words** — the page's topic falls outside the part a phone can show. Length alone is not a fault
- **Missing or duplicate meta descriptions** on pages that matter
- **No clear main heading**

### B. Structured Data Quick Wins
For each scraped page, read the JSON-LD blocks:

- **Invalid or misleading markup** — errors, or facts that do not match the visible page
- **Eligible pages without markup** — Product, Article, BreadcrumbList, VideoObject, Organization or LocalBusiness, when the page qualifies for a supported feature

FAQPage and HowTo markup is not a quick win. Google shows no rich result for either.

### C. Internal Linking Quick Wins
```bash
firecrawl scrape "{domain}" --format links -o .seo/clients/{slug}/quick-win/.firecrawl/home-links.json
```

Check across sampled pages:
- **Orphan candidates** — pages with no inbound link in the sample. State the coverage
- **Key pages with few internal links** — product, service or pillar pages
- **Generic anchor text** — "click here", "read more"
- **Broken internal links** — targets that return 404
- **Links that crawlers cannot follow** — navigation without `<a href>`

### D. Image Quick Wins
From scraped pages, check all `<img>` tags:
- **Informative images without alternative text**. Decorative images keep `alt=""`
- **Large JPG/PNG files** where WebP or AVIF would reduce the size
- **Missing width/height attributes** — a cause of layout shift
- **Loading** — `loading="lazy"` on the main above-the-fold image, or no lazy loading below the fold

### E. Content and Trust Quick Wins
- **Openings that do not answer the page's main question**
- **Outdated or wrong facts** on high-traffic pages
- **Missing proof** — claims without a source, example, photo or named expert
- **Missing authors** on articles where readers expect one
- **Organization `sameAs`** that omits official profiles

An `llms.txt` file is optional and has no effect on Google Search. Do not list its absence as a quick win.

### F. Local SEO Quick Wins (if local business)
```bash
firecrawl search "{business_name} {city}" --limit 10 -o .seo/clients/{slug}/quick-win/.firecrawl/local-serps.json --json
```
- **Wrong Business Profile details** — hours, phone, categories or services
- **Business Profile posts** — no post in 30+ days, from client data
- **Missing from relevant local directories** that customers use
- **Unanswered reviews** older than 48 hours
- **Conflicting name, address or phone** across listings

## Scoring Matrix

| Impact | Effort | Priority Score | Priority Label |
|--------|--------|---------------|----------------|
| High | Low | 9 | P0 — Do immediately |
| High | Medium | 7 | P1 — This week |
| High | High | 5 | P2 — Plan for it |
| Medium | Low | 6 | P1 — This week |
| Medium | Medium | 4 | P2 — Plan for it |
| Medium | High | 2 | P3 — Backlog |
| Low | Low | 3 | P3 — Backlog |
| Low | Medium | 1 | P4 — Skip |
| Low | High | 0 | P4 — Skip |

Rate impact from the affected pages and their measured traffic or conversions. If you have no traffic data, say so and rate from the page's role.

**Default effort ratings:**
- Remove an accidental block or `noindex` → Low effort
- Rewrite a title or meta description → Low effort (5-10 min per page)
- Fix invalid structured data → Low effort (15-30 min per template, use `/schema`)
- Add alternative text to images → Low effort (15-30 min)
- Fix a broken internal link → Low effort (5 min per link)
- Add internal links to an orphan page → Medium effort (20 min per page)
- Rewrite an opening so it answers the main question → Medium effort (30-60 min per page)
- Add first-hand evidence to a weak page → High effort (hours per page)

## Output Format

```
## Quick Wins for {domain} — {date}

Checked {pages} pages. Found {count} improvements. Top 10 by impact and effort:

### P0 — Do Today (High Impact, Low Effort)

1. **Remove noindex from 2 service pages**
   Impact: The pages cannot appear in Google Search or its AI features now
   Effort: 10 min | Pages: {list URLs}
   Evidence: `noindex` in the raw HTML on {date}

### P1 — This Week

2. **Rewrite 8 duplicate titles**
   Impact: Searchers can tell the pages apart
   Effort: 5 min each | Pages: {list URLs}

3. **Correct Product markup on the store template**
   Impact: Eligibility for product results
   Effort: 30 min one-time | Use `/schema {product-url}`

### P2 — Plan This Sprint

4. **Add internal links to 4 orphan candidates**
   Impact: Readers and crawlers can reach the pages
   Effort: 20 min per page | Pages: {list}

{... continue to 10 items ...}

---

**Total estimated fix time:** {sum} hours
**Highest-value single action:** {top item}
**Not checked:** {missing access or data}

Offer to:
- Run `/schema {url}` for pages with structured data problems
- Run `/score-page {url}` for a full on-page score
- Draft titles and meta descriptions for the listed pages
```

5. Save findings to `.seo/clients/{slug}/quick-win/quick-wins-{date}.json`
