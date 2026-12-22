# Search guidance

Checked on 2026-12-22. Use this file before giving advice on AI search, structured data, content plans, links, reviews, JavaScript or traffic drops. Every rule names its source page. If a recommendation depends on a rule and the check date is more than three months old, open the source page first. When a source page disagrees with a command or skill, follow the source page and tell the user.

Plugin scores are editorial heuristics. Google does not publish or endorse them.

## AI features in Google Search

Source: [Optimizing for generative AI features](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)

- AEO and GEO on Google are SEO. AI Overviews and AI Mode use the same index and the same core ranking systems.
- A page is eligible only when it is indexed and can be shown with a snippet, and when the site is included in Search generative AI features in Search Console. Eligibility does not guarantee display.
- Google Search does not use `llms.txt` or other special AI files. They neither help nor harm visibility on Google. A client can still keep one for other systems that read it.
- Structured data is not required for AI features, and no special schema exists for them. Keep it for supported rich results.
- There is no required page length, no need to split content into small pieces, and no need to rewrite text for AI or to cover every long-tail wording.
- Content that adds first-hand experience, original data or an expert view does better than a summary of what others already said.
- Separate pages for every query variation or fan-out query, made mainly to influence rankings or AI answers, fall under the scaled content abuse policy.
- Artificial brand mentions help less than they seem to. Google's ranking and spam systems both apply.
- Relevant images and video add further ways to appear. Merchant Center feeds and Business Profiles can supply product and local results.

## Controls for AI use

