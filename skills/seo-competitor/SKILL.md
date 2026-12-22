---
name: seo-competitor
description: |
  Competitive SEO intelligence: competitor discovery and profiling, content strategy reverse
  engineering, SERP share analysis, technical comparison, backlink profile comparison, AI
  visibility comparison, and ongoing competitor monitoring workflows.

  USE FOR:
  - "competitor analysis", "competitor research", "who are my SEO competitors"
  - "competitor comparison", "compare my site to competitor"
  - "what keywords do competitors rank for", "competitor keyword gaps"
  - "competitor content strategy", "what content does competitor publish"
  - "competitor backlinks", "who links to my competitor"
  - "SERP share", "competitor ranking overlap", "keyword gap"
  - "monitor competitors", "competitor tracking", "competitive intelligence"
  - "competitor schema", "competitor technical SEO"
  - "who wins AI search", "competitor AEO comparison"

  Uses Firecrawl to research competitor sites and content, with observed ranks and AI samples where available.
  Multi-client: stores results in .seo/clients/{client}/competitors/
---

# Competitive SEO Intelligence

Load client context first. See seo-keywords [rules/client-setup.md](../seo-keywords/rules/client-setup.md).

Use [evidence sources](../../references/provider-routing.md) for ranks, traffic, links and AI answers, and [search guidance](../../references/search-guidance.md) for every recommendation. Firecrawl search finds candidate pages. Its order is not a Google rank. Mark a value `unmeasured` when no source supplies it.

## File Organization

```
competitors/
├── profiles/
│   └── {competitor-slug}.json         # Per-competitor deep profile
├── serp-share-{date}.json             # SERP overlap and share analysis
├── content-matrix-{date}.json         # Topic coverage comparison
├── technical-comparison.json          # Technical SEO head-to-head
├── ai-visibility-comparison.json      # AI search presence comparison
├── monitoring-log.json                # Ongoing change tracking
└── .firecrawl/
    ├── comp-urls-{slug}.txt           # Competitor URL maps
    ├── comp-page-{slug}.json          # Competitor page scrapes
    └── serp-{keyword-slug}.json       # SERP analysis per keyword
```

## Step 1: Competitor Discovery

If competitors aren't in the client config, discover them:

```bash
# Find candidate competitors for core keywords
firecrawl search "{primary-keyword}" --limit 10 -o .seo/clients/{slug}/competitors/.firecrawl/serp-main.json --json
firecrawl search "best {service/product-category}" --limit 10 -o .seo/clients/{slug}/competitors/.firecrawl/serp-best.json --json
firecrawl search "{service/product-category} alternatives" --limit 10 -o .seo/clients/{slug}/competitors/.firecrawl/serp-alt.json --json
```

Identify the 3-5 domains that appear repeatedly. Confirm them against observed Google results when you have them, and with the client.

**Distinguish:**
- **Direct competitors**: same product/service, same audience
- **SERP competitors**: appear for the same keywords, different business model
- **Aspirational competitors**: where you want to be in 12 months

## Step 2: Competitor Deep Profile

For each competitor, build a full profile:

```bash
# Map all their pages
firecrawl map "{competitor-domain}" -o .seo/clients/{slug}/competitors/.firecrawl/comp-urls-{comp-slug}.txt

# Scrape homepage and key pages
firecrawl scrape "{competitor-domain}" --format markdown,rawHtml,links --json -o .seo/clients/{slug}/competitors/.firecrawl/comp-home-{comp-slug}.json
firecrawl scrape "{competitor-domain}/blog" --format markdown,links --json -o .seo/clients/{slug}/competitors/.firecrawl/comp-blog-{comp-slug}.json

# Research their brand signals
firecrawl search "\"{competitor-name}\"" --limit 20 -o .seo/clients/{slug}/competitors/.firecrawl/comp-brand-{comp-slug}.json --json
```

### Profile Output Format

```json
{
  "competitor": "Competitor Name",
  "domain": "competitor.com",
  "business_type": "saas|local|ecommerce|media",
  "founded_estimate": "2015-2020",
  "discovered_urls": 0,
  "content_strategy": {
    "blog_exists": true,
    "estimated_posts": 0,
    "post_frequency": "weekly|bi-weekly|monthly",
    "first_hand_evidence": ["own data", "case studies", "named experts"],
    "content_types": ["how-to", "comparison", "listicle", "case-study"],
    "top_topics": []
  },
  "technical_profile": {
    "core_web_vitals": "measured values with source, or unmeasured",
    "schema_types_used": [],
    "content_in_initial_html": true,
    "mobile_friendly": true,
    "https": true
  },
  "seo_strengths": [],
  "seo_weaknesses": [],
  "estimated_monthly_organic_traffic": "provider estimate with source and date, or unmeasured"
}
```

