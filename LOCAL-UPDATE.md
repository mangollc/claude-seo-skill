# SEO AEO Pro 1.4.2

Version 1.4.2 keeps every row and item of long tables and roadmaps in the PDF report. Version 1.4.1 corrected the layout of that report and added the optional pages. Version 1.4.0 added a helper for Search Console exports to version 1.3.0, which merged the 1.1.1 local update with the 1.2.0 source. The plugin has 18 commands, seven skills that start on their own, and the seven guided workflows below.

| Guided workflow | Command |
| --- | --- |
| Server, rendered page, content, query and delivery review | `/seo-aeo-pro:seo-review` |
| Buyer questions, intent, rank, gaps and a prompt set | `/seo-aeo-pro:buyer-research` |
| Brief, SME interview, draft, claim review and repurposing | `/seo-aeo-pro:content-pipeline` |
| Comparison, alternatives, use case, integration, definition and data-study drafts | `/seo-aeo-pro:page-builder` |
| Decay, CTR, links, merges and measurement | `/seo-aeo-pro:search-actions` |
| Roundups, placements, outreach and review drafts | `/seo-aeo-pro:mentions-and-reviews` |
| Captured ChatGPT, Gemini, Claude, Perplexity and manual surfaces | `/seo-aeo-pro:prompt-tracker` |

Read the [workflow comparison](references/workflow-coverage.md), [evidence sources for every command](references/provider-routing.md), [search guidance](references/search-guidance.md), [Search Console exports](references/search-console.md) and [templates](references/review-templates.md).

## Data sources

