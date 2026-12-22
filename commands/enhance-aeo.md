---
description: Discover buyer questions, review observed AI search samples, and identify content gaps.
argument-hint: "[client-name or domain] [topic or keywords...]"
---

# Enhanced AEO Discovery

Use the six modules to find sourced buyer questions, build a prompt set, check available engine samples and check crawler settings. Follow [evidence sources](../references/provider-routing.md) and [search guidance](../references/search-guidance.md).

1. Resolve the client using [client setup](../skills/seo-keywords/rules/client-setup.md), or use a standalone report for an unmatched domain. Create the chosen output directory before provider calls.
2. If no topic/keywords provided, use the client's top target keywords. If none exist, ask for 3-5 keywords or a main topic
3. Save results after each module. If a source is unavailable, label coverage and proceed with the other evidence.

## Module 1: People Also Ask (PAA) Chain Mining

Collect visible People Also Ask questions from an observed SERP or approved DataForSEO output. Use the searches below for question discovery, and tag questions as PAA only when the source identifies the feature.

```bash
firecrawl search "{keyword}" --scrape --limit 10 -o .seo/clients/{slug}/aeo/.firecrawl/paa-main-{keyword-slug}.json --json
firecrawl search "what is {keyword}" --scrape --limit 10 -o .seo/clients/{slug}/aeo/.firecrawl/paa-whatis-{keyword-slug}.json --json
firecrawl search "how to {keyword}" --scrape --limit 10 -o .seo/clients/{slug}/aeo/.firecrawl/paa-howto-{keyword-slug}.json --json
firecrawl search "why {keyword}" --scrape --limit 10 -o .seo/clients/{slug}/aeo/.firecrawl/paa-why-{keyword-slug}.json --json
firecrawl search "{keyword} vs" --scrape --limit 10 -o .seo/clients/{slug}/aeo/.firecrawl/paa-vs-{keyword-slug}.json --json
```

From the results, extract:
- Questions explicitly present in an observed PAA feature, plus separately tagged source-page questions
- Group by intent: informational, navigational, commercial, transactional
- Flag questions you already answer vs gaps
- Output a deduplicated question list ranked by buyer relevance and independent source corroboration

## Module 2: Google Autocomplete Mining

Use actual autocomplete evidence from a browser capture or a dedicated provider export when available. The modifier searches below discover candidate phrases. Label those as generated query variants until an autocomplete source confirms them.

```bash
firecrawl search "{keyword} a" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/auto-a-{keyword-slug}.json --json
firecrawl search "{keyword} how" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/auto-how-{keyword-slug}.json --json
firecrawl search "{keyword} best" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/auto-best-{keyword-slug}.json --json
firecrawl search "{keyword} for" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/auto-for-{keyword-slug}.json --json
firecrawl search "{keyword} can" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/auto-can-{keyword-slug}.json --json
firecrawl search "{keyword} should" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/auto-should-{keyword-slug}.json --json
firecrawl search "{keyword} is" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/auto-is-{keyword-slug}.json --json
```

From the results, extract:
- Observed completions with their source, or candidate query variants
- Cluster by question type (what/how/why/best/vs/can/should)
- Cross-reference with PAA and buyer evidence, retaining independent source counts
- Flag likely commercial intent and validate fit with the client's offer

## Module 3: Reddit & Quora Question Mining

Collect public questions from Reddit and Quora as examples of buyer language. Record the thread URL and observation date.

```bash
firecrawl search "site:reddit.com {keyword}" --scrape --limit 10 -o .seo/clients/{slug}/aeo/.firecrawl/reddit-{keyword-slug}.json --json
firecrawl search "site:quora.com {keyword}" --scrape --limit 10 -o .seo/clients/{slug}/aeo/.firecrawl/quora-{keyword-slug}.json --json
firecrawl search "reddit {keyword} recommendations" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/reddit-recs-{keyword-slug}.json --json
firecrawl search "reddit best {keyword}" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/reddit-best-{keyword-slug}.json --json
```

From the results, extract:
- Thread titles (= the questions people ask)
- Answers and discussion context, with observed votes when available
- Brand mentions in discussions (yours and competitors)
- Common pain points and decision criteria people mention
- Subreddits where your topic is discussed (these are communities to monitor)

## Module 4: AnswerThePublic-Style Question Mapping

Build a full question tree around the topic using question word variations.

```bash
firecrawl search "who {keyword}" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/atp-who-{keyword-slug}.json --json
firecrawl search "what {keyword}" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/atp-what-{keyword-slug}.json --json
firecrawl search "when {keyword}" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/atp-when-{keyword-slug}.json --json
firecrawl search "where {keyword}" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/atp-where-{keyword-slug}.json --json
firecrawl search "which {keyword}" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/atp-which-{keyword-slug}.json --json
firecrawl search "{keyword} without" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/atp-without-{keyword-slug}.json --json
firecrawl search "{keyword} with" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/atp-with-{keyword-slug}.json --json
firecrawl search "{keyword} near me" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/atp-nearme-{keyword-slug}.json --json
```

