---
name: seo-technical-audit
description: |
  Full technical SEO site audit: crawlability, indexability, speed, mobile, schema markup
  validation with JSON-LD generation, internal linking analysis, Core Web Vitals, page speed
  optimization, crawl budget analysis, cannibalization detection, international SEO.

  USE FOR:
  - "technical SEO audit", "site audit", "SEO health check"
  - "check my site", "crawl errors", "indexing issues"
  - "schema markup", "JSON-LD", "structured data"
  - "core web vitals", "page speed", "mobile friendly"
  - "robots.txt", "sitemap", "canonical tags"
  - "internal linking", "meta tags audit"
  - "crawl budget", "thin content", "duplicate content"
  - "cannibalization", "keyword cannibalization"
  - "hreflang", "international SEO", "multilingual"
  - "page speed optimization", "render blocking"
  - "JavaScript SEO", "client-side rendering", "SPA not indexed"

  Uses firecrawl for crawling/scraping, curl for HTTP header checks.
  Multi-client: stores results in .seo/clients/{client}/technical/
---


Use [evidence sources](../../references/provider-routing.md) for optional DataForSEO fields and Firecrawl fallback. Label the scope, date and provenance of each metric. Apply [search guidance](../../references/search-guidance.md) to every recommendation.
# Technical SEO Audit

Load client context first. See seo-keywords [rules/client-setup.md](../seo-keywords/rules/client-setup.md).

## File Organization

```
technical/
├── audit-{date}.json              # Full audit results
├── sitemap-urls.txt               # All discovered URLs
├── homepage.md                    # Homepage content
├── crawl-data/                    # Raw crawl data
├── schema-markup/                 # Generated JSON-LD files
│   ├── homepage.jsonld
│   └── {page-slug}.jsonld
├── core-web-vitals-{date}.json    # CWV results
├── internal-links.json            # Link graph
├── cannibalization.json           # Cannibalization report
└── speed-audit-{date}.json        # Speed optimization report
```

## Full Audit Workflow

Run these sub-audits in parallel where possible, then compile into a single scored report.

### 1. Crawlability & URL Discovery

```bash
# Discover candidate URLs
firecrawl map {domain} -o .seo/clients/{slug}/technical/sitemap-urls.txt

# Check robots.txt
curl -sI "{domain}/robots.txt" -o .seo/clients/{slug}/technical/crawl-data/robots-headers.txt
curl -sS --max-time 30 "{domain}/robots.txt" -o .seo/clients/{slug}/technical/crawl-data/robots.txt

# Check XML sitemap
curl -sS --max-time 30 "{domain}/sitemap.xml" -o .seo/clients/{slug}/technical/crawl-data/sitemap.xml
```

**Check for:**
- Robots.txt blocks important pages
- Crawler access: list allowed and blocked for the search crawlers (`Googlebot`, `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`) and, separately, for the training controls (`GPTBot`, `ClaudeBot`, `CCBot`, `Google-Extended`). Use the control table in the search guidance for the effect, and confirm the owner's intent before you flag a block
- Back button: scripts must not trap visitors by changing the browser history
- Sitemap exists and is referenced in robots.txt
- Reconcile discovered and sitemap URLs. Inspect missing entries for crawl coverage, links, directives and status before diagnosing the reason.
- Status codes: sample 20-30 URLs with `curl -sI -o /dev/null -w "%{http_code}" {url}`
- Redirect chains: follow redirects with `curl -sIL {url}` — flag chains > 2 hops

### 2. HTTP Headers Audit

For homepage + 5-10 key pages:

```bash
curl -sI "{url}" -o .seo/clients/{slug}/technical/crawl-data/headers-{slug}.txt
```

**Check for:**
- `X-Robots-Tag` — any noindex/nofollow directives in headers
- `Link: <url>; rel="canonical"` — HTTP canonical vs HTML canonical conflicts
- `Content-Type` — proper charset (UTF-8)
- `Cache-Control` / `Expires` — caching configured
- `Strict-Transport-Security` — HTTPS enforcement
- `Content-Security-Policy` — security header present
- Redirect type agrees with the intended move. Confirm temporary versus permanent behavior and the eventual canonical destination.

### 3. Meta Tags Audit

Scrape 10-20 key pages:

```bash
firecrawl scrape "{url}" --format markdown,rawHtml,links --json -o .seo/clients/{slug}/technical/crawl-data/page-{slug}.json
```

**For each page check:**

