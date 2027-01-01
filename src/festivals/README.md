# Festival Explorer

The festival directory combines 16 expanded existing records and 58 regional profiles (74 total). The 28 states and 8 union territories all have at least one associated profile. `festivalData.js` is the canonical bundled collection. Content, exact-year dates, seasonal windows and source links are defined in `regionalFestivalData.js`; Wikimedia Commons photo references, credits and licences are in `festivalAttribution.js`.

- Exact dates mark the calendar; a usual season is not a prediction or confirmed date. Undated seasonal items appear in the year/month catalogue but never as day markers. Periodic/biennial events are labeled.
- National observances can be included in regional filters explicitly.
- `festivalService.catalog()` merges additional managed content without discarding the verified bundled catalogue; a third-party calendar-only feed is optional and labeled unverified. Feed failure does not disable the curated content.
- Favorites and saved reminder selections are device-local. Add to calendar downloads an all-day `.ics` entry for import into the user's calendar. The website does not deliver scheduled notifications by itself.
- Details are shareable by `/festivals?festival=SLUG&year=YEAR`; `/festivals?state=STATE` opens the relevant state filter.
- Sources are linked beside content. Images link to their original files, with creator and licence credits. A photo of an associated place or representative tradition is captioned accordingly.
