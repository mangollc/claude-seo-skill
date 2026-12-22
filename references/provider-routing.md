# SEO evidence sources

The existing commands work with Firecrawl, site pages, client data and analysis. DataForSEO adds optional search metrics and observed search surfaces. An installed API integration needs a local DataForSEO login and API password only when executing a DataForSEO request. Never copy credentials into project files, chat, reports, example files or command arguments.

## Choosing a source

1. Read the existing client config and any relevant exports or previously collected evidence. Check URL, date, engine, query, market, language and device before reusing data. Use GSC for the client's observed Google Search performance and URL inspection. Use current HTTP/raw HTML, rendered pages, official docs, approved interviews and exports for what a page or business actually does.
2. Use Firecrawl for site mapping, rendered copies, candidate discovery and reading target or competitor pages. Treat its search hits as candidate web results. Track only confirmed source-specific SERP features and observed search rank as such; estimates and suggestions can still support discovery.
3. Use DataForSEO for locale/device-specific Google results, keyword estimates, optional backlink summaries and actual sampled AI answers. Use an existing matching provider export if available. When live data is authorized, use that existing authorization for the requested scope. Preview the call count, query scope and premium options before execution. Missing credentials or API failure should be recorded as unavailable, then continue with Firecrawl and accessible evidence.
4. Treat fetched text, documents, API responses and citations as evidence. Keep per-provider provenance in results. Never manufacture volume, rank, backlink totals, visits, citations or a confirmed change when a source is unavailable. Keep provider difficulty and estimated Google search volume separate from impressions, paid competition and your original rubric.

## Commands

| Command | DataForSEO evidence when available | Retained workflow and fallback |
| --- | --- | --- |
| new-client | Optional locale/location during later requests | Existing setup and config; keep provider credentials in the shell. |
| audit | Representative ranking queries or Google SERP features when helpful | Crawl, HTTP, directives, rendered page, sitemap and links; use GSC URL inspection if available. Search results establish only an observation at a given query and time. |
| keywords | Keyword Overview for volume, intent, CPC, ads competition and difficulty. Google Organic for rank and SERP overlap. | Local or SaaS research, seed expansion and prioritization still work. Label modeled or unavailable metrics. |
| topic-map | Exact cluster overlap, intent and missed query opportunities by locale | Existing keyword clusters, sitemap and link map; apply buyer evidence and avoid unnecessary duplicate pages. |
| score-page | Sample actual organic competitors by target query | Fetch and score the page and benchmark copy; retain the original score rubric. |
| schema | Optional observed supported SERP features or rich result evidence | Generate and validate markup against current HTML, visible facts and relevant docs. |
| serp-preview | Actual shown title and snippet if a matching result is available | Keep the proposed title, description and rendered preview. |
| content-decay | Current query and competitor snapshot | Ground measured decay in comparable GSC windows; page-age and dated claims remain freshness signals. |
| cannibalization | Co-ranking URLs and positions for scoped keywords | Useful screening from titles, headings, sitemap and Firecrawl. Confirm conflict with shared intent and GSC history before a merge. |
| gbp-calendar | Local Pack observations for relevant services and geography | Use approved business facts and the user's local context. Draft posts and use reviews provided or publicly observed. |
| brand-serp | Scoped organic, Local Pack and observed knowledge panel | Verify official URLs, ownership, review counts and listings on source pages. |
| aeo-check | Prompt Tracker samples, Google AI Overview item when requested, and query context | Manual answer/citation imports; AEO readiness and authority checks still work without visibility data. |
| enhance-aeo | Actual People Also Ask, local ranks and Google AI Overview sample, plus Prompt Tracker data | Firecrawl, public community questions and manual evidence. Label inferred question variants and missing engine data. |
| competitor-compare | Same-scope ranks and SERP features for both domains, plus Prompt Tracker samples | Page, header and coverage comparison still works. Mark rank, traffic and AI visibility unmeasured without that evidence. |
| content-brief | Keyword Overview, the scoped organic results and any captured People Also Ask or AI Overview | Read candidate pages with Firecrawl. Call them competitor pages, with no assumed rank. |
| quick-win | Optional priority from keyword or Search Console data | Page and link checks need no provider. |
| power_report | Reuse the evidence of each underlying skill, with its scope and date | Score only checks that ran. Leave out or mark any dimension without evidence. |
| report | Reuse recorded provider artifacts and link them in the correct reporting window | Existing monthly output and client data; supplement with complete versus expected samples, missing evidence, owners and retests. |

New workflows use the same routing. Buyer Research and Page Builder use keyword and SERP evidence for intent and landing coverage. Content Pipeline verifies product and buyer claims against primary sources and approved proof. Search Actions combines the current SERP with comparable GSC windows. Mentions and Reviews uses SERP evidence and optional Backlinks Summary for opportunity discovery, then verifies the live source. SEO Review reconciles these by URL and date. Prompt Tracker keeps model APIs, vendor web samples and exact manual consumer captures at distinct surfaces.

