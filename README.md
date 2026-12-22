<p align="center">
  <a href="https://publishanswers.com"><img src="assets/publishanswers-logo.png" alt="PublishAnswers" width="320"></a>
  <br>
  <strong>Sponsored by <a href="https://publishanswers.com">PublishAnswers.com</a></strong>
</p>

# SEO · AEO · AIO · GEO · SXO

**Professional search-visibility toolkit for agencies — Claude Code plugin.** Version 1.4.1, updated December 22, 2026.

The plugin covers keyword research, technical audits, content, local SEO, backlinks, competitor analysis, AI search and client reports. You type a command, and Claude explains the result in plain language. You do not need SEO experience. Each client has its own folder, so agencies can run many clients at once.

- [Getting started](#getting-started)
- [Flagship report](#-flagship-power_report)
- [All commands](#all-commands)
- [Guided workflows](#guided-workflows)
- [Examples](#examples)
- [Evidence and Google guidance](#evidence-and-google-guidance)
- [Multiple clients](#managing-multiple-clients)
- [Questions](#frequently-asked-questions)

---

## Getting Started

### What You Need

1. **Claude Code**, the AI coding assistant from Anthropic. Install it from https://docs.anthropic.com/en/docs/claude-code

2. **Firecrawl**, which reads websites for most commands. Run these lines in your terminal:
   ```
   npm install -g firecrawl-cli
   firecrawl login --browser
   ```
   A browser window opens. Sign in there.

3. **For some features only:**
   - Python 3 with `reportlab` and `Pillow`, for the `/power_report` PDF
   - Node.js 22 or later, for the Prompt Tracker, DataForSEO and Search Console helpers
   - A DataForSEO account, for keyword metrics, Google ranks and AI answer samples
   - A Google PageSpeed Insights API key, for Core Web Vitals

### Install

Add this repository as a plugin marketplace, then install the plugin:

```
claude plugin marketplace add mangollc/claude-seo-skill
claude plugin install seo-aeo-pro@seo-aeo-pro
```

To use a copy on your computer, start Claude Code with `claude --plugin-dir "/absolute/path/to/seo-aeo-pro"`. Keep the `scripts/` and `references/` folders with the commands and skills.

### Set Up Your First Client

Open a terminal in your project, type `claude`, then run:

```
/seo-aeo-pro:new-client "Joe's Plumbing"
```

Claude reuses the details that you supplied and asks for missing client information. You can add competitors later.

---

## ⭐ Flagship: `/power_report`

Runs a complete five-dimension audit end-to-end, scores each dimension separately, and renders a **branded, color-coded PDF + HTML deliverable** — the kind of report an agency charges $10k for.

| Dimension | What it covers |
|-----------|----------------|
| **SEO** | Classic organic visibility — technical, content, keywords, backlinks, local |
| **AEO** | Answer Engine Optimization — clear answers, evidence, observed answer features |
| **AIO** | AI Overviews Optimization — eligibility and measured visibility in AI Overviews and AI Mode |
| **GEO** | Generative Engine Optimization — ChatGPT, Perplexity, Gemini, Grok, Claude |
| **SXO** | Search Experience Optimization — Core Web Vitals, UX, conversion path |

The report has a cover with the composite score, an executive summary, and one page for each dimension. Each page shows **what's working (green), what's broken (red), and prioritized fixes (amber)** with impact and effort tags. It also names anything that could not be measured. Branded for [appdesign360.com](https://appdesign360.com).

```
/seo-aeo-pro:power_report acme.com
```

---

## All Commands

### Setting Up

| Type this | What it does |
|-----------|-------------|
| `/seo-aeo-pro:new-client "Business Name"` | Set up a new client for tracking |

### Analyzing Your Website

| Type this | What it does |
|-----------|-------------|
| `/seo-aeo-pro:power_report yoursite.com` | Full SEO, AEO, AIO, GEO and SXO audit as a branded PDF and HTML report |
| `/seo-aeo-pro:audit https://yoursite.com` | Technical health check with a score out of 100 and a prioritized fix list |
| `/seo-aeo-pro:quick-win yoursite.com` | The top 10 fixes that take hours, ranked by impact and effort |
| `/seo-aeo-pro:score-page https://yoursite.com/page "your keyword"` | Score one page (0-100) and list what to fix |
| `/seo-aeo-pro:serp-preview https://yoursite.com/page` | Preview how a page can look in Google results |
| `/seo-aeo-pro:cannibalization "client-name"` | Find pages on your site that compete with each other |
| `/seo-aeo-pro:content-decay "client-name"` | Find older content that needs an update |

### Keywords and Competitors

| Type this | What it does |
|-----------|-------------|
| `/seo-aeo-pro:keywords "plumber austin" --local` | Find keywords for a local business |
| `/seo-aeo-pro:keywords "project management" --saas` | Find keywords for an online software company |
| `/seo-aeo-pro:topic-map "client-name" "main topic"` | Plan the pages for a topic and how they link |
| `/seo-aeo-pro:competitor-compare "client-name" competitor.com` | Compare your site with a competitor, side by side |

### Creating Content

| Type this | What it does |
|-----------|-------------|
| `/seo-aeo-pro:content-brief "your keyword"` | Write a researched brief for a new page or a refresh |
| `/seo-aeo-pro:schema https://yoursite.com/page` | Generate structured data that matches the page |
| `/seo-aeo-pro:gbp-calendar "client-name"` | Draft a month of Google Business Profile posts |

### AI Search Visibility

| Type this | What it does |
|-----------|-------------|
| `/seo-aeo-pro:aeo-check "Your Brand" "keyword1" "keyword2"` | Check recorded AI answers and page readiness |
| `/seo-aeo-pro:enhance-aeo "client-name" "topic"` | Find buyer questions, review AI answers and check AI crawler settings |
| `/seo-aeo-pro:brand-serp "Your Brand"` | See what appears when someone Googles your brand name |

### Reporting

| Type this | What it does |
|-----------|-------------|
| `/seo-aeo-pro:report "client-name"` | Generate a monthly SEO report |

---

## Guided Workflows

These workflows start only when you type them. [The workflow guide](LOCAL-UPDATE.md) explains each one and the data setup.

| Type this | What it does |
|-----------|-------------|
| `/seo-aeo-pro:seo-review` | Review a client site and produce an evidence-backed worklist |
| `/seo-aeo-pro:buyer-research` | Collect real buyer questions and turn them into briefs and test prompts |
| `/seo-aeo-pro:content-pipeline` | Brief, expert interview, draft and claim check |
| `/seo-aeo-pro:page-builder` | Plan comparison, alternatives, use case, integration, definition and data pages |
| `/seo-aeo-pro:search-actions` | Diagnose decay, low CTR, link gaps, merges and changes |
| `/seo-aeo-pro:mentions-and-reviews` | Find roundups, directories and review work, and draft outreach |
| `/seo-aeo-pro:prompt-tracker` | Record AI answers for fixed prompts and compare weeks |

## Skills That Start on Their Own

Claude loads these skills when your request matches:

- **seo-keywords** — keyword research, clustering, intent, topical authority, programmatic SEO
- **seo-technical-audit** — crawlability, structured data, Core Web Vitals, JavaScript SEO, cannibalization, hreflang
- **seo-content** — on-page scoring, E-E-A-T review, readability, featured snippets, content gaps and decay
- **seo-local** — Google Business Profile, NAP, citations, review responses, local keywords
- **seo-backlinks** — competitor link profiling, outreach plans, toxic links, monthly reporting
- **seo-aeo** — AI search across Google, ChatGPT, Perplexity, Gemini, Grok and Claude, plus video, voice, AI crawlers and citation monitoring
- **seo-competitor** — competitor profiles, SERP share, content gaps, technical and AI-visibility comparison

---

## Examples

### "I want to check if my website has SEO problems"

```
/seo-aeo-pro:audit https://mywebsite.com
```

You get:
- An overall health score (0-100)
- A breakdown by category
- A prioritized list of fixes, with the most important first

### "I want to find keywords my customers are searching for"

```
/seo-aeo-pro:keywords "emergency plumber austin" --local
```

You get:
- Keyword opportunities with their source, and clearly labeled candidates
- Provider metrics where available, and a difficulty estimate
- Priorities based on buyer fit and the available evidence
- Groups of related keywords that one page can serve

### "I want to score a specific page"

```
/seo-aeo-pro:score-page https://mysite.com/services "plumber austin"
```

You get:
- A score out of 100
- A breakdown: title, description, headings, first-hand evidence, wording, images, links and more
- The top fixes for the page

### "I need Google Business Profile posts for the month"

```
/seo-aeo-pro:gbp-calendar "joes-plumbing"
```

You get:
- 12-16 draft posts for the month
- A mix of tips, offers, updates and service highlights
- A suggested photo and call to action for each post

### "I want to know if AI search engines mention my brand"

```
/seo-aeo-pro:aeo-check "Joe's Plumbing" "best plumber austin" "emergency plumber near me"
```

You get:
- Available AI answers and their cited URLs, with source and date
- Page and brand readiness findings, including what was not measured
- Prioritized page improvements and prompts to test again

### "I want to know what people ask about my industry"

```
/seo-aeo-pro:enhance-aeo "joes-plumbing" "emergency plumber"
```

You get:
- Questions from search and communities, each with its source
- AI Overview and prompt evidence where it exists
- The state of your AI crawler settings and what each one does
- An action plan: questions to answer, pages to improve and gaps to fill

---

## Evidence and Google Guidance

The plugin separates what it measured from what it infers. A page found by Firecrawl is not a Google rank, and an ordinary web result is not an AI citation. If no source supplies a number, the report says "unmeasured". See [evidence sources](references/provider-routing.md).

The advice follows Google's Search documentation, checked on December 22, 2026. [Search guidance](references/search-guidance.md) lists each rule with a link to its source. Some examples:

| Topic | What the plugin does |
|-------|----------------------|
| AI Overviews and AI Mode | Checks that a page can be indexed and shown with a snippet, then looks for original, first-hand content |
| `llms.txt` | Treats it as optional. Google Search does not use it |
| FAQ and HowTo markup | Expects no rich result, because Google retired both |
| Length and keyword density | Does not score them |
| City pages and page templates | Asks for real content behind each page, to avoid Google's doorway and scaled content policies |
| AI crawlers | Reports search access and model training as separate choices |
| Google AI reporting | Uses the generative AI reports in Search Console |

---

## Works With Any Business Type

| Business Type | Example Commands |
|---------------|-----------------|
| **Local businesses** (plumbers, lawyers, dentists) | `/seo-aeo-pro:keywords "dentist chicago" --local` then `/seo-aeo-pro:gbp-calendar "client"` |
| **Online software (SaaS)** | `/seo-aeo-pro:keywords "project management tool" --saas` then `/seo-aeo-pro:topic-map "client" "project management"` |
| **Online stores** | `/seo-aeo-pro:audit https://store.com` then `/seo-aeo-pro:schema https://store.com/product` |
| **Blogs and content sites** | `/seo-aeo-pro:content-decay "client"` then `/seo-aeo-pro:score-page https://blog.com/post "keyword"` |

The plugin works in any terminal, including the built-in terminals of VS Code, Cursor and Windsurf. Type `claude`, then use the commands.

---

## Managing Multiple Clients

```
/seo-aeo-pro:new-client "Joe's Plumbing"
/seo-aeo-pro:new-client "Austin Dental Care"
/seo-aeo-pro:new-client "TechStart SaaS"
```

Each client has its own folder:

```
.seo/clients/{client}/
├── keywords/      # research, clusters, topic maps
├── technical/     # audits, structured data, crawl data
├── content/       # page scores, briefs, decay
├── local/         # Business Profile posts, citations, NAP
├── backlinks/     # link profiles, outreach
├── aeo/           # AI search analysis, prompt tracker, monitoring
├── competitors/   # competitor profiles and comparisons
├── quick-win/     # quick win lists
├── research/      # buyer questions
├── review/        # site briefs and worklists
├── authority/     # placements and mentions
├── search-console/ # calculations from Search Console exports
└── reports/       # power reports (JSON, PDF, HTML) and monthly reports
```

The plugin adds `.seo/` to `.gitignore`, so client data stays out of your repository. If you used version 1.2.0, your existing `Clients/{client-name}/` folders still work where they are.

Give a client name to the commands that accept one. Commands that take a URL find the matching client. Commands that take only a topic use the default client.

---

## Frequently Asked Questions

**Do I need to know SEO to use this?**
No. Type a command, and Claude explains the result and the next steps in plain language.

**Does this cost money?**
The plugin is free under the MIT license. You need a Claude Code subscription and a Firecrawl account, which has a free tier. DataForSEO is optional and charges for each request. The plugin previews those requests, and it sends them only after you approve.

**Can I use this for client work?**
Yes. It is built for agencies, and each client's data is kept separate.

**Does it change my website?**
No. It analyzes and recommends. You or your developer make the changes.

**What websites can it analyze?**
Any public website, including WordPress, Shopify, Wix and custom sites.

**Can it promise a ranking or an AI citation?**
No. No tool has access to Google's internal ranking data. The plugin shows evidence, a priority and a way to test each change.

**How is this different from Semrush or Ahrefs?**
Those services sell their own search databases. This plugin works from your site, public pages, your Search Console exports and optional DataForSEO data, and it writes the briefs, drafts and reports.

---

## Branding

`/power_report` deliverables are branded with AppDesign360 (logo + navy/green palette). To re-skin, edit the `BRAND` block at the top of [`scripts/generate_power_report.py`](scripts/generate_power_report.py) — swap the logo path and hex codes.

## Contributing

Found a bug or have an idea? Open an issue or a pull request on [GitHub](https://github.com/mangollc/claude-seo-skill).

---

© AppDesign360 · [appdesign360.com](https://appdesign360.com) · MIT License
