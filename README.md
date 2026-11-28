# The Silver Grove — Book of Shadows

A responsive, installable personal reference library for The Silver Grove with an English/Hebrew interface toggle. All 224 public starter entries include bundled Hebrew translations that work offline; switching back to English restores the original text. Personal notes and journal entries remain private in the current browser and are not sent to a translation service. The Tarot section displays Rider–Waite–Smith images for all 78 cards from Wikimedia Commons.

## Deploy on Vercel

This is a static site. Import `gefenrose/the-silver-grove` into Vercel with the project root set to `/`. It needs no build command, install command, environment variables, or server functions. `index.html` is the entry point; the app uses hash-based navigation and relative asset paths.

## Personal data and backups

The starter library is public source content. Personal notes, journal entries, bookmarks, images, and attachments are saved in IndexedDB in the current browser for this site's origin. They are not uploaded to Vercel and do not sync between devices. Browser site-data clearing can erase them. Use **Data & Settings** to export regular JSON or ZIP backups and to import them on another device.

Do not put private entries in the repository: everyone can read files in this public repository and the deployed static site.

## Offline and installation

Open the site once while online so the service worker can cache the app. Offline use and PWA installation require HTTPS; Vercel provides HTTPS. On iPhone, open the site in Safari and choose **Share → Add to Home Screen**. On Android, use the browser's **Install app** or **Add to Home Screen** option.

## Updating

Vercel can deploy from the repository's production branch after each push. The service worker version is in `sw.js`; update its cache version whenever core assets change.
