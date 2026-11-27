# The Silver Grove · חורשת הכסף

A Hebrew-first, bilingual Wheel of the Year PWA for the northern hemisphere and Jerusalem time. Open the wheel, monthly calendar or field journal. The Google Calendar and installation guide is linked in the footer.

## Calendar and privacy

[`Silver-Grove-Celtic-Calendar.ics`](./Silver-Grove-Celtic-Calendar.ics) is the original public download. Its 117 event definitions cover December 2026 through December 2028. Four Gaelic festivals recur annually from their original dates according to the file’s recurrence rules. The app uses the file’s all-day dates, original bilingual descriptions and event source links. Moon-phase and modern seasonal dates appear where supplied by the file. The interface uses drawn phase marks in place of the leading moon emoji in source titles.

Notes, photo blobs and bookmarks live in this browser’s IndexedDB, associated with individual event dates. They are never uploaded. The browser’s site-data controls can clear them. Google Calendar import is manual. If you have already imported the file, skip that step. [Google Calendar import help](https://support.google.com/calendar/answer/37118).

## Hosting

Serve this directory over HTTP on localhost for development or via HTTPS on GitHub Pages. All asset URLs are relative to the app directory. GitHub Pages can publish `main` from the repository root. Update the cache version in `sw.js` whenever you change an app asset. The site has no runtime network dependencies after the first successful cache fill, except outbound source and help links.

The botanical engraving is original artwork inspired by the visual tone of [The Turning Year](https://theturningyear.neocities.org/). The bundled typefaces have license notices in `assets/`.
