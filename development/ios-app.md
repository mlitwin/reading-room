# iOS reader app

`app/` is a SwiftUI + WKWebView reader for the same site the web build produces.
It doesn't re-implement rendering: it **syncs the generated `docs/` mirror** and
displays the per-page HTML in web views, so the reading experience, the Latin
popovers, and the grammar all match the web exactly. The project is generated
from `project.yml` by XcodeGen (the `.xcodeproj` is gitignored).

- Bundle id: `org.antoninus.readingroom.app` · Team `352K435X8J`
- Deployment target: iOS 18.5 · Swift 5.10 · portrait on iPhone
- App Store listing name: "Antoninus Reading Room"; in-app / home-screen name
  stays "Reading Room". App icon: a gold-tinted Ptolemy II tetradrachm reverse
  (ANS 1944.100.76124, public domain — see `art/app-icon/`).

## Build & run

```
cd app
make run          # generate → build → boot simulator → install → launch
make build        # build for the simulator
make generate     # regenerate ReadingRoom.xcodeproj from project.yml (needs xcodegen)
make simulators   # list available iPhone simulators
make uitest       # UI tests (ReadingRoomUITests): the reader's top-bar menus; needs `make serve`
make clean        # remove build/ and the generated .xcodeproj
```

Override the target device with `make run SIMULATOR="iPhone 16 Pro" OS=18.5`.
During development, run `make serve` at the repo root and leave the app's base
URL at the default `http://localhost:5173`; `project.yml` declares an ATS
exception for `localhost` so the simulator can hit the dev server over plain
HTTP.

## Source layout (`app/ReadingRoom/`)

| file | role |
|------|------|
| `ReadingRoomApp.swift` | `@main`; `RootView` gates first-launch sync vs. usable library |
| `Models/Piece.swift` | `Piece`, `PieceCollection` + `LibraryIndex` — decodes `index.json` |
| `Models/BookNav.swift` | `BookNav` / `NavEntry` / `Crumb` — decodes a book's `nav.json` |
| `Stores/LibraryStore.swift` | `@Observable` library state (the decoded index) |
| `Stores/SettingsStore.swift` | `@Observable` settings (base URL, …) |
| `Stores/ReadingPositionStore.swift` | UserDefaults map `slug → {page, scrollY}` for silent resume |
| `Network/SiteSync.swift` | the manifest-driven mirror sync (see below) |
| `Views/ReaderWebHost.swift` | one configured reader WKWebView + its JS bridges |
| `Views/PieceWebView.swift` | single-document reader (one web view) |
| `Views/BookPager.swift` | horizontal pager over a book's pages (one web view each) |
| `Views/BookTOCView.swift` | book table-of-contents sheet, rebuilt from `nav.json` |
| `Views/PieceDetailView.swift` | `BookViewState` + the reader chrome around a piece |
| `Views/LibraryView.swift` | the library list + search; a collection is one row |
| `Views/CollectionView.swift` | a collection's works (with continue-reading) and study pages |
| `Views/SettingsView.swift` | settings screen |
| `Views/FirstLaunchSyncView.swift` | blocking first-launch sync UI |

## Sync model (`SiteSync`)

The app keeps a local mirror of `docs/` under Application Support and reads only
from it — the network is the sync's problem, never the WebView's.