| Meta Tag | Check | Issue If |
|----------|-------|----------|
| `<title>` | Describes the page, unique, important words first | Missing, duplicate, vague, stuffed with keywords, or the topic is cut off on a phone |
| `<meta name="description">` | Accurate, unique summary of the page | Missing on important pages, duplicate, or misleading |
| `<link rel="canonical">` | Intended preferred URL is accessible and consistent | Contradicts the intended duplicate or canonical relationship |
| `<meta name="robots">` | noindex/nofollow directives | Accidentally blocking important pages |
| `<meta property="og:title">` | Present, matches title | Missing for shareable pages |
| `<meta property="og:description">` | Present, compelling | Missing for shareable pages |
| `<meta property="og:image">` | Present, proper dimensions | Missing (no social preview) |
| `<meta name="twitter:card">` | Present (summary_large_image) | Missing Twitter Card data |
| `<link rel="alternate" hreflang>` | Correct language codes, reciprocal | Wrong codes, missing return tags |
| `<meta name="viewport">` | Present with `width=device-width` | Missing (not mobile-friendly) |

### 4. Schema Markup Validation

Scrape page HTML to find existing structured data:

```bash
firecrawl scrape "{url}" --format rawHtml -o .seo/clients/{slug}/technical/crawl-data/html-{slug}.html
```

**Check for:**
- JSON-LD blocks in `<script type="application/ld+json">`
- Microdata attributes (`itemscope`, `itemtype`, `itemprop`)
- Valid schema.org types for page type
- Required properties present for each schema type
- Schema validity, visible facts and current eligibility for the applicable Google feature

### 5. JSON-LD Generation

Generate schema markup based on page type. Save to `schema-markup/` directory.

**LocalBusiness:**
```json
{
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "name": "{business_name}",
  "image": "{logo_url}",
  "address": { "@type": "PostalAddress", "streetAddress": "", "addressLocality": "", "addressRegion": "", "postalCode": "" },
  "telephone": "{phone}",
  "url": "{domain}",
  "openingHours": "Mo-Fr 08:00-17:00",
  "priceRange": "$$",
  "sameAs": ["{social_urls}"]
}
```

**Article:**
```json
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "{title}",
  "author": { "@type": "Person", "name": "{author}" },
  "datePublished": "{date}",
  "dateModified": "{modified_date}",
  "publisher": { "@type": "Organization", "name": "{brand}", "logo": { "@type": "ImageObject", "url": "{logo}" } },
  "image": "{featured_image}",
  "description": "{meta_description}"
}
```

**FAQPage:**
```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    { "@type": "Question", "name": "{question}", "acceptedAnswer": { "@type": "Answer", "text": "{answer}" } }
  ]
}
```

**Also generate when supported by the page:** Product, HowTo, BreadcrumbList, WebSite, Organization, Review/AggregateRating. Populate templates only with verified facts, and check the feature notes in [evidence sources](../../references/provider-routing.md).

### 6. Internal Linking Analysis

```bash
# Get links from key pages
firecrawl scrape {url} --format links -o .seo/clients/{slug}/technical/crawl-data/links-{slug}.json
```

Repeat for homepage + top 20 pages. Build a link graph and check:

- **Orphan candidates**: discovered pages with zero inbound links in the inspected graph. State crawl coverage before confirming an orphan.
- **Link depth**: pages should be reachable within 3 clicks from homepage
- **Link distribution**: review whether important pages have relevant inbound paths and whether each navigation link serves the reader
- **Anchor text**: over-optimized (same exact-match anchor) vs descriptive
- **Broken internal links**: verify extracted targets with actual status requests
- **Nofollow on internal links**: shouldn't nofollow your own pages

### 7. Core Web Vitals

If PageSpeed Insights API key is available:

```bash
curl -s "https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url={url}&strategy=mobile&key={api_key}" -o .seo/clients/{slug}/technical/crawl-data/psi-{slug}.json
```

Reuse an available PageSpeed Insights result or authorized browser/field report. If performance data is unavailable, record the missing measurement and continue the audit. Label CrUX field metrics with the reporting window and device, and Lighthouse metrics as a lab run. TBT is a diagnostic and does not substitute for measured INP.

**Metrics to extract:**
- **LCP (Largest Contentful Paint)**: Good < 2.5s, Poor > 4.0s
- **CLS (Cumulative Layout Shift)**: Good < 0.1, Poor > 0.25
- **INP (Interaction to Next Paint)**: Good < 200ms, Poor > 500ms
- **FCP (First Contentful Paint)**: Good < 1.8s
- **TTFB (Time to First Byte)**: Good < 800ms