## Step 3: Content Strategy Reverse Engineering

Understand which content types and topics competitors invest in:

```bash
# Get all content pages
firecrawl map "{competitor-domain}" --search "blog OR article OR guide OR how-to" -o .seo/clients/{slug}/competitors/.firecrawl/comp-content-{comp-slug}.txt

# Scrape a sample of their main content
firecrawl scrape "{content-url-1}" --format markdown,rawHtml --json -o .seo/clients/{slug}/competitors/.firecrawl/comp-page1-{comp-slug}.json
firecrawl scrape "{content-url-2}" --format markdown,rawHtml --json -o .seo/clients/{slug}/competitors/.firecrawl/comp-page2-{comp-slug}.json
# Repeat for 5-10 pages
```

**Analyze each sampled page:**

| Attribute | What to Extract |
|-----------|----------------|
| Topic cluster | Which topic group does this serve? |
| Content type | How-to, comparison, listicle, case study, tool/calculator |
| First-hand evidence | Own data, tests, photos, case studies, named experts |
| Heading structure | What H2s do they use? (= their content sections) |
| Structured data | Article, Product, VideoObject, etc. |
| Reader questions | Which questions do they answer well? Which do they leave open? |
| CTA type | Lead gen, free trial, contact, download |
| Internal linking pattern | What do they link to? (pillar, product pages, etc.) |

**Identify patterns:**
- Which content types drive the most pages? (Their bet on content format)
- What topics are they heavily invested in? (Their authority claims)
- Where do they show real experience, and where do they only repeat common knowledge?
- Which supported rich results do they qualify for?
- What gaps exist — topics competitors don't cover at all?

Use this to find what the client can add. Do not copy a competitor's page plan, and do not produce many similar pages to match their count. Google treats that as scaled content abuse.

## Step 4: SERP Share Analysis

Compare who ranks for your target keywords. Use DataForSEO Google results or a rank export with one market, language, device and date. The searches below find candidates only:

```bash
# Find candidate domains for each target keyword
firecrawl search "{keyword-1}" --limit 10 -o .seo/clients/{slug}/competitors/.firecrawl/serp-kw1.json --json
firecrawl search "{keyword-2}" --limit 10 -o .seo/clients/{slug}/competitors/.firecrawl/serp-kw2.json --json
# Repeat for all target keywords (20-30)
```

### SERP Share Matrix

| Keyword | Client | Competitor A | Competitor B | Competitor C |
|---------|--------|-------------|-------------|-------------|
| kw1 | Pos 5 | Pos 1 | Pos 3 | N/A |
| kw2 | N/A | Pos 2 | N/A | Pos 4 |
| kw3 | Pos 8 | N/A | Pos 1 | Pos 6 |

**Calculate from measured keywords only, and state how many were measured:**
- **Client SERP coverage**: % of measured keywords where client appears in top 10
- **Competitor SERP coverage**: same metric per competitor
- **Contested keywords**: keywords where client and competitor both rank (battleground)
- **Competitor exclusive**: keywords where competitor ranks but client doesn't (gap)
- **Client exclusive**: keywords where client ranks but competitor doesn't (moat)

## Step 5: Content Gap Matrix

Map topic coverage across client + competitors:

| Topic | Client | Comp A | Comp B | Priority |
|-------|--------|--------|--------|----------|
| Topic cluster 1 | ✓ pillar | ✓ pillar | ✓ weak | Low — already covered |
| Topic cluster 2 | ✗ missing | ✓ strong | ✓ strong | High — 2 competitors own this |
| Topic cluster 3 | ✓ cluster | ✗ missing | ✗ missing | Low — we're ahead |
| Topic cluster 4 | ✗ missing | ✗ missing | ✓ new | Medium — emerging topic |

**Priority rules:**
- **High**: buyers need the topic, 2+ competitors cover it well, client missing → plan it first
- **Medium**: 1 competitor has coverage, client missing → watch and plan
- **Low**: client already covered or no competitor covered → monitor
- **Opportunity**: client covered, competitors missing → double down to widen moat

## Step 6: Technical SEO Comparison

Scrape both sites and compare technical signals:

