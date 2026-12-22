---
name: seo-review
description: Review a client site across technical SEO, on-page SEO, demand, content, AI visibility, authority, analytics, and delivery. Produce an evidence-backed worklist.
argument-hint: "[client-slug] [URLs or scope]"
disable-model-invocation: true
---

# SEO review

Follow [evidence sources](../../references/provider-routing.md) for client resolution, provider selection and local output. Apply [search guidance](../../references/search-guidance.md) to every recommendation. Honor the requested action or format, completing the relevant steps below.

1. Resolve the existing client under `.seo/clients/`. Start with the client config, target buyers and locales, canonical host, conversions, competitors, and the pages and systems in scope. Record missing access. Create or update the shared site brief using [review templates](../../references/review-templates.md).
2. Review server behavior and rendered UI independently. For representative public URLs record HTTP status and redirects, crawl permissions, sitemap membership, initial HTML versus rendered titles/canonicals/headings/links, index directives, structured data that matches visible content, and linking paths. Confirm actual indexing via an authorized inspection result when available. With Search Console access, also check manual actions and the Search generative AI control. Include findings for navigation, headings, image alternatives, and mobile rendering where relevant.
3. Review the eight departments in [workflow coverage](../../references/workflow-coverage.md). Activate the relevant skills for deeper work. Join findings by URL, query or prompt, market and date. Check a sample that passed each material check so the worklist has a reproducible baseline.
4. Write `review/worklist.md` and `review/site-brief.md` in the chosen client folder. For each item include URL, evidence, impact, proposed change, owner, dependencies, approval status, and a measurable retest. Distinguish confirmed, inferred, and unmeasured findings. Do not write to a CMS or production system during a review.
5. Before handoff, verify the evidence links, ownership, approval gates, and success bar. Summarize what changed, what needs a decision, and what remains unmeasured.