Build a visual question map:
```
                          who uses {keyword}?
                         /
         what is {keyword}? --- how does {keyword} work?
        /                                                  \
{KEYWORD} --- when to use {keyword}?     {keyword} vs {competitor}
        \                                                  /
         where to find {keyword}? --- which {keyword} is best?
                         \
                          why {keyword}?
```

Compile ALL questions from Modules 1-4 into a master question list:
- Deduplicate across all sources
- Rank by buyer fit and independent source corroboration. Repeated discovery of one thread counts once.
- Tag the actual source as PAA, Autocomplete, Reddit, Quora, source page, or generated question variant
- Tag intent: Informational, Commercial, Navigational, Transactional
- Tag status: Answered on your site / Not answered / Partially answered
- Map each question to a page. Use an existing page first, and plan a new page only for a separate reader task. One page for each question is scaled content

## Module 5: AI visibility evidence

Use exact prompt samples from `prompt-tracker`, manually captured results or approved DataForSEO collection. Start with about five recurring questions; keep separate rows by engine, surface and locale. For Google AI Overviews use a directly observed SERP feature, with its own answer and sources. Retain evidence and mark each result completed with known or unknown citations, partial, failed, or unmeasured.

For each query, record any measured organic rank, the engine capture and date, the brand mention and source matches, and the content gap. Firecrawl may retrieve the actual cited URLs for structural comparison. Describe plausible advantages and link the evidence.

## Module 6: Crawler and AI controls

A search engine can only cite pages that it may crawl and show.

```bash
curl -sS --max-time 30 "{domain}/robots.txt" -o .seo/clients/{slug}/aeo/.firecrawl/robots.txt
curl -sS --max-time 30 -o .seo/clients/{slug}/aeo/.firecrawl/llms.txt -w "%{http_code} %{content_type}\n" "{domain}/llms.txt"
```

1. Report allowed or blocked for each search crawler: `Googlebot`, `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`. A block here can remove the site from that engine's answers.
2. Report the training controls in a separate list: `Google-Extended`, `GPTBot`, `ClaudeBot`, `CCBot`. A block here is often a deliberate choice. `Google-Extended` also covers grounding in Google AI products outside Search.
3. Check page controls that limit AI answers: `nosnippet`, `max-snippet`, `data-nosnippet` and `noindex`. With Search Console access, read the Search generative AI control.
4. Use the control table in the search guidance for the effect of each setting. Ask for the owner's intent before you recommend a change.
5. Note whether `llms.txt` is present, absent or malformed (HTTP 200 with HTML). Google Search does not use the file, so do not score it or list its absence as a problem. If the client wants one for other systems, follow the `llms.txt` section of the [seo-aeo skill](../skills/seo-aeo/SKILL.md).

## Final Output

Save complete results to `.seo/clients/{slug}/aeo/enhance-aeo-{date}.json`

Display a consolidated report:

### 1. Question Discovery Summary
- Total unique questions found: {count}
- Counts by observed source, with generated variants counted separately
- Questions you answer: {count} | Gaps: {count}
- Top 10 highest-priority questions to answer, with buyer relevance and source support

### 2. AI visibility scorecard
- Planned, completed, and observed with known sources by engine and surface
- Prompt, market, date, brand mention, links reported by the engine, and evidence file
- Optional scoped organic rank and observed AI Overview presence for Google
- Unknown or missing coverage with the next retest

### 3. Competitor AI Advantage Analysis
- Who gets cited most: {competitor list with citation counts}
- What the cited pages offer that yours lack: {first-hand evidence, data, detail, clarity}
- Test each difference as a hypothesis with a later sample

### 4. Crawler and AI Controls
- Search crawlers that are blocked, with the effect and the owner's intent
- Training controls in use
- Page controls that limit snippets or AI answers

### 5. Action Plan
Priority-ranked list of:
1. Crawler or AI settings that conflict with the owner's intent
2. Top questions to answer, ranked by buyer need and existing coverage
3. Top 5 existing pages to improve with first-hand evidence, clearer answers or corrected facts
4. Structured data for visible content that a supported feature can use
5. Content gaps where recorded samples cite competitors
6. Reddit or Quora discussions where someone from the business can help and disclose the relationship

Offer to:
- Draft answers to the top questions for the pages they belong to
- Add FAQPage markup where a page shows real questions and answers. Google shows no rich result for it
- Build a content calendar for the gaps that need their own page
- Run /aeo-check on specific pages identified as high-opportunity
