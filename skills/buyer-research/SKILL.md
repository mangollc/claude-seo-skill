---
name: buyer-research
description: Mine real buyer questions and search demand from permitted call transcripts, Search Console, communities, and keyword data. Turn them into briefs and a prompt set.
argument-hint: "[client-slug] [offer or seed topic]"
disable-model-invocation: true
---

# Buyer research

Follow [evidence sources](../../references/provider-routing.md) for client resolution, provider selection and local output. Apply [search guidance](../../references/search-guidance.md) when questions turn into pages: one page for each reader task, not one for each question. Honor the requested action or format, completing the relevant steps below.

1. Use provided or authorized sales/support transcripts and notes, Search Console exports, community discussions, and query/SERP data. Record each question with a source URL or transcript timestamp and date. Remove private identifiers and record publication permission for any customer quote. If a source is missing, label proposed questions as hypotheses.
2. In Search Console, find relevant high-impression pages and queries just outside strong positions. Use comparable date, country, and device windows. Pair unexplained query gaps with page inventory and SERP evidence. Use DataForSEO or equivalent keyword data for volume and rank when authorized. Record engine, locale, date, position, and matching landing URL.
3. Cluster by intent, buyer stage and existing page. Include plausible best, review, pricing, comparison, alternative, use-case, integration, year-specific, and English or local-language variants where buyers use them. Distinguish predicted query fan-out from engine-reported grounding queries. Keep the variants in the correct markets.
4. Classify each cluster as existing-page improvement, net-new page, consolidation review, or defer. Score by buyer fit, corroborated demand, feasibility and confidence. Map high-priority questions to a page format and brief using [review templates](../../references/review-templates.md).
5. Save evidence and the prioritized map under `research/` in the client folder. Nominate about five verbatim, recurring buyer prompts for `prompt-tracker`; retain the exact wording and source provenance.
