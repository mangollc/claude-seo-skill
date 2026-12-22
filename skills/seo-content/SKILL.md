---
name: seo-content
description: |
  Content optimization for SEO: on-page scoring (0-100), E-E-A-T analysis, title/meta
  optimization, heading structure, keyword usage, SERP preview, content readability,
  featured snippet optimization, content gap and decay detection, pre-publish checklists.

  USE FOR:
  - "optimize this page", "content score", "on-page SEO", "page score"
  - "title tag", "meta description", "heading structure"
  - "E-E-A-T", "content quality", "content audit"
  - "pre-publish checklist", "before I publish"
  - "content gap", "what content should I create"
  - "keyword density", "content optimization"
  - "SERP preview", "how does this look in Google"
  - "featured snippet", "position zero"
  - "content decay", "stale content", "refresh content"
  - "readability", "Flesch-Kincaid"

  Uses firecrawl to scrape pages for analysis.
  Multi-client: stores results in .seo/clients/{client}/content/
---


Use [evidence sources](../../references/provider-routing.md) for optional DataForSEO fields and Firecrawl fallback. Label the scope, date and provenance of each metric. Apply [search guidance](../../references/search-guidance.md): no word count target, no keyword density, and no character limit treated as a fault.
# Content Optimization

Load client context first. See seo-keywords [rules/client-setup.md](../seo-keywords/rules/client-setup.md).

## File Organization

```
content/
├── page-scores/
│   └── {url-slug}-score.json      # Individual page scores
├── content-gaps.json              # Gap analysis
├── content-decay.json             # Decay detection results
├── cannibalization.json           # Pages competing for same keywords
├── pre-publish-checklist.md       # Reusable checklist template
└── serp-previews/
    └── {url-slug}-preview.md      # SERP preview renders
```

## On-Page SEO Scoring (0-100)

Scrape the target page:

```bash
firecrawl scrape {url} --format markdown,links -o .seo/clients/{slug}/content/.firecrawl/page-{slug}.json
firecrawl scrape "{url}" --format rawHtml -o .seo/clients/{slug}/content/.firecrawl/page-{slug}.html
```

### Scoring Rubric

This is the plugin's editorial heuristic. Apply checks only when the underlying evidence is available, show evaluated and missing points, and label a partial result as provisional. The category weights match earlier versions. Version 1.3.0 replaced the checks for length, density and heading counts, so re-score a page before you compare it with an older result.

| Category | Points | Checks |
|----------|--------|--------|
| **Title Tag** | 15 | Describes this page accurately (5 pts), unique across site (5 pts), important words come first and no keyword stuffing (5 pts) |
| **Meta Description** | 10 | Accurate summary of this page (4 pts), gives a reason to choose it (3 pts), unique (3 pts) |
| **H1 Tag** | 10 | One clear main heading for the reader (5 pts), names the topic in the reader's words (5 pts) |
| **Heading Hierarchy** | 10 | Headings describe their sections (5 pts), nested order works for screen readers (3 pts), a reader can scan the page (2 pts) |
| **Content Depth** | 15 | First-hand experience, original data or expert view that competing pages lack (8 pts), answers the main question and the needed follow-ups (7 pts) |
| **Keyword Usage** | 10 | Uses the words readers use, where they are natural (5 pts), no repeated phrases, city lists or variant lists (5 pts) |
| **Internal Links** | 10 | Min 3 internal links (4 pts), relevant anchor text (3 pts), links to pillar/related content (3 pts) |
| **Image Optimization** | 10 | All images have alt text (4 pts), descriptive filenames (2 pts), modern format WebP/AVIF (2 pts), lazy loading on below-fold (2 pts) |
| **URL Structure** | 5 | Readable words that describe the page (3 pts), no unneeded parameters or IDs (2 pts) |
| **Social Meta** | 5 | og:title + og:description + og:image present (3 pts), twitter:card present (2 pts) |

### How to Check Each

**Title tag**: Extract `<title>` from HTML. Compare it with the visible topic and with other titles on the site. Google cuts long titles to fit the device, so check what shows first.

**Meta description**: Extract `<meta name="description">`. Check that it summarizes this page and is not shared with other pages.

**H1 tag**: Find the main heading that readers see. Several `<h1>` elements are not a Google fault. Report them only when the main topic becomes unclear.

