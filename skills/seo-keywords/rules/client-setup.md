---
name: seo-client-setup
description: |
  How to initialize and manage client profiles for multi-client SEO work.
  Referenced by all SEO skills for loading client context.
---

# Client Setup & Management

## Directory Structure

Resolve the intended project directory before creating `.seo/`. Add `/.seo/` to the local `.gitignore` while preserving existing entries. Use a simple lowercase, hyphenated client slug and verify existing profiles before reusing it. Create each nested output directory before writing. Provider failures must leave existing profiles and prior evidence intact.

```
.seo/
├── config.json                    # Global agency config
└── clients/{slug}/
    ├── config.json                # Client profile
    ├── keywords/
    ├── technical/
    │   └── schema-markup/
    ├── content/
    │   ├── briefs/
    │   └── page-scores/
    ├── local/
    │   └── gbp-posts/
    │       └── posts/
    ├── backlinks/
    │   └── competitor-profiles/
    ├── aeo/
    │   ├── monitoring/
    │   └── prompt-tracker/
    ├── competitors/
    ├── quick-win/
    ├── research/
    ├── review/
    ├── authority/
    ├── search-console/
    ├── .dataforseo/
    └── reports/
```

### Existing `Clients/` folders

Version 1.2.0 stored client data in `Clients/{client-name}/`. New clients use `.seo/clients/{slug}/`. Before you create a folder, look for the client in both places.

- If only `Clients/{client-name}/` exists, use it as the client folder for the whole run. Read `Clients/{client-name}/` wherever a command says `.seo/clients/{slug}/`. The folder can lack a `config.json`; identify the client by the folder name and domain, and add the config there when the work needs one.
- If both folders exist for the same client, use `.seo/clients/{slug}/`, tell the user, and read the older folder as earlier evidence.
- Never move, merge or delete an existing folder unless the user asks. Keep `Clients/` in `.gitignore`.
- Prompt Tracker always writes to `.seo/clients/{slug}/aeo/prompt-tracker/`, because its script uses that path.
- Do not treat a folder named `Clients` as SEO data unless its subfolders match the structure above. It can belong to other work.

## Global Config: `.seo/config.json`

```json
{
  "default_client": "client-slug",
  "agency_name": "Your Agency",
  "report_branding": {
    "header": "Monthly SEO Report",
    "footer": "Prepared by Your Agency"
  },
  "preferences": {
    "output_format": "json",
    "report_format": "markdown"
  }
}
```

## Client Config: `.seo/clients/{slug}/config.json`

```json
{
  "name": "Client Display Name",
  "slug": "client-slug",
  "domain": "https://example.com",
  "business_type": "local|saas|ecommerce|publisher",
  "industry": "plumbing",
  "service_areas": ["Austin, TX", "Round Rock, TX"],
  "target_audience": "Homeowners needing emergency plumbing",
  "competitors": [
    { "name": "Competitor A", "domain": "https://competitor-a.com" },
    { "name": "Competitor B", "domain": "https://competitor-b.com" }
  ],
  "gbp": {
    "business_name": "Example Plumbing",
    "address": "123 Main St, Austin, TX 78701",
    "phone": "(512) 555-1234",
    "categories": ["Plumber", "Water Heater Installation"],
    "services": ["Drain Cleaning", "Water Heater Repair", "Pipe Repair"]
  },
  "brand_keywords": ["Example Plumbing", "Example"],
  "target_keywords": [],
  "languages": ["en"],
  "regions": ["US"],
  "created_at": "2026-02-16",
  "notes": ""
}
```

### Required Fields

Identify the client with `name`, `slug` and `domain`. Store confirmed `business_type`, `industry` and `competitors` as available. Missing competitors should be recorded as a research gap and populated when found.

### Optional Fields

- `gbp` — required only for local/service businesses
- `service_areas` — required for local businesses
- `languages` / `regions` — required for international SEO
- `target_keywords` — populated after keyword research

## Loading Client Context

Every skill workflow should start by:

1. Resolve any supplied client slug, name or domain against existing client profiles. Compare exact hosts or recorded aliases so similarly named businesses remain distinct.
2. If no client is supplied, use `.seo/config.json` and its `default_client` when valid.
3. If multiple profiles match and the requested URL cannot resolve the choice, ask which client to use. Preserve the existing default unless the user requests a change.
4. For a standalone URL audit with no matching client, complete the available review and return it in the conversation. If files are requested, use an explicitly identified local output directory and report its path. Never write a placeholder `{slug}` directory.
5. For work that needs a saved client, reuse supplied context to initialize the profile. Missing optional fields should not block unrelated checks. Create nested `crawl-data/`, `.firecrawl/`, `serp-previews/`, and other subdirectories as their workflows need them.

## Creating a Client Slug

Convert client name to lowercase, replace spaces with hyphens, remove special characters:
- "Joe's Plumbing Co." → `joes-plumbing-co`
- "TechStart SaaS" → `techstart-saas`

## Initial Setup Steps

After creating the client config:

1. Run `firecrawl map "{domain}" -o .seo/clients/{slug}/technical/sitemap-urls.txt` to discover URLs. The installed CLI outputs one URL per line by default. With `--json`, extract `data.links[].url` before using a line-based URL consumer.
2. Run `firecrawl scrape {domain} -o .seo/clients/{slug}/technical/homepage.md` to capture homepage
3. Count unique valid discovered URLs. Treat map output as a discovery sample and compare it with the actual XML sitemap.
4. Display summary: client name, domain, total pages found, business type
