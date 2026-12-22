---
name: seo-aeo
description: |
  AI search optimization (AEO, GEO) for Google AI Overviews and AI Mode, ChatGPT, Perplexity,
  Gemini, Grok and Claude: eligibility and AI crawler controls, clear answers and first-hand
  evidence, entity facts, brand SERP, video, voice and citation monitoring.

  USE FOR:
  - "AEO", "GEO", "AI search", "AI overview", "SGE", "answer engine optimization"
  - "ChatGPT visibility", "Perplexity", "Gemini", "Grok", "Claude AI visibility", "AI citations"
  - "llms.txt", "AI crawlers", "Google-Extended", "block AI bots"
  - "entity optimization", "knowledge panel", "FAQ schema", "structured data for AI"
  - "brand mentions", "brand SERP", "what shows when you Google us"
  - "enhance AEO", "people also ask", "what people ask AI", "Reddit questions"
  - "AI visibility testing", "AI citation monitoring", "track AI mentions"
  - "YouTube AEO", "video SEO for AI", "voice search", "Siri SEO"

  Uses Firecrawl for source discovery and tracked engine captures for measured AI visibility.
  Multi-client: stores results in .seo/clients/{client}/aeo/
---

# AI Search Optimization (AEO)

Load client context first. See seo-keywords [rules/client-setup.md](../seo-keywords/rules/client-setup.md).

Read [search guidance](../../references/search-guidance.md) before you advise. On Google, AEO and GEO are normal SEO: an eligible page, useful original content, and no special AI markup. For other engines, separate what the operator documents from what you infer, and test an inference with recorded answers.

## File Organization

```
aeo/
├── ai-overview-audit-{date}.json     # Google AI Overview analysis
├── perplexity-audit-{date}.json      # Perplexity citation analysis
├── entity-optimization.json          # Entity and authority audit
├── brand-serp-{date}.json            # Brand SERP analysis
├── structured-data-audit.json        # AI-focused schema audit
├── enhance-aeo-{date}.json           # Enhanced AEO discovery results
├── question-master-list.json         # All discovered questions (deduplicated)
├── ai-visibility-scorecard.json      # AI sample coverage and outcomes
├── prompt-tracker/                  # Exact prompts, answered samples and source URLs
├── monitoring/                      # Monthly scorecards and brand accuracy checks
├── aeo-checklist-results/
│   └── {url-slug}-aeo.json           # Per-page AEO scores
└── .firecrawl/
    ├── paa-*.json                    # People Also Ask results
    ├── auto-*.json                   # Autocomplete mining results
    ├── reddit-*.json                 # Reddit question mining results
    ├── quora-*.json                  # Quora question mining results
    └── atp-*.json                    # Candidate question map
```

## Understanding AI Search Engines

### Google AI Overviews
- Appears at top of Google search results for informational queries
- Synthesizes information from multiple sources
- Can display links to supporting sources; measure referrals separately
- Retain the actual answer and sources to evaluate a particular sample

### Perplexity
- AI-powered answer engine that cites sources inline
- Record the answer, displayed citations, chosen mode and date
- Evaluate source quality and content clarity as improvement hypotheses

### ChatGPT, Claude, Gemini and other AI answers

Use [Prompt Tracker](../prompt-tracker/SKILL.md) for exact prompts, actual observed answers and captured sources. Identify the platform, model or selected mode, market and date. Bing Webmaster AI reports can describe aggregate activity for a verified property. Retain their reporting period and scope.

## Google AI Overview Optimization

### Step 1: Identify AI Overview Queries

Use [evidence sources](../../references/provider-routing.md). A live Google AI Overview or a DataForSEO top-level `ai_overview` result can support a finding for the captured term, date, market and device. Use matching archival evidence where available. Use Firecrawl for candidate terms and for reading URLs already identified as sources. Put manual captures in [Prompt Tracker](../prompt-tracker/SKILL.md) under an explicit Google AI Overviews target.

### Step 2: Analyze Cited Sources

For queries where AI Overviews appear, identify which sources get cited:

**Traits to inspect in the observed sources:**
- Answers the question clearly
- Contains first-hand experience, original data or an expert view
- Gives specific facts that a reader can check
- Is accurate and current
- Uses headings, lists, tables or images where they help the reader
- Uses factual language instead of marketing claims

### Step 3: Improve the Page

For each target page:

