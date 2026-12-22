---
description: Generate a 30-day Google Business Profile posting calendar with ready-to-publish posts
argument-hint: "[client-name]"
---

# GBP Calendar

1. Load client context. Read business name and services from `gbp`, and service areas from the client-level `service_areas` field. Resolve required business facts before drafting.
2. Use local search to discover competitors, then inspect their actual profiles or approved exports for published posts. Log unavailable profiles and use the client's verified details to continue.
3. Use the requested month, or plan the next 30 days from the user's current local date. Verify relevant events and offers before referencing them.
4. Generate 12-16 posts (3-4 per week) following the seo-local skill calendar rules:
   - Rotate post types: What's New, Offer, Event, Product/Service Highlight, Educational/Tips
   - Rotate services from the client's services list
   - Rotate service areas
   - Include local keywords naturally
   - Each post includes title, concise body within the current platform limit, CTA text and URL, photo suggestion, and target keyword. Count characters in the complete draft before delivery.
5. Save calendar to `.seo/clients/{slug}/local/gbp-posts/calendar-{month}-{year}.json`
6. Save individual posts to `.seo/clients/{slug}/local/gbp-posts/posts/post-{date}-{slug}.md`
7. Display: calendar overview with dates, post types, and titles. Ask if user wants to see full content of any specific post

## Evidence and handoff

Use [evidence sources](../references/provider-routing.md). Use Local Pack evidence for geographic/service priorities and verify current business details and offers with client sources. Use reviews from an observed or authorized source only. The calendar stays in draft.
