---
description: Generate a research-backed content brief for a new page or refresh
argument-hint: "[target-keyword] [url-to-refresh (optional)] [client-name (optional)]"
---

# Content Brief Generator

Follow [evidence sources](../references/provider-routing.md) and [search guidance](../references/search-guidance.md). The brief sets what the reader needs and what the client can add. It does not set a word count or a keyword density.

1. Load client context from `.seo/` if a client name is provided. Otherwise run standalone
2. Identify the primary keyword and the reader's task. Check the site inventory for a page that already serves it, and brief a refresh of that page first
3. Run research steps A–D, in parallel where possible
4. Compile the brief from the findings

## Research Phase

### A. SERP & Intent Analysis
```bash
firecrawl search "{target-keyword}" --scrape --limit 10 -o .seo/clients/{slug}/content/.firecrawl/brief-serp-{kw-slug}.json --json
```
Use a scoped DataForSEO or observed Google result for actual ranks and SERP features. The search above finds candidate pages. Identify:
- Dominant content type (blog post, landing page, comparison, how-to, listicle)
- Observed SERP features, or `unmeasured`
- Search intent: Informational / Commercial / Transactional / Navigational

### B. Competitor Content Deep-Dive
Read three strong competitor pages:
```bash
firecrawl scrape "{competitor-url-1}" --format markdown,rawHtml --json -o .seo/clients/{slug}/content/.firecrawl/brief-comp1-{kw-slug}.json
firecrawl scrape "{competitor-url-2}" --format markdown,rawHtml --json -o .seo/clients/{slug}/content/.firecrawl/brief-comp2-{kw-slug}.json
firecrawl scrape "{competitor-url-3}" --format markdown,rawHtml --json -o .seo/clients/{slug}/content/.firecrawl/brief-comp3-{kw-slug}.json
```
From each page, extract:
- The reader questions it answers, and the ones it leaves open
- Evidence it uses: own data, tests, photos, named experts, cited sources
- Tables, tools or visuals that help the reader
- Claims that look wrong, old or unsupported

### C. Reader Questions
```bash
firecrawl search "{target-keyword}" --scrape --limit 5 -o .seo/clients/{slug}/content/.firecrawl/brief-paa-{kw-slug}.json --json
firecrawl search "what is {target-keyword}" --scrape --limit 5 -o .seo/clients/{slug}/content/.firecrawl/brief-paa-whatis-{kw-slug}.json --json
firecrawl search "{target-keyword} vs" --scrape --limit 5 -o .seo/clients/{slug}/content/.firecrawl/brief-paa-vs-{kw-slug}.json --json
```
Collect real questions with their source. Tag a question as People Also Ask only when the source shows that feature. Prefer questions from customers, sales calls and support when `buyer-research` has them.

### D. Existing Page Analysis (if refreshing)
```bash
firecrawl scrape "{existing-url}" --format markdown,rawHtml,links --json -o .seo/clients/{slug}/content/.firecrawl/brief-existing-{kw-slug}.json
```
Identify outdated facts, open questions, missing evidence and technical problems. Keep the parts and links that already work.

## Brief Output

Save to `.seo/clients/{slug}/content/briefs/{kw-slug}-brief.md` and display:

---

```markdown
# Content Brief: {Page Title}

**Target Keyword:** {keyword}
**Other words readers use:** {list}
**Search Intent:** Informational / Commercial / Transactional / Navigational
**Recommended Page Type:** Blog post / Landing page / Comparison page / Guide / Tool
**Page:** New at {slug} / Refresh of {url}

---

## Reader and Purpose

- **Reader:** {who they are and what they already know}
- **Task:** {what they need to decide or do}
- **Main question to answer first:** {question}
- **Tone:** {match client voice: professional / approachable / authoritative}

---

## What This Page Adds (required)

Name at least one item that competing pages lack, with its owner and source:
- [ ] Original data, survey or measurement
- [ ] First-hand experience, case study or specific example
- [ ] Expert view from a named person
- [ ] A tool, calculator or useful visual
- [ ] Corrected or newer facts, with the source

If no item can be supplied, do not write the page yet. Ask the client for evidence.

---

## Content Structure

1. **Opening** — Answer the main question in plain words, then say who the page is for
2. **{Section}** — Reader question: {question} | Evidence: {source} | Format: {paragraph / list / table}
3. **{Section}** — Reader question: {question} | Evidence: {source} | Format: {paragraph / list / table}
{... repeat for each section the reader needs ...}

**Comparison table** (only if the reader is choosing): {attributes, with a source for each fact}

**Length:** as long as the task needs. No target.

---

## Reader Questions

| Question | Source | Intent | Where to answer it |
|----------|--------|--------|--------------------|
| {q1} | {source, date} | Informational | {section} |
| {q2} | {source, date} | Commercial | {section} |

Use a separate FAQ section only when short questions remain that do not fit the sections above.

---

## On-Page Details

| Element | Guidance |
|---------|----------|
| **Title tag** | Unique, specific and accurate. Important words first, because Google cuts long titles to fit the screen |
| **Meta description** | Unique summary of this page that helps the reader choose it |
| **Main heading** | Names the topic in the reader's words |
| **URL slug** | Short and readable |
| **Wording** | Use the reader's terms where they are natural. Do not repeat a phrase to reach a count |
| **Images or video** | {visuals that explain the topic, with useful alternative text} |
| **Author** | {name, role and relevant experience} |
| **Dates** | Show the real publication date. Change the updated date only after a substantial change |

---

## Structured Data

| Type | Use it when | Notes |
|------|-------------|-------|
| Article | Blog posts and news | author, datePublished, dateModified |
| BreadcrumbList | The page shows breadcrumbs | Match the site hierarchy |
| FAQPage or HowTo | The page shows that content | Optional. Google shows no rich result for either |
| {other} | {if applicable} | {notes} |

---

## Internal Linking

**Link TO this page from:** {related page URLs}

**This page should link TO:**
- {pillar page URL} — anchor text: {suggested anchor}
- {product/service page} — anchor text: {suggested anchor}

---

## Competitor Notes

| Page | What it does well | What it leaves open | Evidence quality |
|------|-------------------|---------------------|------------------|
| {url} | {strength} | {gap} | {own data / cited / none} |

---

## Acceptance Checks

- [ ] The opening answers the main question
- [ ] The page contains the evidence named in "What This Page Adds"
- [ ] Each factual claim has a source or a named expert
- [ ] No near-duplicate page exists on the site
- [ ] The page can be indexed and shown with a snippet

**Saved to:** `.seo/clients/{slug}/content/briefs/{kw-slug}-brief.md`
```

5. Offer to:
   - Write title tag and meta description options from the brief
   - Continue with `content-pipeline` for the interview, draft and claim check
   - Run `/score-page` on the existing URL (if refresh) to get a baseline score
