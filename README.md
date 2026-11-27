# The Silver Grove · חורשת הכסף

A Hebrew-first, bilingual Wheel of the Year PWA for the northern hemisphere and Jerusalem time. Open the wheel, monthly calendar or field journal. The Google Calendar and installation guide is linked in the footer.

## Calendar and privacy

The app covers calendar years 2023–2031 in `Asia/Jerusalem`. [`Silver-Grove-Celtic-Calendar.ics`](./Silver-Grove-Celtic-Calendar.ics) contains the original 117 event definitions and is preserved byte for byte. Its four Gaelic festivals recur annually from their original dates. [`Silver-Grove-Celtic-Calendar-Extension.ics`](./Silver-Grove-Celtic-Calendar-Extension.ics) adds moon phases, equinoxes and solstices outside December 2026 through December 2028, plus historical dates before the original Gaelic recurrences begin. The app reads both files. The interface uses drawn phase marks in place of the leading moon emoji in source titles.

Notes, photo blobs and bookmarks live in this browser’s IndexedDB, associated with individual event dates. They are never uploaded. The browser’s site-data controls can clear them. Google Calendar import is manual. Import just the extension if the original is already in your calendar. [Google Calendar import help](https://support.google.com/calendar/answer/37118).

To regenerate the extension, download [JPL’s DE440s ephemeris](https://ssd.jpl.nasa.gov/ftp/eph/planets/bsp/de440s.bsp), install `skyfield` and `icalendar` in a Python environment, and run `python scripts/generate-extension.py /path/to/de440s.bsp`. Skyfield computes the astronomical instants from the ephemeris. Local calendar dates and times use the Jerusalem time zone and its daylight-saving rules.

## Hosting

Serve this directory over HTTP on localhost for development or via HTTPS on GitHub Pages. All asset URLs are relative to the app directory. GitHub Pages can publish `main` from the repository root. Update the cache version in `sw.js` whenever you change an app asset. The site has no runtime network dependencies after the first successful cache fill, except outbound source and help links.

The botanical engraving is original artwork inspired by the visual tone of [The Turning Year](https://theturningyear.neocities.org/). The bundled typefaces have license notices in `assets/`.