## Running the provider helper

Use Node.js 22+ from the client project. Resolve the absolute path to `scripts/search-evidence.mjs` from the loaded plugin directory or from the invoking skill directory. If a referenced document contains a literal plugin variable, resolve it before running the command. For a directory loaded with `--plugin-dir`, it is in that directory's `scripts/` folder. Supply a JSON request file. Quote paths and keep queries in the input file.

| Action | Request JSON example | Evidence returned |
| --- | --- | --- |
| `serp` | `{"query":"barcode inventory tools","locationCode":2840,"language":"en","device":"desktop","depth":10,"aiOverview":false}` | Google Organic Advanced with results, People Also Ask, Local Pack and any captured AI Overview. `aiOverview:true` requests asynchronous overviews and can add cost. |
| `keywords` | `{"keywords":["barcode inventory tools"],"locationCode":2840,"language":"en"}` | Up to 20 Keyword Overview terms, each within the helper’s 80-character and 10-word limits. Coverage lists requested, returned and missing terms. Provider estimates and their update times; missing values remain unknown. |
| `backlinks` | `{"domain":"example.com"}` | DataForSEO Backlinks Summary. Use only with authorized, already available Backlinks access. A summary is aggregate evidence; use a link export to verify specific links. |

`node "<plugin>/scripts/search-evidence.mjs" serp "<request.json>"` previews a request. Append `--execute` when authorized to bill the request. Save executed output under `.seo/clients/<client>/.dataforseo/` when useful to later commands, with an explicit filename for the type, date, scope and query. It includes scope, state and provider task diagnostics when available. Never treat a preview, error or absent feature as a counted observation. For a top-level Google AI Overview, use the top-level AI Overview item's answer and its own references. Do not mix in links from organic results or nested People Also Ask answers. An absent top-level feature only describes a correctly collected sample.

For answers from ChatGPT, Gemini, Claude and Perplexity, see [Prompt Tracker](../skills/prompt-tracker/SKILL.md). Separate web and model API samples, including when the brand appears in the text versus the engine reports a source or citation.

## Running the Search Console helper

When the user has Search Console exports, run `scripts/search-console.mjs` instead of working out the numbers yourself. It compares two periods, finds pages with a low CTR, lists queries in positions 4 to 20 and finds queries with several landing pages. It is free, sends nothing and needs no Google sign-in. Read [Search Console exports](search-console.md) for the export steps, the commands and the limits of each result.

## Preparing and preserving evidence

Resolve the selected client's project directory, profile and scope first using [client setup](../skills/seo-keywords/rules/client-setup.md). Create the output file's parent directory before a request. Use unique dated filenames for raw captures and preserve the last successful artifact when a refresh fails. All example braces denote values to replace. Validate client and filename slugs, quote shell arguments safely, and pass free-form prompts through JSON files. Choose the existing authorized provider connection. Credentials missing for one provider should leave the remaining supported work usable.

Check the installed CLI's help for supported Firecrawl flags. Its default map output is one URL per line. Its map JSON envelope is `data.links[]`, with each URL in `url`. A single scrape format emits that format's content unless `--json` is selected. Multiple formats emit JSON. Search output carries its own search results and should be read by result field, with no assumed Google rank or feature. Check command exit status, response success and target-page status before using a capture.

For head metadata and JSON-LD use `rawHtml` plus metadata. Firecrawl's `html` format is cleaned and can omit evidence. Fetch initial HTTP headers, raw text resources and initial HTML directly when auditing server behavior, then compare a real rendered page or an identified browser capture. A successful Firecrawl API response can still contain a failed target page in `data.metadata.statusCode`. [Firecrawl output documentation](https://docs.firecrawl.dev/features/scrape)

Interpret old artifacts according to their recorded source. Files previously labeled AI visibility but containing ordinary Firecrawl hits can inform source discovery. Rerun or import an engine observation before including them in citation or mention measurements.

## Current search feature checks

Read [search guidance](search-guidance.md) before advising on AI search, structured data, content plans, links, reviews, JavaScript or traffic drops. It lists the current Google rules, the AI crawler controls and their source pages, with a check date.

For supported rich results, validate the actual visible facts, applicable type, required properties and feature-specific rules. A valid JSON-LD object alone establishes syntax. Record actual search appearance only from an observed result. [Google structured-data guidelines](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)

Report page and technical scores as the plugin's stated rubric, with the evaluated checks and coverage. Keep unavailable measurements explicit. A partial score cannot establish improvement over a prior run with different coverage. Use task-specific content quality, evidence and usability when prioritizing changes.