1. **Confirm eligibility**: the page is indexed, can show a snippet, and the site is included in Search generative AI features in Search Console
2. **Add what others lack**: first-hand experience, original data, tests, photos or a named expert's view
3. **Answer the main question near the start**, in the reader's words
4. **Support claims**: use verified facts, explain their scope and link the source
5. **Use the format that helps the reader**: headings, a table for a comparison, steps for a process, images or video for something visual
6. **Correct outdated facts** and change the date only after a substantial change

Google does not need short chunks, a fixed length, exact question headings or text rewritten for AI. Do not create a page for each query variation.

## Perplexity Citation Optimization

### Content quality checks for cited pages
- **Factual accuracy**: verifiable claims with sources
- **Comprehensive coverage**: thorough treatment of the topic
- **Clear structure**: headings, lists, tables that make extraction easy
- **Source credibility**: established domains with good reputation
- **Unique information**: original data, research, or perspectives
- **Recency**: up-to-date content with current data

### Optimization Tactics

1. **Allow the search crawler**: check that `PerplexityBot` can reach the page
2. **Original data**: Publish surveys, studies, or data analysis that others can cite
3. **Useful depth**: Answer the topic better than the pages it cites now
4. **Entity clarity**: Make it unambiguous what entity/brand/concept the content is about
5. **Cross-reference**: Link to authoritative sources so readers can check the claims
6. **Freshness**: Update facts when they change and use accurate publication or modification dates

## ChatGPT / Bing Optimization

### Search and entity evidence

Check crawl access, index evidence, clear product information and consistent entity details. Use each engine's current documentation for claimed requirements. Evaluate observed answer sources and verified public brand profiles. Treat recognition and ranking changes as outcomes to measure.

**Action items**
1. Check that `OAI-SearchBot` is allowed. OpenAI states that sites which opt out are not shown in ChatGPT search answers. `GPTBot` controls training only.
2. Verify official profiles, brand names and domain aliases.
3. Correct confirmed inconsistencies in draft recommendations.
4. Keep Organization and sameAs facts aligned with real public identities.
5. Use recorded engine samples to determine whether a brand was mentioned or cited.
6. Carry out publication or profile edits only under the user's requested action.

## Structured Data

Google AI features need no structured data and no special types. Use markup for rich results that Google supports, and to describe visible facts for other consumers. Check the current feature list in [search guidance](../../references/search-guidance.md).

| Type | Use it when | What to expect |
|------|-------------|----------------|
| Article, Product, VideoObject, BreadcrumbList | The page qualifies for a supported feature | Rich result eligibility |
| Organization, LocalBusiness | Homepage or location page with confirmed facts | Clear business details |
| FAQPage, HowTo | The page visibly shows that content | No Google rich result. Optional |
| DefinedTerm | A glossary page defines the term | No Google rich result. Optional |
| Speakable | English-language news in the United States | Beta feature for Google Assistant |

Use the `/schema` command to generate and validate markup.

### Organization with Comprehensive sameAs
Link all brand profiles for entity recognition:

```json
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "{brand}",
  "url": "{domain}",
  "sameAs": [
    "https://www.linkedin.com/company/{brand}",
    "https://twitter.com/{brand}",
    "https://www.facebook.com/{brand}",
    "https://www.youtube.com/{brand}",
    "https://en.wikipedia.org/wiki/{brand}",
    "https://www.wikidata.org/wiki/{entity_id}",
    "https://www.crunchbase.com/organization/{brand}"
  ]
}
```

## FAQ & Entity Optimization

### People Also Ask (PAA) Mining

```bash
# Discover questions and pages for source research
firecrawl search "{topic} FAQ" --scrape --limit 10 -o .seo/clients/{slug}/aeo/.firecrawl/paa-{slug}.json --json
firecrawl search "what is {topic}" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/whatis-{slug}.json --json
firecrawl search "how does {topic} work" --scrape --limit 5 -o .seo/clients/{slug}/aeo/.firecrawl/howdoes-{slug}.json --json
```

Use verified PAA questions or clearly tagged source-page questions to improve useful content.
1. Answer the question on the page where the reader needs it
2. Use a heading in the reader's words when it helps them scan
3. Give a direct answer, then the detail and evidence
4. Add a new page only for a separate reader task