### 8. Page Speed Optimization Playbook

Based on CWV results, provide specific fixes:

| Issue | Fix | Impact |
|-------|-----|--------|
| Render-blocking CSS/JS | Inline critical CSS, defer non-critical JS, use `async`/`defer` attributes | High (LCP) |
| Unoptimized images | Convert to WebP/AVIF, add width/height attributes, use responsive srcset, lazy-load below-fold | High (LCP, CLS) |
| No font display swap | Add `font-display: swap` to @font-face, preload key fonts | Medium (LCP, CLS) |
| Third-party script bloat | Audit and remove unused scripts, defer analytics/chat widgets | Medium (INP) |
| No server caching | Set Cache-Control headers, enable CDN | Medium (TTFB) |
| Large DOM size | Simplify markup, virtualize long lists | Medium (INP) |
| Layout shifts | Set explicit dimensions on images/ads/embeds, avoid inserting content above fold | High (CLS) |
| No compression | Enable gzip/brotli compression | Medium (TTFB) |

### 9. Image Optimization Audit

From scraped pages, check all `<img>` tags:

- **Alt text**: descriptive alternatives for informative images and empty `alt=""` for decorative images
- **File format**: using modern formats (WebP, AVIF) vs legacy (PNG, JPG)
- **Dimensions**: `width` and `height` attributes set (prevents CLS)
- **Lazy loading**: `loading="lazy"` on below-fold images
- **Responsive**: `srcset` attribute for different screen sizes
- **File size**: measure transferred resource bytes where available and record unknown sizes

### 10. Mobile Friendliness

Inspect the rendered page at mobile widths where a browser is available. Use HTML checks as candidates and label unverified layout issues.
- `<meta name="viewport" content="width=device-width, initial-scale=1">` present
- No fixed-width elements (tables, iframes without responsive wrapper)
- Font sizes readable (base >= 16px)
- Tap targets adequate (buttons/links >= 48px)
- No horizontal scroll indicators

### 11. SERP Feature Eligibility

For each key page, assess which rich results it could qualify for:

| Rich Result | Requirements | Page Types |
|-------------|-------------|------------|
| FAQPage or HowTo | Semantic markup may describe visible content; their Google rich results are retired | FAQ or tutorial |
| Review Stars | Supported review type, eligible authentic reviews and matching visible content | Check current review guidelines |
| Breadcrumbs | BreadcrumbList schema | All pages |
| Sitelinks | Observe actual links selected by Google; the separate sitelinks search box is retired | Eligible site results |
| Video | VideoObject schema, embedded video | Blog, tutorial |
| Product | Product schema with price, availability | Product pages |

### 12. Crawl Budget Analysis

From the full URL list, identify pages wasting crawl budget:
- **Low-value candidates**: pages that fail the reader's task, including redundant or empty pages
- **Duplicate content**: URLs that are parameter variants of the same page
- **Faceted navigation**: filter/sort URLs creating combinatorial explosion
- **Tag/category pages**: low-value taxonomy pages
- **Pagination**: crawlable links and distinct URLs for the page sequence or equivalent content access

Recommend changes only after checking page purpose, demand, internal links and indexing. For removal from search, Google must be able to crawl the noindex instruction. Keep robots rules, canonical hints and index removal decisions consistent.

### 13. International SEO / Hreflang

If client has `languages` or `regions` in config:
- Check language/region alternate links and an appropriate fallback where the site uses one
- Verify hreflang values match ISO 639-1 (language) and ISO 3166-1 (region) codes
- Confirm reciprocal tags (if page A references page B, page B must reference page A)
- Check that the chosen subdirectory, subdomain or country-domain structure consistently serves the intended locales
- Verify `<html lang="">` attribute matches page language
- Check for missing return tags (most common hreflang error)

### 14. JavaScript SEO Audit

Sites built with React, Vue, Next.js, Nuxt, Angular or similar frameworks need these checks. Google renders JavaScript and indexes the rendered HTML. Many other crawlers, including some AI crawlers, may read only the initial HTML.

#### Compare Initial and Rendered HTML

```bash
# Initial HTML, without JavaScript
curl -sSL --max-time 30 "{url}" -o .seo/clients/{slug}/technical/crawl-data/raw-html-{slug}.html

# Rendered page
firecrawl scrape "{url}" --format markdown,html,links --json -o .seo/clients/{slug}/technical/crawl-data/rendered-{slug}.json
```

