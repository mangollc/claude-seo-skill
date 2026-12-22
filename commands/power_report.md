---
description: Run a full SEO + AEO + AIO + GEO + SXO audit end-to-end and produce a branded, color-coded PDF + HTML report
argument-hint: "[domain or client-name] [competitor-domain (optional)]"
---

# Power Report — The $10k Agency Audit

Runs a five-dimension search-visibility audit, scores each dimension separately, and renders a branded AppDesign360 PDF + HTML deliverable that shows **what's good, what's broken, and what needs fixing**. Follow [evidence sources](../references/provider-routing.md) and [search guidance](../references/search-guidance.md).

The five dimensions:
- **SEO** — classic organic visibility (technical, content, keywords, backlinks, local)
- **AEO** — how well pages answer real questions (clear answers, evidence, observed answer features)
- **AIO** — Google AI Overviews and AI Mode (eligibility, controls and measured visibility)
- **GEO** — ChatGPT, Perplexity, Gemini, Grok and Claude (crawler access, entity facts and recorded answers)
- **SXO** — search experience (Core Web Vitals, UX, conversion path)

---

## Step 1: Load Context

1. Load client context from `.seo/`. If the domain doesn't match a client, run standalone against the provided domain
2. Pull target keywords from client config; if none, infer 8-12 from the homepage and key pages
3. Note any competitor domain provided, for the AIO and GEO comparison
4. List the evidence that is available: Search Console, DataForSEO, Prompt Tracker records, PageSpeed Insights. Say what is missing

## Step 2: Run the Five Audits

Run as much in parallel as possible. Reuse the existing skills:

### SEO (weight: 30%)
Use the **seo-technical-audit**, **seo-content**, and **seo-keywords** skills. Cover:
- Crawlability (robots.txt, sitemap, status codes), HTTPS/security headers
- Titles, descriptions, canonicals, structured data validity
- Internal linking, image optimization, mobile, JavaScript SEO
- Content coverage and first-hand evidence on key pages, with on-page scores
- Keyword coverage. State ranks only from Search Console, DataForSEO or a rank export

### AEO (weight: 20%)
Use the **seo-aeo** skill's per-page checklist. Cover:
- Main questions answered clearly, near the start of the page
- First-hand evidence, sources and named authors
- Useful lists, tables, images or video
- Featured snippets and People Also Ask, only where a scoped result shows them

### AIO (weight: 15%)
Cover:
- Eligibility: indexed, can show a snippet, included in Search generative AI features
- Search Console generative AI performance report: clicks, impressions, CTR and impression share
- Observed AI Overviews for the target keywords: client cited, competitor cited, date and market
- Citation rate = samples that cite the client / completed samples with known sources. Print both numbers

### GEO (weight: 15%)
Use the **seo-aeo** skill's engine sections. Cover:
- Access for the search crawlers (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`) and user visits. List the training controls (`GPTBot`, `ClaudeBot`, `CCBot`, `Google-Extended`) as the owner's choice, without a penalty
- Accurate entity facts: Organization `sameAs`, official profiles, consistent names
- Prompt Tracker results for branded and category prompts

### SXO (weight: 20%)
Search Experience Optimization covers the visit after the click:
- **Core Web Vitals**: LCP, CLS, INP (use the seo-technical-audit CWV method)
- **UX signals**: clear navigation, readable typography, no intrusive interstitials, mobile tap targets, a back button that works
- **Conversion path**: clear above-the-fold CTA on money pages, working forms, visible trust signals (reviews, contact, security)
- **Next steps**: related-content links and logical page depth

## Step 3: Score Each Dimension (0-100)

Score each dimension from the checks that ran, using its skill's rubric. For dimensions without a numeric rubric, use:

| Band | Score | Meaning |
|------|-------|---------|
| Strong | 80-100 | Working well; protect and maintain (green) |
| Needs Work | 60-79 | Functional but leaving value on the table (amber) |
| Critical | 0-59 | Broken or absent; urgent (red) |

- Readiness and visibility are different. If no AI answers or Search Console AI data were collected, score AIO and GEO on eligibility, access and entity facts only. Start that section's summary with "Readiness only; visibility not measured."
- Leave a dimension out of `sections` when none of its checks could run.
- Never turn missing data into a zero or a "broken" item.
- The scores are this plugin's own rubric. Do not describe them as Google scores.

**Composite score** = weighted average of the scored dimensions: `SEO×0.30 + AEO×0.20 + AIO×0.15 + GEO×0.15 + SXO×0.20`, rounded. If a dimension is left out, divide by the sum of the remaining weights.

For each dimension, collect:
- **good[]**: concrete things working (short, specific phrases)
- **broken[]**: concrete problems found, each with evidence on file
- **fixes[]**: prioritized actions, each `{ "action": "...", "impact": "high|medium|low", "effort": "high|medium|low" }`

Do not list these as problems or fixes: a missing `llms.txt`, missing FAQPage or HowTo markup, word counts, or title length alone.

Keep each item to one concise line. The report displays the top 6 good, 6 broken and 7 fixes per section, and the rest stay in the JSON.

## Step 4: Compile the Report JSON

Write to `.seo/clients/{slug}/reports/power-report-{date}.json` in this exact schema (consumed by the generator):

```json
{
  "client": { "name": "Client Name", "domain": "client.com", "date": "YYYY-MM-DD" },
  "composite_score": 71,
  "executive_summary": "2-4 sentence plain-English summary: overall state, biggest opportunity, top priority, and what was not measured.",
  "sections": [
    {
      "key": "SEO",
      "name": "Search Engine Optimization",
      "score": 82,
      "summary": "One-line characterization of this dimension.",
      "good": ["...", "..."],
      "broken": ["...", "..."],
      "fixes": [ { "action": "...", "impact": "high", "effort": "medium" } ]
    }
  ]
}
```

Add one object for each scored dimension, in this order: SEO, AEO, AIO, GEO, SXO. The file must be valid JSON without comments.

## Step 5: Generate the Branded Deliverables

Run the generator (bundled with the plugin):

```bash
python3 "${CLAUDE_PLUGIN_ROOT}/scripts/generate_power_report.py" \
  --data ".seo/clients/{slug}/reports/power-report-{date}.json" \
  --out-pdf ".seo/clients/{slug}/reports/power-report-{date}.pdf" \
  --out-html ".seo/clients/{slug}/reports/power-report-{date}.html"
```

If `${CLAUDE_PLUGIN_ROOT}` isn't set (running from the repo directly), use `scripts/generate_power_report.py`.

This produces:
- A **PDF** — branded with the AppDesign360 logo + navy/green palette, color-coded green/amber/red (cover with composite score ring, executive summary page, one detailed page per dimension)
- A **self-contained HTML** — same report, ready to preview

Requires Python 3 with `reportlab` and `Pillow`. If either is missing, tell the user and give the install command. To re-skin branding, edit the `BRAND` block at the top of the generator.

## Step 6: Deliver

1. Report the composite score and the section scores inline (with their color band: Strong / Needs Work / Critical), and name anything not measured
2. Summarize the top 3-5 highest-impact / lowest-effort fixes across all dimensions
3. Offer to preview the HTML and to open the PDF
4. Offer follow-ups:
   - `/content-brief {keyword}` for the biggest content gaps surfaced
   - `/schema {url}` for invalid or missing structured data that a supported feature can use
   - `/quick-win` to action the fast fixes immediately
   - `prompt-tracker` to measure AI answers over time
   - Re-run monthly with the same checks to track each dimension's score
