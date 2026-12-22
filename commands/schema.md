---
description: Generate valid JSON-LD structured data for a page
argument-hint: "[url] [schema-type]"
---

# Generate JSON-LD Schema

1. Resolve client or standalone context and inspect existing raw HTML, rendered content and metadata. Use `firecrawl scrape "{url}" --format markdown,rawHtml,links --json` where available.
2. If schema type is provided, generate that specific type. If not, auto-detect the best type based on page content:
   - Homepage → Organization + WebSite using confirmed site identity
   - Service page → LocalBusiness or Service
   - Product page → Product, with AggregateRating only for eligible verified reviews about that product
   - Blog post → Article (with author, dates, publisher)
   - FAQ page → FAQPage (extract Q&A pairs from content). Google shows no FAQ rich result
   - How-to / tutorial → HowTo (extract steps). Google shows no HowTo rich result
   - About page → Organization (with sameAs social links)
   - Contact page → LocalBusiness (with address, phone)
3. Also generate BreadcrumbList schema for any page with clear navigation hierarchy
4. Reconcile the draft with existing JSON-LD so entity IDs and facts agree. Validate JSON syntax, schema types and properties against current primary docs. Verify required properties for any supported search feature and visible-page consistency. Use the feature notes in [evidence sources](../references/provider-routing.md).
5. Save to `.seo/clients/{slug}/technical/schema-markup/{page-slug}.jsonld`
6. Display the generated JSON-LD and instructions for adding it to the page (paste in `<head>` inside `<script type="application/ld+json">`)

## Evidence and handoff

Use [evidence sources](../references/provider-routing.md) and [search guidance](../references/search-guidance.md). Do not promise AI visibility from markup. Do not add review stars for a business's own reviews of itself. Verify the proposed properties against the visible page and actual brand identity. Use markup for real site features and verified first-party facts. Check syntax and current documented search eligibility independently.