**Heading hierarchy**: List all headings in order. Report skipped levels as an accessibility point.

**Content depth**: Read the main content and up to 5 competing pages for the same reader task. List what each page adds from experience, data or expertise, and which questions stay open. Do not score length:

```bash
firecrawl search "{target-keyword}" --scrape --limit 5 -o .seo/clients/{slug}/content/.firecrawl/competitors-{slug}.json --json
```

**Keyword usage**: Check that the page names its topic in the reader's words. Flag phrases that repeat unnaturally. Google understands synonyms, so do not ask for every variant.

**Internal links**: From the links data, count links to same domain. Check anchor text diversity.

**Images**: Inspect `<img>` elements in raw and rendered HTML. Informative images need useful alternatives, while decorative images may have empty alt text. Check dimensions, loading and observed resource format.

**URL**: Analyze URL path. Check length, keyword presence, parameter presence.

**Social meta**: Check for og: and twitter: meta tags in HTML head.

## SERP Preview Generator

Show a proposed title and description preview. An observed result must carry its query, market, device and date.

```
┌─────────────────────────────────────────────────┐
│ {title_tag_truncated_at_60_chars}...            │
│ {display_url}                                    │
│ {meta_description_truncated_at_155_chars}...     │
│                                                  │
│ Feature eligibility: [checked / unverified]      │
└─────────────────────────────────────────────────┘
```

**Check:**
- Title truncation estimate for the preview width. Google may choose different text.
- Description truncation estimate for the layout and device
- URL display: clean and readable?
- Rich result eligibility from current supported features, visible content and the relevant structured-data requirements

## Content Readability Analysis

Calculate readability metrics from the page content:

- **Flesch-Kincaid Grade Level**: target 7-9 for most web content
  - Formula: 0.39 * (words/sentences) + 11.8 * (syllables/words) - 15.59
- **Average sentence length**: target 15-20 words
- **Paragraph length**: target 2-4 sentences per paragraph
- **Passive voice usage**: flag if > 10% of sentences
- **Transition word usage**: should appear in 30%+ of sentences

Provide grade: A (grade 6-8), B (grade 9-10), C (grade 11-12), D (grade 13+).

## E-E-A-T Analysis

E-E-A-T is not a ranking factor. Use it to review whether readers can see real experience and trust the page:

### Experience (E1)
- Does the content show first-hand experience?
- Look for: personal anecdotes, original photos, specific details only someone with experience would know
- Score: Strong / Moderate / Weak / Missing

### Expertise (E2)
- Does the author demonstrate subject expertise?
- Check for: author byline, credentials, author page, depth of knowledge in content
- Score: Strong / Moderate / Weak / Missing

### Authoritativeness (A)
- Is this source/author recognized as an authority?
- Check for: brand mentions in other sources, citations, industry recognition, domain age
- Score: Strong / Moderate / Weak / Missing

### Trustworthiness (T)
- Can users trust this content and site?
- Check for: HTTPS, contact information, privacy policy, terms of service, sources cited in content, factual accuracy indicators
- Score: Strong / Moderate / Weak / Missing

**E-E-A-T recommendations should be specific**: "Add author bio with credentials" not "improve E-E-A-T."

## Featured Snippet Optimization

Google selects featured snippets, and a page cannot mark itself as one. Use a scoped result to see whether a snippet exists now. The search below only finds pages to read:

```bash
firecrawl search "{keyword}" --scrape --limit 3 -o .seo/clients/{slug}/content/.firecrawl/snippet-{slug}.json --json
```

**Formats that often suit each snippet type (no guarantee):**

| Type | Format | Example |
|------|----------------|---------|
| **Paragraph** | Direct answer in 40-60 words, immediately after an H2 matching the question | "What is [topic]?" → 2-3 sentence definition |
| **List** | Ordered/unordered list with 5-8 items, preceded by H2 with question | "How to [do thing]" → numbered steps |
| **Table** | HTML `<table>` with clear headers, structured comparison data | "Comparison of [X] vs [Y]" → feature comparison |

**Optimization steps:**
1. Check if a featured snippet currently exists for the target keyword
2. Identify the snippet type (paragraph, list, table)
3. Recommend content format changes to match
4. Provide a draft snippet-optimized content block

## Content Gap Analysis

Compare client content against top competitors for a topic cluster:

