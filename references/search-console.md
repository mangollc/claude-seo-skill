# Search Console exports

Checked on 2026-12-22. Sources: [Search Console data](https://support.google.com/webmasters/answer/96568), [report settings](https://support.google.com/webmasters/answer/7576553), [table groupings](https://support.google.com/webmasters/answer/17011259), [how Google counts](https://support.google.com/webmasters/answer/7042828), [comparisons](https://support.google.com/webmasters/answer/17011165), [export limits](https://developers.google.com/search/blog/2022/10/performance-data-deep-dive)

`scripts/search-console.mjs` reads the files that a user downloads from the Search Console performance report and does the calculations. When an export is available, run the helper instead of working out the numbers yourself. It reads files on this computer, sends nothing and needs no Google sign-in.

## Getting the files

Ask the user to do these steps:

1. Open the performance report for Search results. Turn on all four metrics: clicks, impressions, CTR and position.
2. Select the Daily view and a period of 28 days that ended at least three days ago. Google usually needs two to three days to publish the data.
3. Set the search type, country and device that the question needs.
4. Select Export, then Download CSV. Unzip the download into its own folder.
5. For a comparison, do the same for the 28 days before, with the same filters. If demand depends on the season, use the same weeks of last year instead.

The helper reads the English column names, so Search Console must be set to English.

## Running the helper

Use Node.js 22+ from the client project. Resolve the path to the script as [evidence sources](provider-routing.md) describes.

| Action | Input | Result |
| --- | --- | --- |
| `compare` | The current folder, then the previous folder. One export made with Compare on also works. | Site totals, and the change for each query and page. Each click change is split into impressions, position and CTR. |
| `low-ctr` | One folder | Pages with less than half the typical CTR of the site's other pages at a similar position |
| `positions` | One folder | Queries with an average position from 4 to 20, most impressions first |
| `landing-pages` | One CSV file with a query and a page in each row | Queries that show more than one page of the site |

The Search Console download does not pair queries with pages. A file for `landing-pages` must come from the Search Console API, Looker Studio or a Sheets add-on. Such a file has no dates or filters, so ask the user for both and give them with the result.

```
node "<plugin>/scripts/search-console.mjs" compare "<current folder>" "<previous folder>" --client <slug>
```

`--client <slug>` also saves the result as a new file in `.seo/clients/<slug>/search-console/`, or in the client's older folder if that is the only one. Each list shows 10 rows. Add `--limit <rows>` to show more.

Exit status 1 means that an input needs a correction, and the message says what to correct. Exit status 2 means that the files do not hold the data for the question. The state `partial` means the same for a part of the comparison. Report the reason, and never report a zero.

## Reading the result

- Read `likeForLike` first. If the answer is `no`, give the reasons next to the numbers and use the averages per day. If it is `unverified`, ask the user for the dates and filters.
- Take site totals only from `totals`. Google leaves out rare queries and exports at most 1,000 rows, so query rows do not add up to the site total. Page rows count each page on its own, so they can add up to more than the site total. Clicks on links to a section of a page (`#`) are added to that page.
- `fromImpressions`, `fromPosition` and `fromCtr` add up to the click change. They show where the clicks went, but not why. The line between position and CTR is an estimate from the site's own rows. If the rows cannot separate the two, the helper gives `fromPositionOrCtr`.
- A page that falls to a later results page also loses impressions, so a ranking loss can appear under impressions. A page that starts to show for new queries at low positions gets a worse average position without a loss. Check the queries of the page before you report a ranking loss.
- `mayBeChance` is true when normal variation can explain the change. Do not propose work for that row alone.
- Rows in `onlyInCurrent` and `onlyInPrevious` have no known value in the other period. Do not call them new or lost. The download also writes a zero where Google shows no value, so the helper leaves out rows without impressions.
- `missingClicks` is the gap to the typical CTR of similar pages. It is not a forecast. `pagesWithTooFewPeers` counts the pages that the helper could not judge, so a short list does not mean that all other pages are fine.
- Two pages for one query are an observation. Sitelinks for a brand name and pages in several languages are normal. Confirm the same intent before you call it a conflict.