- Fetches `assets.json` (the build's sha256+size manifest) and diffs it against
  the last-synced manifest to compute the download set (`computeDownloads`);
  unchanged files are trusted or hash-verified locally.
- Groups files by book for **atomic per-book swaps**: downloads into a staging
  dir, then `replaceItemAt` swaps it live, so a book is never half-updated.
  Site-level files (`index.json`, `assets/*`, root pieces) are written last, and
  `index.json` last of all, so the library never advertises a book not yet on
  disk.
- Re-entrant and cooperatively cancellable; a failed book or site-level file
  goes into `partialFailures` without aborting the whole sync, is left out of
  the saved manifest (so the next sync re-checks it), and is reported at the
  foot of the library. The generator leaves dotfiles out of `assets.json` —
  the Pages deploy drops them, so they 404 live.
- A library entry whose `html_path` ends in `/index.html` opens as a book and
  pages by its `<slug>/nav.json` (the generator emits one for the Latin guide
  and reference grammar too); if there is none it opens as a single page. First launch is blocked by
  `FirstLaunchSyncView` until `index.json` exists; later launches sync in the
  background.

## Rendering & the WebView bridges (`ReaderWebHost`)

Each reader web view loads a `file://` page from the mirror with read access to
the mirror root (so `../assets` resolves). `ReaderWebHost` injects:

- **Chrome-hiding CSS** — the native app supplies its own nav, so the page's
  `header.site` / breadcrumb / prev-next and the reading bar are hidden. The
  native title menu and contents sheet open the page's notes through
  `window.readingRoom.openNote()` / `openReference()`.
- **popover bridge** — reports `#popover-host` open/close to native so the pager
  suspends horizontal paging while a popover is up.
- **scroll bridge** — debounced `scrollY` for resume.
- **refnotes bridge** — lazily reads `latin-reference-notes.json` off disk on the
  first `ag:`/`ref:` tap and injects its sections, toc, and title as JS globals
  (WKWebView can't `fetch()` `file://`).
- **lexicon injection** — for Latin books only (`nav.uses_latin`), sets
  `window.__readingRoomLexicon` from the mirror's `lexicon.json` at document
  start, again because `fetch()` is blocked on `file://`. Non-Latin books never
  pay the ~5 MB parse cost.

`PieceDetailView` renders WKWebView, not a native markdown view: an earlier
MarkdownView/FlowLayout attempt broke inline math in prose. The unified in-page
popover is the single popup surface — there is no separate native note sheet.

## Sync progress and the pager after a sync

- `SiteSync` reports what a sync has to fetch and what has landed, in bytes
  and in files (`bytesTotal/Done`, `filesTotal/Done`; `progress` is the bytes
  fraction). `SyncRings` draws them as two concentric rings closing
  clockwise — outer bytes, inner files — on first launch (with the
  percentage and "28.6 MB of 82 MB · 231 of 321 files"), in a status row at
  the top of the library while a sync runs, and small in its toolbar.
- After a sync lands, `PieceDetailView` bumps `BookViewState.syncGeneration`
  and the pager drops every cached page but the visible one, re-indexing it
  into the new `nav.json` page list. Before, cached neighbours kept indices
  into the old list (a page added or removed shifted them, so *next* could
  show the page you were on) and content loaded from replaced files, until
  the app restarted.

## Navigation model

- **Library → Collection → Work.** A collection (*Latin*) is one library row
  that pushes `CollectionView`; its works and study pages don't appear at the
  top level (search still finds them). Reopen-on-launch pushes the collection
  under the work, so Back lands there. A study page with `single_page: true`
  in `index.json` (the Formulary) is not a book (`Piece.isBook`): one web view,
  the system Back.
- **A book's top bar: two controls, as on the web.** The **title** (the
  book's `short_title` ⌄, an explicit `Menu` in the toolbar's principal slot
  — `.toolbarTitleMenu` didn't attach to a book switched in by replacing the
  navigation path) is a menu — the library around this text:
  Library, the collection, and the collection's `menu` sections (its works,
  the current one checked, switching in place; its language help, opened in
  the page's popover via `readingRoom.openNote` / `openReference`; a `page`
  item opens that page of this book in place, or a study page over the book,
  such as the Formulary, whose system Back returns to it). It's the
  way out of a book: no back chevron (swipe turns pages); the leading chevron
  appears only on a link excursion, as "Reading". **Contents** shows the
  page's lines (`NavEntry.shortLocator`) and opens the contents sheet: About
  this text and Notes first (`nav.json`'s `this_text`), then the pages (a notes
  page not listed), the current one marked. No breadcrumb row; the bottom
  prev/next bar stays. The web reading bar is hidden in-app (`hideChromeJS`).
- **Links between pages** route natively (`readerRouteLink`): a link to
  another page of the book pages there; a link into another work of the
  collection (a passage's *Read in context*, *Echoed in*) switches to that
  work at that page. Either way `PendingAnchor` scrolls to the linked line
  (`#l548`) once the page has loaded.
- One context-aware leading chevron (collection or Library ↔ Reading); a
  horizontal swipe is prev/next page within the work (via `BookPager`), not
  history-back.
- The pager keeps only the current page and its neighbours alive, pre-warming
  neighbours off-screen so a swipe reveals already-parsed content.
- Reference Grammar links open in the popover, so reading never leaves the
  book for them. The leading chevron still offers "Reading" whenever the web
  view has left the book with history to return through (a fallback link), and
  the `#g=` reading-state URL restores the popover on return. See
  [navigation-and-popovers.md](navigation-and-popovers.md).

## Release (fastlane)

Lanes are defined in `app/fastlane/Fastfile`; `Appfile` pins the team and bundle
id. App Store Connect API-key credentials are referenced as `op://` 1Password
paths in `app/apple.env` (config, committed — not secrets) and resolved at run
time via `op run`.

```
make install-fastlane   # bundle install
make bootstrap          # one-time: app id + cert + provisioning profile
make fastlane-archive   # build Release IPA locally (no creds)
make fastlane-alpha     # build + upload to TestFlight (needs op)
make prep-alpha         # generate release notes, commit, bump patch + tag
make prep-patch / prep-minor / prep-major
```

Version + build number live in `project.yml`
(`CFBundleShortVersionString` / `CFBundleVersion`); the `bump_*` lanes edit them,
commit, and tag. `ITSAppUsesNonExemptEncryption: false` is declared so
TestFlight uploads don't prompt for export compliance.