Firecrawl handles web discovery and page retrieval. DataForSEO is optional across the plugin. One DataForSEO account can supply Google SERPs and keyword metrics, ChatGPT and Gemini web samples, and Claude and Perplexity model API samples. Backlink summary requires access to the Backlinks product. Source documented metrics and actual engine observations separately from keyword ideas and content suggestions. [DataForSEO coverage](https://dataforseo.com/help-center/what-is-llm-scraper-api-and-what-data-does-it-provide)

No direct model-provider credentials are necessary for these integrations. For the exact answer displayed in Claude.ai, ChatGPT, Gemini, Google AI Mode, AI Overviews or Bing Copilot, manually record an observation for that actual interface. Use the same explicit market, mode, prompt, and model settings across repeats. Use Search Console and Bing reports as separate aggregate signals.

### Track an exact question

1. From the project where the client lives, use `/seo-aeo-pro:prompt-tracker init <client> <file>` with a copy of the [example config](references/prompt-config.example.json). Replace the example brands, location and question with real buyer data. Choose about five repeatable prompts. For manual-only operation use targets with `"source":"manual"`. For Claude or Perplexity model API samples set `"source":"dataforseo-model"`, the engine, an exact model found in DataForSEO's supported model list, `"market":"US"` (or your two-letter market), language and `"searchMode":"web"`.
2. For a manual capture use `/seo-aeo-pro:prompt-tracker record <client> <prompt> <manual-target> <file>` with the actual answer and visible citation URLs using the [example observation](references/prompt-observation.example.json). `[]` signifies checked with zero visible citations. `null` means sources could not be checked. Use a fresh chat and a consistent profile. The plugin stores exact inputs, answers, original citation URLs and normalized source URLs locally. Include the actual selected model in a manual target where it is known.
3. For provider collection use `/seo-aeo-pro:prompt-tracker collect <client> all all` to preview. Once the user requests paid execution, append `--execute`. Set `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` in the local shell. Each prompt/profile/week keeps a request record and the resulting status. For an authorized retry of a failed, partial or unresolved attempt, preview `collect <client> <prompt> <target> --retry <attempt-id>`, then append `--execute`. A batch retry skips completed surfaces and identifies targets that need initial collection. To measure a change again in the same week, use `--retest <attempt-id>`, preview, and then execute. This creates another sample even when the weekly collection already completed. Reuse the same attempt ID when resuming to preserve its outcome and avoid another billable call. A new retest ID creates a separate paid sample. Check task diagnostics before a new attempt after an uncertain provider outcome. Use public, non-sensitive prompts for provider collection.
4. Use `/seo-aeo-pro:prompt-tracker report <client>` for this week versus last week, or pass two UTC Monday dates. Open records under `.seo/clients/<client>/aeo/prompt-tracker/observations/`. See known-source coverage, brand mentions and links for each surface. Weekly reports select the latest completed sample and show attempts and later failures. Individual archives remain available for same-week comparisons. Read the week-completion flags and keep open weeks marked in progress. The report returns a comparison reason when either model is unknown, changed, or has no completed matching sample. Each answer is a sample for those prompts. The tracker adds `/.seo/` to the local project `.gitignore`. Keep client evidence private.

Failed or partial collection exits with status 2 and retains useful evidence. Input or configuration errors exit with status 1. Preview and already-completed collection can be read without provider credentials.

The tracker, search-evidence and search-console helpers require Node.js 22+. All commands retain their AI and Firecrawl path and existing report filenames. The scripts make requests only when explicitly run with `--execute`. The search-console helper makes no requests.

## Changes in 1.4.2

| Area | Change |
| --- | --- |
| Long tables and roadmaps | They now continue on the next PDF page. Before, the PDF left out what did not fit on one page. Roadmap text no longer runs into the footer. |
| Table cells | A cell shows all of its text. Before, it stopped after three lines. A long address breaks inside its column. |
| Row status | A status other than `good`, `warn` or `bad` gives a grey label. Before, it stopped the HTML report. |
| Limit | One table row must fit on one PDF page. A cell can hold about 50 lines. |

## Changes in 1.4.1

| Area | Change |
| --- | --- |
| Power report layout | Section names no longer run under the score labels. A long summary moves the section list down. Priority fixes wrap before they reach the impact label. |
| Power report pages | The report data can hold `extra_pages`: tables and a roadmap that come after the sections. A comment in `scripts/generate_power_report.py` gives the format. The status of a table row must be `good`, `warn` or `bad`. |
| Limit of these pages | Each table or roadmap fills one PDF page, which holds about 27 table rows. The PDF leaves out what does not fit. The HTML report shows everything. |
| Search Console helper | It now also runs when the plugin folder is a link. Before, it printed nothing. |

## Changes in 1.4.0

| Area | Change |
| --- | --- |
| Search Console | New helper `scripts/search-console.mjs`. It reads the CSV files that a user downloads from the performance report. It needs no Google sign-in. |
| Two periods | It compares the site, each query and each page. It splits each click change into impressions, position and CTR. |
| One period | It finds pages with a low CTR for their position, queries in positions 4 to 20, and queries with several landing pages. |
| Workflows | `/search-actions`, `/cannibalization`, `/content-decay` and `/report` use the helper when an export is available. |
| Client data | Saved results go to `search-console/` in the client folder. |

## Changes in 1.3.0

| Area | Change |
| --- | --- |
| Commands | Added from 1.2.0: `/power_report`, `/competitor-compare`, `/content-brief` and `/quick-win`. |
| Skills | Added from 1.2.0: `seo-competitor`, the JavaScript SEO audit, and sections for Grok, Gemini, Claude, video, voice and monthly AI monitoring. |
| Evidence | The 1.2.0 commands now follow the 1.1.1 evidence rules. They no longer read a Google rank or an AI citation from a Firecrawl search. |
| Client data | New clients use `.seo/clients/{slug}/`. Folders that 1.2.0 created in `Clients/` still work where they are. |
| Google guidance | New [search guidance](references/search-guidance.md), checked on 2026-12-22, with a source link for each rule. |
| Removed advice | Word count targets, keyword density, character limits as faults, `llms.txt` as an AI visibility service, FAQ and HowTo markup as quick wins, dynamic rendering for bots, and AI ranking claims without a source. |
| Scores | The page rubric, the AEO checklist and the technical audit weights changed. Run a new baseline before you compare scores with an older version. |

## Changes in 1.1.1

| Area | Correction |
| --- | --- |
| Provider evidence | Missing keyword metrics, incomplete SERPs, partial citations and failed requests retain explicit status and useful evidence. |
| Prompt collection | Named retries and retests support recovery and repeated measurement while preserving earlier outcomes and preventing duplicate calls with the same ID. |
| Reporting | Model and profile compatibility, open-week status and citation coverage qualify comparisons. |
| Existing workflows | Corrected client preservation, source attribution, raw HTML checks, current search-feature eligibility and stale guidance across commands and skills. |

Verification used 94 automated tests with fixture data and four generated reports. The Search Console helper also ran on public sample exports. Live provider calls remain unverified. After installing this update, restart open Claude Code sessions to load it.
