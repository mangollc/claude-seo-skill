---
description: Set up a new client profile for multi-client SEO tracking
argument-hint: "[client-name]"
---

# New Client Setup

1. Reuse supplied client name, domain URL, business type (local/saas/ecommerce/publisher), industry and competitor domains. Ask only for missing information necessary to identify the client.
2. For local work, reuse confirmed business name, address or service-area model, phone, service areas and services. Request missing details when the selected output needs them.
3. Generate a slug from the client name (lowercase, hyphens, no special chars)
4. Check whether the client already exists, in `.seo/clients/` or in a folder from an older version. [Client setup](../skills/seo-keywords/rules/client-setup.md) lists both places. Reuse matching context and preserve stored data. If it refers to another business, choose a distinct slug. Create directories from [client setup](../skills/seo-keywords/rules/client-setup.md), including output and provider-cache directories required by this run.
5. Create or merge the requested client details into `.seo/clients/{slug}/config.json` following [client setup](../skills/seo-keywords/rules/client-setup.md). Preserve existing fields and history.
6. Create `.seo/config.json` if absent. Set the initial default client when none exists, and change an existing default only when requested.
7. Add `.seo/` to `.gitignore` if not already there
8. Run initial site discovery with `firecrawl map "{domain}" -o .seo/clients/{slug}/technical/sitemap-urls.txt`. The installed CLI's default output is one discovered URL per line. Record an unavailable source if discovery fails.
9. Capture the homepage with `firecrawl scrape "{domain}" --format markdown -o .seo/clients/{slug}/technical/homepage.md`. Preserve the profile if this request fails and report the capture status.
10. Display summary: client name, domain, pages discovered, business type, competitors listed

## Evidence and handoff

Use [evidence sources](../references/provider-routing.md). Keep the existing client configuration and folder creation. Optional DataForSEO credentials remain in the shell. Configure search locale on a specific request or prompt profile when gathering evidence.