```bash
# Scrape competitor content for the same topic
firecrawl search "{topic} site:{competitor-domain}" --scrape --limit 10 -o .seo/clients/{slug}/content/.firecrawl/comp-gap-{slug}.json --json
```

**Identify:**
- Subtopics competitors cover that client does not
- Content formats competitors use (video, infographic, interactive, calculator)
- Questions competitors answer that client doesn't address
- Evidence differences (own data, examples, tests, named experts)

Output as prioritized content brief suggestions. Improve an existing page first. Plan a new page only for a separate reader task, because many similar pages can break Google's scaled content policy.

## Content Decay Detection

Identify content that needs refreshing:

**Decay signals (check for each published page):**
1. **Outdated statistics**: historical numbers presented as current when newer relevant evidence is needed
2. **Broken external links**: links to pages that now 404
3. **Stale references**: mentions of deprecated tools, old versions, discontinued products
4. **Competitor improvement**: competitors have published newer, more comprehensive content on the same topic
5. **Incomplete coverage**: important buyer questions or supporting evidence missing from the page
6. **Misleading freshness**: an old comparison or year label conflicts with the verified facts

**Detection method:**
1. Scrape the page content with firecrawl
2. Verify whether dated facts or time-sensitive recommendations are stale for the page's actual purpose
3. Check for "updated" or "published" dates > 12 months old
4. Compare the evidence and answers with current competing pages
5. Check if competitors have fresher content via search dates

Check for a core update before you blame the content. Wait a full week after it ends, then compare with a week before it started. Leave small position changes alone. Change the updated date only after a substantial change.

**Output:**
```json
{
  "url": "/blog/old-post",
  "title": "Page Title",
  "decay_signals": ["outdated_statistics", "missing_first_hand_evidence"],
  "published_date": "2023-06-15",
  "open_questions": ["What does it cost now?"],
  "refresh_priority": "high",
  "recommended_actions": ["Verify dated statistics", "Answer the identified buyer question", "Recheck the measured decline after refresh"]
}
```

## Pre-Publish Checklist

Generate a reusable markdown checklist:

```markdown
## Pre-Publish SEO Checklist

### Target Keyword: _______________

#### Content
- [ ] The opening answers the reader's main question
- [ ] The page adds first-hand experience, original data or an expert view
- [ ] It covers the follow-up questions the reader needs, with no filler
- [ ] It uses the reader's words naturally, with no repeated phrases
- [ ] No other page on the site does the same job
- [ ] Readability grade 7-9 (Flesch-Kincaid)

#### HTML Tags
- [ ] Title is unique and accurate, with the important words first
- [ ] Meta description is a unique summary of this page
- [ ] One clear main heading that names the topic
- [ ] Headings describe their sections and are nested for screen readers
- [ ] URL slug is short and readable

#### Media
- [ ] Informative images have descriptive alternatives and decorative images use empty alt text
- [ ] Images in WebP/AVIF format
- [ ] Images have width/height attributes
- [ ] Below-fold images have loading="lazy"

#### Links
- [ ] Min 3 internal links with relevant anchor text
- [ ] Links to pillar/cluster content
- [ ] Min 1 external link to authoritative source
- [ ] No broken links

#### Schema & Social
- [ ] JSON-LD matches the visible page and a supported feature
- [ ] Open Graph tags (og:title, og:description, og:image)
- [ ] Twitter Card tags

#### E-E-A-T
- [ ] Author byline with credentials
- [ ] Sources cited for claims/statistics
- [ ] Dates are real. The updated date changes only after a substantial change

#### AEO (AI Search)
- [ ] The page can be indexed and shown with a snippet
- [ ] Search crawlers that matter to the client can reach it
- [ ] Facts about the brand and products are correct and consistent
```

## Title/Meta Description Generator

Given a target keyword and page content, generate optimized options:

**Title tag rules:**
- Describe this page and nothing else
- Put the important words first. About 50-60 characters often show on desktop, which is a display estimate and not a rule
- Use "best", "free", "proven" or a year only when the page supports it
- Name the topic once. Repeated keywords are keyword stuffing
- Brand name at the end when it helps: `| Brand`

**Meta description rules:**
- Summarize what this page gives the reader
- Put the main point first, because Google cuts the text to fit the device
- Include facts that help the choice, such as price range, location or author
- Unique per page — never duplicate

Generate 3-5 title options and 3-5 meta description options for the user to choose from.