Sources: [Google generative AI controls](https://developers.google.com/search/docs/fundamentals/gen-ai-controls), [Google-Extended](https://developers.google.com/crawling/docs/google-extended), [OpenAI crawlers](https://developers.openai.com/api/docs/bots), [Anthropic crawlers](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler), [Perplexity crawlers](https://docs.perplexity.ai/docs/resources/perplexity-crawlers), [CCBot](https://commoncrawl.org/ccbot)

Search access and model training are separate choices. Report each control by its effect, and confirm the owner's intent before you call a block a fault. Some owners block training crawlers on purpose.

| Control | What it governs |
| --- | --- |
| `Googlebot` in robots.txt | Crawling for Google Search, which also feeds AI Overviews and AI Mode |
| Search generative AI control (Search Console setting) | Whether AI Overviews, AI Mode and AI features in Discover can use and show the site. The site stays in the rest of Search |
| `nosnippet`, `max-snippet`, `data-nosnippet` | Snippets and previews, including use as direct input for AI Overviews and AI Mode |
| `Google-Extended` in robots.txt | Model training, and grounding in Google AI products outside Search. It does not affect inclusion or ranking in Search |
| `GoogleOther` in robots.txt | Google's crawls for uses other than Search. It does not affect Search |
| `OAI-SearchBot` | Whether pages are shown in ChatGPT search answers |
| `GPTBot` | Training of OpenAI models |
| `ChatGPT-User` | Visits that a ChatGPT user triggers. robots.txt rules may not apply |
| `Claude-SearchBot` | Indexing for Claude search results |
| `Claude-User` | Retrieval when a Claude user asks a question |
| `ClaudeBot` | Training of Anthropic models |
| `PerplexityBot` | Whether pages appear in Perplexity search results. It is not used for model training |
| `Perplexity-User` | Visits that a Perplexity user triggers. It generally ignores robots.txt |
| `CCBot` | The public Common Crawl archive, which other organizations can use |

A firewall or bot rule can block a crawler that robots.txt allows. Check server or CDN logs when access matters.

## Content, titles and headings

Sources: [Helpful content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content), [SEO starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide), [Title links](https://developers.google.com/search/docs/appearance/title-link), [Snippets](https://developers.google.com/search/docs/appearance/snippet), [Generative AI content](https://developers.google.com/search/docs/fundamentals/using-gen-ai-content)

- Google has no preferred word count. Do not set a length target from competitor averages.
- Titles and meta descriptions have no length limit. Google cuts them to fit the device, so put the important words first. Character counts are display estimates.
- Titles need to be unique, descriptive and concise. Repeated keywords in a title or in the text are keyword stuffing.
- There is no ideal number of headings, and Google Search does not need them in strict order. A nested order still helps screen readers.
- E-E-A-T is not a ranking factor. Use it to review whether a page shows real experience and can be trusted.
- Change a page's date only when the content has changed substantially.
- AI-assisted writing is allowed. Many pages generated without added value for readers may break the scaled content abuse policy.
- You cannot mark a page as a [featured snippet](https://developers.google.com/search/docs/appearance/featured-snippets). Google selects them.

## Spam policies

Source: [Spam policies](https://developers.google.com/search/docs/essentials/spam-policies). They also cover attempts to manipulate generative AI answers in Search.

| Plan or tactic | Rule to apply |
| --- | --- |
| City, area or service page sets | Publish a page only when it has its own useful content for that place. Similar pages that funnel visitors to one destination are doorway abuse. |
| Topic maps, programmatic pages, question lists | One page for each distinct reader task. Many unoriginal pages made for rankings are scaled content abuse, whether a person or a tool wrote them. |
| Lists of cities, regions or keyword variants in page text | Keyword stuffing. |
| Paid links, sponsorships, products sent for coverage | Qualify the link with `rel="sponsored"` or `rel="nofollow"`. See [qualifying links](https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links). |
| Guest posts, press releases | Links with optimized anchor text in distributed articles are link spam. Use natural or branded anchors, and pitch for the readers. |
| Directories, link exchanges, partner pages | Low-quality directory links and excessive exchanges are link spam. |
| Rank checks | Automated queries to Google without permission break the policy. Use Search Console or a licensed data provider. |
| Scripts that change browser history | [Back button hijacking](https://developers.google.com/search/blog/2026/04/back-button-hijacking) has been enforced since 15 June 2026. |

Accordions and tabs that readers can open are not hidden text.

## Structured data

Sources: [Structured data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies), [Documentation updates](https://developers.google.com/search/updates)

- Mark up only what readers can see on the page.
- A structured data manual action removes rich result eligibility. It does not change web ranking.
- Google no longer shows FAQ rich results (May 2026), HowTo rich results or the sitelinks search box. Practice problem markup is also retired, and Dataset markup is used only in Dataset Search. The types can still describe real content for other consumers.
- [Speakable](https://developers.google.com/search/docs/appearance/structured-data/speakable) is a beta feature for news publishers, for English-language Google Home devices in the United States.
- VideoObject supports [video features](https://developers.google.com/search/docs/appearance/structured-data/video). For videos hosted on YouTube, put timestamps and labels in the YouTube description. A page needs to be a [watch page](https://developers.google.com/search/docs/appearance/video), with that video as its main purpose, to be eligible for video features.

## Reviews

Sources: [Review snippet rules](https://developers.google.com/search/docs/appearance/structured-data/review-snippet), [Google Maps review policy](https://support.google.com/contributionpolicy/answer/7400114)

- A business cannot get review stars in Search from reviews about itself on its own site when it uses LocalBusiness or Organization markup.
- Do not publish or mark up fake reviews, or incentivized reviews without a clear and prominent disclosure.
- Google Maps does not allow incentives for posting, changing or removing a review. A neutral request for an honest review is fine.

## JavaScript

Sources: [JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics), [Dynamic rendering](https://developers.google.com/search/docs/crawling-indexing/javascript/dynamic-rendering), [Crawlable links](https://developers.google.com/search/docs/crawling-indexing/links-crawlable), [Googlebot](https://developers.google.com/search/docs/crawling-indexing/googlebot)

- Google renders pages that return HTTP 200 and indexes the rendered HTML. The wait is often seconds and can be longer.
- JavaScript can set the title, the meta description, links and JSON-LD. Links need an `<a>` element with an `href`.
- Set the canonical in the initial HTML, and never let JavaScript change it to a different URL.
- A `noindex` in the initial HTML can stop rendering, so a script cannot reliably remove it.
- Server-side rendering or pre-rendering is still useful. It is faster, and many other crawlers do not run JavaScript.
- For Search, Googlebot reads the first 2 MB of each HTML, CSS or JavaScript file, measured uncompressed. It ignores the rest of the file.
- Dynamic rendering for bots is a workaround that Google does not recommend. Use server-side rendering, static rendering or hydration.

## Traffic drops, core updates and moves

Sources: [Core updates](https://developers.google.com/search/docs/ranking/core-updates), [Debugging traffic drops](https://developers.google.com/search/docs/monitor-debug/debugging-search-traffic-drops), [Search Status Dashboard](https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history), [Site moves](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes)

- Check the dashboard for core and spam updates before explaining a drop. Also check manual actions, technical errors, seasonality and demand.
- After a core update ends, wait a full week. Then compare that week with a week before the update started.
- A small drop, such as position 2 to 4, needs no drastic action. Do not rewrite pages that already perform well.
- Deleting content is a last resort for content that cannot be improved.
- For a domain move, use the Change of Address tool for every subdomain variant, including `www` and non-`www`.

## Measuring AI visibility

Sources: [AI insights in Search Console](https://developers.google.com/search/blog/2026/12/search-generative-ai-insights), [Traffic from Google Search](https://developers.google.com/search/docs/monitor-debug/identify-google-search-traffic), [Attribution and accuracy](https://developers.google.com/search/docs/fundamentals/gen-ai-attribution-factuality), [Third-party SEO tools](https://developers.google.com/search/docs/fundamentals/third-party-seo)

| Evidence | What it shows | Limits |
| --- | --- | --- |
| Search Console generative AI performance report | The property's clicks, impressions and CTR in AI Overviews, AI Mode and Discover | Google does not show individual AI queries |
| Search Console Insights, generative AI query groups | Grouped queries, impressions and an impression share in five bands | Needs more than 100 impressions for a share, and the rollout is gradual |
| Platform properties in Search Console | The brand's YouTube, Instagram, TikTok and X content in Search, including AI features | Each channel must be verified |
| `googsrc=ai-uk` in the landing URL | A click from an AI feature by a user in the United Kingdom | Other countries have no marker, and redirects can strip it |
| Prompt Tracker samples | The exact answer and sources for one prompt, surface and date | A sample. It is not a rate for the whole market |
| Third-party visibility scores | A vendor's estimate | Vendors have no access to Google's ranking data and cannot guarantee results |

Google Search sends only its origin as the referrer, so analytics cannot separate AI Overview clicks from other Google clicks outside that marker.

If an AI answer is wrong because the client's page is wrong or unclear, correct the page and request a recrawl. If the answer misreads the page, use the Feedback link below the answer. The Removals tool is for urgent cases only. It removes the page from all of Google Search for about six months.
