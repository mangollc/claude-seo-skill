---
description: Preview a page title and description, and assess documented rich result eligibility.
argument-hint: "[url]"
---

# SERP Preview

1. Resolve client or standalone output context, then collect the page metadata and raw HTML. Check the rendered page where available.
2. Extract: title tag, meta description, canonical URL, all schema markup
3. Render a clearly labeled proposed SERP preview. Character limits below are layout estimates, and the actual Google text can vary by query and device.
   - Title (truncated at 60 chars / ~580px with ellipsis if needed)
   - Display URL (domain > path breadcrumb format)
   - Meta description (truncated at 155 chars with ellipsis if needed)
4. Check rich result eligibility using current Google feature documentation, visible content, relevant properties and tests. Show eligible, ineligible or unverified for each supported feature. Treat markup validity, eligibility and actual displayed results as separate observations. Apply the feature notes in [evidence sources](../references/provider-routing.md).
5. Flag missing or misleading metadata, probable truncation, required properties for an applicable schema type, and missing images for shareable pages. Avoid creating a schema issue when no supported type fits.
6. Generate 3 optimized title tag alternatives and 3 meta description alternatives
7. Save the preview to `.seo/clients/{slug}/content/serp-previews/{url-slug}-preview.md` for a resolved client, then display the proposed preview, measured result if available, and evidence gaps.

## Evidence and handoff

Use [evidence sources](../references/provider-routing.md). If a scoped observed SERP is available, show the rendered snippet and rank for the matching URL separately from the proposed preview. Keep the existing preview and length checks.