If the initial `<body>` holds only an app container such as `<div id="root">`, the page depends on client-side rendering. With Search Console access, use URL Inspection to see the HTML that Google rendered.

| Check | Result to report |
|-------|------------------|
| Main content in the initial HTML | Best for speed and for crawlers without JavaScript. Content that appears only after rendering can still be indexed by Google |
| Title and meta description | JavaScript may set them. Confirm that the rendered values are correct and unique |
| Canonical | **Fault** if JavaScript changes it to a different URL from the initial HTML. Set it in the HTML |
| `noindex` | **Fault** if the initial HTML has `noindex` and a script removes it. Google may skip rendering |
| Links | **Fault** if navigation has no `<a>` with an `href`. Links that JavaScript adds in that form are fine |
| JSON-LD | JavaScript may add it. Confirm it in the rendered HTML or the Rich Results Test |
| Status codes | **Fault** if missing pages return HTTP 200. Return 404, or add `noindex` to the error page |
| Blocked files | **Fault** if robots.txt blocks scripts or API calls that the main content needs |

#### Recommended Fixes

1. Prefer server-side rendering, static rendering or hydration. Frameworks such as Next.js, Nuxt and Angular support them.
2. For a client-rendered app that cannot move yet, pre-render the public pages at build time and serve the same HTML to everyone.
3. Do not recommend dynamic rendering, which serves different HTML to bots. Google calls it a workaround and no longer recommends it.

#### Lazy Loading, Infinite Scroll and Tabs

- Use `loading="lazy"` for images below the fold. Do not lazy-load the main image at the top.
- Give infinite scroll real page URLs that `<a href>` links can reach. Crawlers do not scroll or click.
- Content in tabs or accordions is fine when it is in the rendered HTML. It must not load only after a click.

#### Script Weight

Defer non-critical scripts and remove unused code. Judge the effect on visitors by measured INP and LCP.

Flag any HTML, CSS or JavaScript file above 2 MB uncompressed. Googlebot stops reading each file at that point, so later content is not indexed. Measure it with `curl -sSL --compressed "{file-url}" | wc -c`.

### 15. Cannibalization Detection

Compare all indexed pages to identify keyword overlap:

```bash
# Get all page titles from sitemap
firecrawl scrape {url} --format markdown -o .seo/clients/{slug}/technical/crawl-data/page-{n}.md
```

**Detection method:**
1. Extract title tag and H1 from each page
2. Identify pages with similar/identical title keywords
3. Use scoped observed Google results or Search Console data to check multiple client URLs, with DataForSEO when available. Use Firecrawl for discovery and reading.
4. Treat co-ranking as a candidate signal. Check shared intent, URL-by-query history and the effect on the preferred landing page before calling it cannibalization.

**Recommendations per case:**
- **Merge**: when evidence supports consolidating the same intent, preserve useful content, links and a redirect/retest plan
- **Differentiate**: if pages serve different intents, adjust titles/content to target distinct keywords
- **Canonical**: use a preferred URL only when content is materially duplicate

## Scoring

Calculate overall technical SEO health score (0-100). Versions 1.3.0 and later use the weights below. Older local audits had no JavaScript category and gave meta tags and internal linking 15 points each, so do not compare the totals directly.

| Category | Weight | Checks |
|----------|--------|--------|
| Crawlability | 15 | Robots.txt, sitemap, status codes, redirect chains |
| Meta Tags | 10 | Title, description, canonical, OG, robots |
| Schema Markup | 10 | Valid JSON-LD, appropriate types, required properties |
| Internal Linking | 10 | Orphan pages, link depth, anchor text, broken links |
| Core Web Vitals | 15 | LCP, CLS, INP scores |
| Image Optimization | 10 | Alt text, format, lazy loading, dimensions |
| Mobile | 10 | Viewport, responsive, tap targets, font sizes |
| Security | 5 | HTTPS, HSTS, CSP headers |
| JavaScript SEO | 10 | Rendered content, canonical, `noindex`, links, status codes (redistribute if the site does not depend on JavaScript) |
| Internationalization | 5 | Hreflang (if applicable, otherwise redistribute) |

Output the original rubric score, evaluated checks and missing evidence, and a prioritized fix list with effort and impact. Mark partial coverage as provisional. Compare scores only when the same checks, sampling and weights were applied.