```bash
# Scrape homepage HTML for both
firecrawl scrape "{client-domain}" --format rawHtml -o .seo/clients/{slug}/competitors/.firecrawl/client-home.html
firecrawl scrape "{competitor-domain}" --format rawHtml -o .seo/clients/{slug}/competitors/.firecrawl/comp-home-{comp-slug}.html

# Check HTTP headers
curl -sI "{client-domain}"
curl -sI "{competitor-domain}"
```

| Technical Signal | Client | Competitor |
|-----------------|--------|-----------|
| HTTPS | ✓/✗ | ✓/✗ |
| Structured data types | list | list |
| Main content in initial HTML | ✓/✗ | ✓/✗ |
| Organization sameAs | ✓/✗ | ✓/✗ |
| OG / Twitter Card | ✓/✗ | ✓/✗ |
| Core Web Vitals | value or unmeasured | value or unmeasured |
| Mobile viewport | ✓/✗ | ✓/✗ |
| robots.txt | present/missing | present/missing |
| XML sitemap | present/missing | present/missing |

Flag any technical area where competitor is significantly ahead.

## Step 7: AI Visibility Comparison

Use [Prompt Tracker](../prompt-tracker/SKILL.md) records or observed Google AI Overviews for the same prompts, market and period. Ordinary Firecrawl results do not show whether an AI answer appeared or what it cited.

### AI Visibility Scorecard

| Prompt | Surface and date | Sources known? | Client Cited | Comp A Cited | Comp B Cited |
|--------|------------------|----------------|--------------|--------------|--------------|
| prompt 1 | Google AI Overview, {date} | Yes | No | Yes | No |
| prompt 2 | Perplexity, {date} | Yes | Yes | Yes | No |
| prompt 3 | ChatGPT, {date} | Unknown | — | — | — |

**AI visibility rate** = samples that cite the domain / completed samples with known sources. Print both numbers, by surface. A small sample does not show a trend.

If a competitor is cited more often, read its cited pages and compare:
- Do they answer the question more clearly?
- Do they contain data, tests or experience that the client's page lacks?
- Are their facts newer or easier to verify?
- Can search crawlers reach the client's page at all?

Treat each difference as a hypothesis to test with a later sample.

## Step 8: Backlink Comparison

Compare link sources. DataForSEO Backlinks Summary or a link export gives totals. The searches below find pages that mention each brand:

```bash
# Find pages that mention the domain and the brand
firecrawl search "\"{competitor-domain}\" -site:{competitor-domain}" --limit 30 -o .seo/clients/{slug}/competitors/.firecrawl/links-{comp-slug}.json --json
firecrawl search "\"{competitor-name}\"" --limit 30 -o .seo/clients/{slug}/competitors/.firecrawl/mentions-{comp-slug}.json --json
```

Open each source page and confirm that it links to the competitor. Prioritize sources whose readers would value the client's content. Skip exchanged and low-quality directory links, because they are link spam. A paid link needs `rel="sponsored"` or `rel="nofollow"`.

## Competitive Intelligence Report

Compile findings into a decision-ready report:

```json
{
  "report_date": "{date}",
  "client": "{slug}",
  "competitors_analyzed": [],
  "key_findings": {
    "serp_share": {
      "keywords_measured": 0,
      "client_coverage": null,
      "top_competitor_coverage": null,
      "gap": null
    },
    "content_gaps": [],
    "technical_advantages": [],
    "technical_disadvantages": [],
    "ai_visibility_gap": {
      "samples_with_known_sources": 0,
      "client_rate": null,
      "top_competitor_rate": null
    }
  },
  "priority_actions": [
    {
      "action": "Publish the client's own test data for {topic}",
      "reason": "Buyers ask about it and both competitor pages lack evidence",
      "effort": "medium",
      "impact": "high"
    }
  ]
}
```

## Competitor Monitoring Setup

Define what to check monthly:

**Monthly checks:**
1. Repeat the SERP share analysis for the top 20 keywords with the same source and settings — track position changes
2. Map competitor domain again — new pages = new content investments
3. Check for new schema types added to their homepage
4. Search for brand mentions — new press coverage or partnerships
5. Compare new Prompt Tracker samples with the last month

**Flag immediately if:**
- Competitor launches a new tool, calculator, or free resource
- Competitor publishes in a topic cluster you haven't covered
- A recorded AI answer now cites a competitor where it cited the client before
- Competitor earns a major backlink from an industry authority site