### Entity-First Writing Style
- Define entities clearly on first mention
- Use consistent terminology (don't switch between "AI search" and "answer engines" randomly)
- Link entities to their canonical references
- Use structured data to disambiguate entities

## Brand Authority Signals Audit

Check these authority indicators:

| Signal | How to Check | Status |
|--------|-------------|--------|
| Wikipedia page | `firecrawl search "{brand} wikipedia" --limit 3` | Present / Absent / Stub |
| Wikidata entry | `firecrawl search "wikidata {brand}" --limit 3` | Present / Absent |
| Knowledge Panel | Inspect an actual scoped result or DataForSEO knowledge-graph item | Observed / Absent in sample / Unmeasured |
| Social profiles verified | Check LinkedIn, Twitter/X, Facebook, YouTube | All present / Gaps |
| News coverage | `firecrawl search "{brand}" --sources news --limit 10` | Recent / Stale / None |
| Industry mentions | `firecrawl search "{brand} {industry}" --limit 10` | Strong / Moderate / Weak |
| Schema Organization | Scrape homepage for Organization schema | Present / Incomplete / Missing |
| sameAs links | Check if Organization schema links to all profiles | Complete / Incomplete |

## Brand SERP Management

Analyze what appears when someone searches the brand name:

```bash
firecrawl search "{brand_name}" --scrape --limit 20 -o .seo/clients/{slug}/aeo/.firecrawl/brand-serp.json --json
```

### Audit the First Page

For each scoped observed result, retain its rank. For Firecrawl discovery, label ordering as discovery order.

| Position | URL | Type | Sentiment | Owned? |
|----------|-----|------|-----------|--------|
| 1 | example.com | Homepage | Positive | Yes |
| 2 | linkedin.com/company/... | Social | Positive | Yes |
| 3 | yelp.com/biz/... | Review | Mixed | No (but manageable) |
| ... | ... | ... | ... | ... |

**Goals:**
- Own positions 1-5 with: homepage, social profiles, blog, about page
- Monitor positions 6-10: review sites, press, directories
- Flag negative results and develop strategy to push them down
- Ensure Knowledge Panel is accurate and complete

### Brand SERP Optimization

1. **Claim and optimize all social profiles**: LinkedIn, Twitter/X, Facebook, YouTube, Instagram, Pinterest, TikTok (whichever are relevant)
2. **Optimize for branded keywords**: Ensure homepage title includes brand name, about page ranks for "about {brand}"
3. **Review management**: Draft context-aware replies and neutral requests for honest customer feedback
4. **Press and PR**: Create newsworthy content that generates branded press mentions
5. **Knowledge Panel**: Submit edits via Google if panel exists, build entity signals if it doesn't

## Per-Page AEO Checklist

Check eligibility first. If the page is blocked, not indexed or not allowed to show a snippet, fix that before you score it.

Use the weights below as a content-readiness checklist. Show applicability and evidence coverage. The checklist does not measure engine visibility or guarantee citations. Version 1.3.0 replaced the points for FAQ markup, speakable markup and a 50-word opening, so do not compare its totals with older scores.

| Factor | Check | Points |
|--------|-------|--------|
| Clear answer near the start | Does the opening answer the reader's main question? | 15 |
| First-hand evidence | Does the page add experience, original data, tests or photos? | 20 |
| Follow-up questions covered | Does the page answer what the reader needs next, in any format? | 10 |
| Accurate, current facts | Are facts correct, dated where needed, and easy to verify? | 15 |
| Sources cited | Does content link to studies or official sources for its claims? | 10 |
| Author or reviewer | Is there a named person with relevant experience? | 10 |
| Helpful formats | Do lists, tables, images or video make the answer easier to use? | 10 |
| Clear entity facts | Are the brand, people and products named consistently, with Organization `sameAs` to official profiles? | 5 |
| Honest dates | Do the dates match real publication and substantial changes? | 5 |

**Total: 100 points**

Grade: A (85-100), B (70-84), C (55-69), D (40-54), F (< 40)

---

## Enhanced AEO Discovery (AI Question Discovery)

The `/enhance-aeo` command collects attributable questions, connects them to independent AI prompt samples and checks crawler controls. The [provider routing](../../references/provider-routing.md) guide explains optional DataForSEO and Firecrawl. Questions discovered in search and communities are useful candidates for buyer prompts. Source any claims about actual buyer language or specific engine output.

### Module 1: People Also Ask (PAA) Chain Mining

Use People Also Ask as a question discovery source. Record the actual SERP feature when available, and verify relevance against other buyer evidence.

Search patterns:
- `{keyword}` — direct PAA boxes
- `what is {keyword}` — definitional questions
- `how to {keyword}` — procedural questions
- `why {keyword}` — reasoning questions
- `{keyword} vs` — comparison questions

Extract and deduplicate all PAA questions, group by intent.

### Module 2: Google Autocomplete Mining

Use a recorded autocomplete response to identify actual completions. These modifier patterns generate candidate queries until verified.
- `{keyword} + [a, how, best, for, can, should, is]`

Cross-reference observed questions with PAA and buyer evidence. Count independent source support rather than repeated searches.

### Module 3: Reddit & Quora Question Mining

Use questions from these platforms as concrete examples of buyer vocabulary and constraints.

Search patterns:
- `site:reddit.com {keyword}` — Reddit threads
- `site:quora.com {keyword}` — Quora questions
- `reddit {keyword} recommendations` — Purchase intent
- `reddit best {keyword}` — Comparison intent

Extract: thread titles (= questions), top-voted answers (responses and context), brand mentions, pain points, decision criteria.

### Module 4: AnswerThePublic-Style Question Mapping

Build a complete question tree using all question word variations:
- who, what, when, where, which, without, with, near me

Creates a visual question map showing all angles people approach the topic from.

### Module 5: AI Visibility Testing

Compare roughly five sourced prompts across directly observed surfaces using [Prompt Tracker](../prompt-tracker/SKILL.md). Keep normal source discovery separate. Show date, locale, model or surface, complete and known-source counts, cited links, brand mentions, and evidence paths. Examine page traits as hypotheses to check in follow-up runs.

### Module 6: Crawler and AI Controls

Check which search crawlers can reach the site, which training controls are set, and which page controls limit snippets. Use the control table in [search guidance](../../references/search-guidance.md) for the effect of each one.

### Master Question List

After modules 1-5 complete, compile a deduplicated master list:
- Total unique questions across all sources
- Ranked by buyer fit and independent source corroboration
- Tagged with actual source and observed versus generated status
- Tagged with intent: Informational, Commercial, Navigational, Transactional
- Tagged with status: Answered on your site / Not answered / Partially answered

### Action Plan Output

1. Crawler or AI settings that conflict with the owner's intent
2. Priority unanswered buyer questions with supporting evidence
3. Top 5 existing pages to improve with evidence, clearer answers or corrected facts
4. Structured data for visible content that a supported feature can use
5. Content gaps where recorded samples cite competitors
6. Reddit or Quora discussions where someone from the business can help and disclose the relationship

---

## llms.txt (optional)

`llms.txt` is a proposed Markdown file at the site root that lists the most useful pages for language models. It does not allow or block anything.

- Google Search ignores it. It gives no benefit and causes no harm there.
- Do not score it, call its absence a problem, or sell it as AI visibility. If the client asks, explain what is known.
- It can help when a client's own users or tools load documentation into an AI assistant. That mainly applies to documentation, API and developer sites.

If the client wants one, save a draft to `.seo/clients/{slug}/aeo/llms.txt`:

```markdown
# {Brand or product name}

> {One to three sentences: what it is and who it is for.}

## Docs
- [Getting started]({url}): {one-line description}
- [API reference]({url}): {one-line description}

## Optional
- [About]({url}): {one-line description}
```

Use canonical URLs that return HTTP 200, keep the list short, and tell the client to update it when those pages change. If `/llms.txt` returns HTML with HTTP 200, the server is sending the app shell instead of the file.

---

## Grok and X

Grok can search [X posts](https://docs.grok.com/developers/tools/x-search) and [the web](https://docs.grok.com/developers/tools/web-search). Those pages describe the search tools. They do not say how Grok ranks sources, so test any tactic with recorded answers.

1. Publish useful findings on X from the brand's official account and link the source page.
2. Answer real questions in the client's field from an identified account.
3. Put the site URL in the X profile, and add the profile to Organization `sameAs`.
4. Record Grok answers in [Prompt Tracker](../prompt-tracker/SKILL.md) as a manual target, and judge changes from those records.

---

## Gemini

The Gemini app is separate from AI Overviews and AI Mode in Search.

1. Check `Google-Extended`. A block stops the site's content from grounding answers in Google AI products outside Search. It does not affect Search.
2. Keep the page eligible for Google Search. Grounding uses content from the Google Search index.
3. Keep the Business Profile and Merchant Center data accurate for local and product questions.
4. Record Gemini answers in [Prompt Tracker](../prompt-tracker/SKILL.md). Do not infer them from AI Overviews.

---

## Claude

Anthropic documents three crawlers with separate roles:

| User agent | Effect of a block |
|------------|-------------------|
| `Claude-SearchBot` | Can reduce visibility and accuracy in Claude search results |
| `Claude-User` | Claude cannot open the page when a user asks about it |
| `ClaudeBot` | Keeps future content out of model training. It does not control search |

```bash
curl -sS --max-time 30 "{domain}/robots.txt" | grep -i -A3 claude
```

A rule under `User-agent: *` also applies when no Claude group exists. Read the whole file, and check firewall rules when the logs show blocked requests.

---

## YouTube and Video

Google Search can show relevant video, and its AI features can too.

1. **Make the video useful first**: show the task, the product or the test. A clip that only reads an article adds little.
2. **Title and description**: say what the video shows. Link the related page.
3. **Timestamps**: add times and clear labels in the YouTube description. Google uses them for key moments.
4. **Captions**: correct the automatic captions, especially names, numbers and product terms. Put a transcript on the page when readers need it.
5. **Embed**: place the video where it helps the reader. For Google video features from the client's own site, give the video its own watch page with VideoObject markup. Google does not show those features for a page where the video only supports the text.
6. **Measure**: add the channel as a platform property in Search Console to see its clicks and impressions in Search and in AI features.

```json
{
  "@context": "https://schema.org",
  "@type": "VideoObject",
  "name": "{video title}",
  "description": "{what the video shows}",
  "thumbnailUrl": "{thumbnail-url}",
  "uploadDate": "{date with time zone}",
  "duration": "PT{M}M{S}S",
  "embedUrl": "{embed-url}"
}
```

---

## Voice Assistants

This plugin has no measurement source for voice answers. Treat voice as a side benefit of clear answers and correct local data.

1. Keep hours, phone, address and services correct in Google Business Profile, Apple Maps and Bing Places.
2. Answer spoken-style questions such as "how much does {service} cost?" on the page that covers the service.
3. Read the key answer aloud. Shorten it if it is hard to follow.
4. Use speakable markup only for English-language news in the United States.

---

## AI Citation Monitoring

Use two kinds of evidence and keep them apart.

| Evidence | Use it for |
|----------|------------|
| [Prompt Tracker](../prompt-tracker/SKILL.md) records | Exact answers, mentions and sources for about five fixed prompts on each surface |
| Search Console generative AI reports | Clicks, impressions, CTR and impression share for Google AI features |

Do not use Firecrawl web results as proof of an AI answer or a citation.

### Monthly Scorecard

Save it to `.seo/clients/{slug}/aeo/monitoring/scorecard-{year}.json`:

| Prompt | Surface | Date | Sources known? | Client cited | Cited URL | Competitors cited | Change on a matching sample |
|--------|---------|------|----------------|--------------|-----------|-------------------|-----------------------------|
| prompt 1 | Google AI Overview | {date} | Yes | Yes | /blog/post | competitor.com | New citation |
| prompt 2 | ChatGPT | {date} | Unknown | — | — | — | Not comparable |

### Accuracy Checks

When an answer describes the brand, check the product description, prices, availability and dates. Save the result to `monitoring/brand-audit-{date}.json`. If the answer is wrong:

1. Find the page that the answer cites. If the client's page is wrong or unclear, correct it and request a recrawl.
2. If the client's page is right and Google misread it, use the Feedback link below the answer.
3. If another site is wrong, ask its owner for a correction and give the evidence.
4. Follow the site's own rules for Wikipedia and Wikidata, and disclose the relationship.
5. Keep the Search Console Removals tool for urgent cases. It hides the page from all of Google Search for about six months.

### Citation Gap Response

If a competitor is cited and the client is not, for the same prompt:

1. Read the cited page and note what it offers that the client's page lacks.
2. Check that the engine's search crawler can reach the client's page.
3. Run `/content-brief {keyword}` to plan what the client can add from its own experience.
4. Retest the same prompt, surface and settings after the change.
