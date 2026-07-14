# Architecture: Emoji Copy

> **Status:** Proposed and implementation-ready  
> **Audience:** AI coding agents, maintainers, reviewers, and contributors  
> **Architecture version:** 1.0  
> **Last updated:** 14 July 2026  
> **Working product name:** Emoji Copy

## 1. Executive summary

Emoji Copy is a privacy-first, static web application for finding and copying Unicode emojis.

The application will be hosted publicly with GitHub Pages and deployed through GitHub Actions. The browser runtime will use only HTML, CSS, and client-side JavaScript. Node.js tooling may be used during development, testing, data import, and the build process, but no Node.js server or backend will exist in production.

The two primary user experiences are:

1. Browse or search the homepage, reveal a **Copy** control by hovering or focusing an emoji card, and copy the emoji without leaving the page.
2. Open a permanent detail route such as `/waving-hand/` and press a prominent **Copy** button.

Every detail route will be generated as a real static directory containing an `index.html` file. This provides reliable direct links on GitHub Pages without depending on server-side rewrites or a single-page application 404 workaround.

A committed JSON catalogue will be the canonical application database. The build process will validate the catalogue, create the browser-facing JSON file, generate one static page per emoji, and produce the final GitHub Pages artefact.

## 2. Goals

### 2.1 Functional goals

The application MUST:

- Display a browsable catalogue of Unicode emojis.
- Provide fast client-side search by name, slug, keyword, alias, category, and subgroup.
- Allow an emoji to be copied directly from the homepage.
- Reveal the homepage copy action on pointer hover and keyboard focus.
- Keep the copy action visible on touch devices, where hover does not exist.
- Provide a permanent detail route for every emoji, for example `/waving-hand/`.
- Provide a prominent copy button on every detail page.
- Give immediate, non-blocking feedback after a successful or failed copy attempt.
- Support direct navigation, browser refresh, bookmarks, and shared links for emoji detail pages.
- Make adding or updating emojis primarily a data change rather than a hand-written HTML change.
- Rebuild and validate the catalogue on every pull request.
- Deploy to GitHub Pages only after the protected branch passes all required checks.

### 2.2 Non-functional goals

The application SHOULD be:

- Fast on desktop and mobile.
- Accessible to keyboard, screen-reader, pointer, and touch users.
- Maintainable by a small team.
- Easy for an AI coding agent to understand and extend.
- Deterministic to build.
- Secure by default.
- Free of adverts, pop-ups, tracking scripts, cookie banners, and third-party runtime code.
- Functional without a production backend.
- Deployable from a public GitHub repository.

### 2.3 Non-goals for version 1

The first release will NOT include:

- User accounts.
- A server-side database.
- Authentication or authorisation.
- User-submitted content.
- Analytics or behavioural tracking.
- A custom emoji image set.
- Automatic copying merely because a pointer hovered over an emoji.
- A service worker or offline-first cache.
- Favourites, synchronised history, or cloud storage.
- Localisation beyond English.
- A JavaScript framework such as React, Vue, Svelte, or Angular.

These can be reconsidered through later architecture decisions.

## 3. Assumptions

This architecture makes the following non-blocking assumptions:

- The default branch is `main`.
- The repository is public.
- GitHub Pages is configured to use **GitHub Actions** as its publishing source.
- The initial deployment may be a project site such as `https://OWNER.github.io/REPOSITORY/`.
- A custom domain may be added later without changing the route model.
- Native operating-system emoji glyphs are acceptable. Their appearance will vary by platform.
- The catalogue initially uses English CLDR names and annotations.
- Only recognised Unicode emoji characters and sequences will be published.
- The working title, page title, repository name, and domain will be configurable rather than embedded throughout the source code.

## 4. Normative language

The terms **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT**, and **MAY** describe implementation requirements.

An AI coding agent implementing this document MUST treat the requirements marked **MUST** or **MUST NOT** as acceptance criteria.

## 5. Architecture principles

1. **Static at runtime**  
   Production consists only of files served by GitHub Pages.

2. **Data-driven catalogue**  
   Emoji metadata is maintained in JSON. Detail pages and search data are generated from that source.

3. **Progressive enhancement**  
   Detail-page content is present in generated HTML. JavaScript adds clipboard behaviour and richer feedback.

4. **Real routes, not simulated routes**  
   `/waving-hand/` maps to `dist/waving-hand/index.html`.

5. **One source of truth**  
   Search results, homepage cards, detail pages, sitemap entries, and metadata all derive from the same canonical catalogue.

6. **No network-dependent production build**  
   Normal pull-request and deployment builds MUST use committed data and MUST NOT depend on Unicode or CLDR services being online.

7. **Usability before novelty**  
   Copying must be obvious, quick, keyboard-accessible, touch-accessible, and accompanied by clear feedback.

8. **No hover-only functions**  
   Hover may reveal a control, but the same control MUST be available through keyboard focus and touch interaction.

9. **Least privilege**  
   Pull-request workflows are read-only. Only the deployment job receives Pages deployment permissions.

10. **Small replaceable modules**  
    Search, clipboard access, rendering, URL handling, data validation, and page generation are separate modules with unit tests.

## 6. System context

```mermaid
flowchart LR
    USER[User browser]
    PAGES[GitHub Pages]
    HOME[Homepage HTML/CSS/JS]
    JSON[Emoji JSON catalogue]
    DETAIL[Generated emoji detail pages]

    USER -->|GET /| PAGES
    USER -->|GET /assets/data/emojis.json| PAGES
    USER -->|GET /waving-hand/| PAGES
    PAGES --> HOME
    PAGES --> JSON
    PAGES --> DETAIL
```

At runtime:

- GitHub Pages serves static files.
- The homepage loads the flat JSON catalogue once.
- Search and filtering occur in the browser.
- Copying uses the browser Clipboard API after an explicit user action.
- Detail pages are pre-generated static HTML.
- No runtime request is made to Unicode, CLDR, GitHub APIs, analytics providers, CDNs, or application servers.

## 7. Key architecture decisions

| Decision | Choice | Reason |
|---|---|---|
| Hosting | GitHub Pages | Fits a public static application and requires no server management. |
| Deployment | GitHub Actions | Enables validation, tests, deterministic builds, and protected deployment. |
| Runtime | HTML, CSS, native ES modules | Keeps the application small and understandable. |
| Framework | None | The required interaction model does not justify a framework. |
| Database | Versioned JSON catalogue | Supports static hosting and client-side search. |
| Detail routing | Generated `/<slug>/index.html` directories | Reliable direct URLs and refresh behaviour on GitHub Pages. |
| Search | In-memory ranked linear search | Several thousand records are small enough for simple browser-side search. |
| Emoji rendering | Native Unicode glyphs | Avoids image licensing, asset weight, and vendor-specific image packages. |
| Tests | Vitest unit tests plus build integration tests | Supports ES modules, DOM tests, coverage, and fast CI. |
| Build output | `dist/`, generated and not committed | Keeps generated thousands of route files out of source control. |
| Upstream updates | Controlled import workflow that opens a PR | Makes changes reviewable and keeps normal builds reproducible. |

## 8. Repository structure

```text
/
├── .github/
│   ├── dependabot.yml
│   └── workflows/
│       ├── ci.yml
│       ├── pages.yml
│       └── update-emoji-data.yml
├── data/
│   ├── emojis.json
│   ├── overrides.json
│   ├── redirects.json
│   ├── reserved-slugs.json
│   ├── sources.lock.json
│   └── schemas/
│       └── emojis.schema.json
├── public/
│   ├── index.html
│   ├── 404.template.html
│   ├── favicon.svg
│   ├── robots.template.txt
│   └── assets/
│       ├── css/
│       │   ├── tokens.css
│       │   ├── base.css
│       │   ├── layout.css
│       │   ├── components.css
│       │   └── main.css
│       ├── js/
│       │   ├── app.js
│       │   ├── catalogue.js
│       │   ├── clipboard.js
│       │   ├── detail.js
│       │   ├── renderer.js
│       │   ├── search.js
│       │   ├── site-paths.js
│       │   ├── toast.js
│       │   └── url-state.js
│       └── icons/
│           ├── copy.svg
│           ├── search.svg
│           └── tick.svg
├── scripts/
│   ├── build.mjs
│   ├── dev-server.mjs
│   ├── import-unicode.mjs
│   ├── validate-data.mjs
│   ├── verify-build.mjs
│   └── lib/
│       ├── catalogue.mjs
│       ├── file-system.mjs
│       ├── html.mjs
│       ├── paths.mjs
│       └── unicode.mjs
├── templates/
│   ├── emoji-detail.html
│   └── redirect.html
├── tests/
│   ├── fixtures/
│   ├── integration/
│   │   ├── build.test.js
│   │   └── generated-pages.test.js
│   └── unit/
│       ├── catalogue.test.js
│       ├── clipboard.test.js
│       ├── renderer.test.js
│       ├── search.test.js
│       ├── site-paths.test.js
│       └── url-state.test.js
├── .editorconfig
├── .gitignore
├── .prettierignore
├── .prettierrc.json
├── CODEOWNERS
├── CONTRIBUTING.md
├── LICENSE
├── README.md
├── ARCHITECTURE.md
├── eslint.config.js
├── package-lock.json
├── package.json
└── vitest.config.js
```

### 8.1 Directory responsibilities

#### `public/`

Human-maintained browser assets and static page shells live here.

`public/` is the source for the website, but it is not deployed directly. The build copies it into `dist/`, replaces build placeholders, adds the runtime JSON catalogue, and generates emoji detail routes.

#### `data/`

The canonical catalogue, data schema, provenance lock file, curated aliases, redirects, and reserved route names live here.

#### `templates/`

Build-time HTML templates for generated pages live here. Templates MUST NOT contain inline event handlers or inline executable JavaScript.

#### `scripts/`

Node.js build, validation, import, verification, and local-development scripts live here.

Scripts SHOULD follow these conventions:

- Global constants use uppercase names.
- Logic is divided into small functions.
- Shared logic is placed under `scripts/lib/`.
- Every executable script has a `main()` function.
- Repeated logic is not copied between scripts.
- Errors produce a non-zero exit code and a useful message.

#### `dist/`

`dist/` is generated by `npm run build`, deployed to GitHub Pages, and excluded from Git.

## 9. Build and runtime boundaries

```mermaid
flowchart TD
    DATA[data/emojis.json]
    OVERRIDES[data/overrides.json]
    REDIRECTS[data/redirects.json]
    PUBLIC[public/]
    TEMPLATES[templates/]
    BUILD[scripts/build.mjs]
    DIST[dist/]
    PAGES[GitHub Pages]

    DATA --> BUILD
    OVERRIDES --> BUILD
    REDIRECTS --> BUILD
    PUBLIC --> BUILD
    TEMPLATES --> BUILD
    BUILD --> DIST
    DIST --> PAGES
```

### 9.1 Build inputs

The production build reads only committed files:

- `data/emojis.json`
- `data/overrides.json`
- `data/redirects.json`
- `data/reserved-slugs.json`
- `public/`
- `templates/`
- repository configuration and environment variables

### 9.2 Build outputs

A successful build produces at least:

```text
dist/
├── index.html
├── 404.html
├── robots.txt
├── sitemap.xml
├── favicon.svg
├── assets/
│   ├── css/
│   ├── js/
│   ├── icons/
│   └── data/
│       └── emojis.json
├── waving-hand/
│   └── index.html
├── grinning-face/
│   └── index.html
└── ...one directory per canonical emoji slug
```

### 9.3 Build steps

`scripts/build.mjs` MUST perform these steps in order:

1. Read and validate configuration.
2. Remove any previous `dist/` directory safely.
3. Validate the canonical emoji catalogue and cross-record invariants.
4. Load and apply curated overrides.
5. Copy static files from `public/` to `dist/`.
6. Write the normalised browser catalogue to `dist/assets/data/emojis.json`.
7. Generate one detail page per canonical emoji.
8. Generate static redirect pages for approved legacy slugs.
9. Generate `sitemap.xml`.
10. Generate `robots.txt`.
11. Generate `404.html` from its template.
12. Write build metadata that contains non-sensitive version information.
13. Run internal output verification.
14. Exit non-zero if any output is missing, duplicated, unsafe, or malformed.

### 9.4 Determinism

Given the same Git commit, environment configuration, and supported Node.js version, `npm run build` MUST produce equivalent content.

The build MUST NOT:

- Fetch the latest Unicode data automatically.
- Depend on current time for page content.
- Generate random identifiers.
- Include a local absolute filesystem path.
- Include secrets, tokens, runner metadata, or contributor data.

A build timestamp MAY be written to CI logs, but it SHOULD NOT be embedded into every generated page because that creates noisy diffs and non-deterministic output.

## 10. Route architecture

### 10.1 Canonical emoji routes

Each emoji has an immutable, human-readable slug.

Example:

```text
Catalogue slug: waving-hand
Build output:   dist/waving-hand/index.html
Public URL:     /waving-hand/
```

For a GitHub Pages project site, the actual complete URL may be:

```text
https://OWNER.github.io/REPOSITORY/waving-hand/
```

The route after the site base path remains `/waving-hand/`.

### 10.2 Trailing slashes

Canonical generated URLs MUST use a trailing slash.

Internal links MUST target `./waving-hand/`, not `./waving-hand` and not `./waving-hand.html`.

### 10.3 Slug rules

A slug MUST:

- Be explicit in the catalogue.
- Use lowercase ASCII letters, digits, and single hyphens.
- Match `^[a-z0-9]+(?:-[a-z0-9]+)*$`.
- Be unique.
- Be stable after publication.
- Not conflict with a reserved application route.
- Not be derived again on every build from a potentially changing display name.

If a CLDR name changes, the visible name MAY change while the existing slug remains stable.

### 10.4 Reserved routes

At minimum, these names are reserved and MUST NOT be used as emoji slugs:

- `404`
- `about`
- `assets`
- `categories`
- `favicon`
- `index`
- `manifest`
- `privacy`
- `robots`
- `search`
- `sitemap`

The authoritative list lives in `data/reserved-slugs.json`.

### 10.5 Legacy slug redirects

`data/redirects.json` maps an old slug to a current slug.

Because GitHub Pages cannot issue arbitrary server redirects, the build creates a small static page for each legacy route. It MUST include:

- A canonical link to the current route.
- A short explanatory message and normal link.
- A safe immediate redirect mechanism.
- No user-controlled destination.

Redirect chains and loops are forbidden. The build MUST resolve and reject them.

### 10.6 Base-path support

The application MUST work both at:

- A domain root: `https://emoji.example.com/`
- A GitHub project path: `https://owner.github.io/repository/`

The implementation MUST NOT scatter hard-coded `/assets/...` or `/waving-hand/` references through the source.

Rules:

- The build receives a full `SITE_URL`.
- The build derives and normalises `BASE_PATH` with leading and trailing slashes.
- Generated canonical URLs and the 404 page use the build configuration.
- Root-page JavaScript SHOULD resolve the data file relative to `import.meta.url` where practical.
- URL generation is centralised in `site-paths.js` and `scripts/lib/paths.mjs`.
- Tests MUST build once with `/` and once with a project base path such as `/emoji-copy/`.

## 11. Data architecture

### 11.1 Source of truth

`data/emojis.json` is the committed canonical flat database.

It is a single JSON document containing catalogue metadata, category definitions, and a flat array of emoji records. This is the only catalogue from which homepage search data, detail pages, sitemap entries, and related metadata are generated.

`dist/assets/data/emojis.json` is a generated runtime projection. It is not edited manually.

### 11.2 Catalogue example

```json
{
  "schemaVersion": 1,
  "unicodeVersion": "17.0",
  "locale": "en",
  "categories": [
    {
      "id": "people-body",
      "label": "People & Body",
      "order": 2
    }
  ],
  "emojis": [
    {
      "id": "1f44b",
      "emoji": "👋",
      "name": "Waving hand",
      "slug": "waving-hand",
      "category": "people-body",
      "subgroup": "hand-fingers-open",
      "keywords": ["hand", "wave"],
      "aliases": ["goodbye", "hello", "hi"],
      "codepoints": ["U+1F44B"],
      "unicodeVersion": "6.0",
      "sortOrder": 123,
      "variantOf": null
    }
  ]
}
```

### 11.3 Emoji record fields

| Field | Required | Purpose |
|---|---:|---|
| `id` | Yes | Stable identifier formed from the complete code-point sequence. |
| `emoji` | Yes | Exact Unicode character or recognised emoji sequence copied to the clipboard. |
| `name` | Yes | User-facing English name. |
| `slug` | Yes | Stable route segment. |
| `category` | Yes | Category identifier used for filtering and navigation. |
| `subgroup` | Yes | Unicode/CLDR subgroup identifier. |
| `keywords` | Yes | Search annotations sourced from CLDR or curated data. |
| `aliases` | Yes | Additional human-friendly search terms. |
| `codepoints` | Yes | Complete ordered code-point sequence in `U+XXXX` form. |
| `unicodeVersion` | Yes | Unicode version in which the character or sequence was introduced. |
| `sortOrder` | Yes | Stable display order from the imported emoji data. |
| `variantOf` | No | ID of a base emoji for tone or presentation variants. |

Additional fields require a schema-version change and corresponding parser tests.

### 11.4 Data invariants

Validation MUST reject the catalogue when:

- A required top-level field is missing.
- An unknown field exists where `additionalProperties` is disabled.
- `schemaVersion` is unsupported.
- An emoji ID is duplicated.
- An emoji sequence is duplicated.
- A slug is duplicated.
- A slug is reserved or unsafe.
- A category reference does not exist.
- A `variantOf` reference does not exist.
- A `variantOf` cycle exists.
- A code-point list does not reconstruct the stored emoji sequence.
- A keyword or alias is not a string.
- A keyword or alias is duplicated after normalisation.
- A sort order is missing or invalid.
- Untrusted text could escape generated HTML.
- A generated output path could leave `dist/`.

### 11.5 Fully qualified sequences

The importer SHOULD prefer fully-qualified recommended emoji sequences. Text-style and minimally-qualified duplicates SHOULD NOT appear as separate catalogue entries unless there is a documented usability reason.

The exact string stored in `emoji` is authoritative. Client code MUST NOT attempt to rebuild complex ZWJ, variation-selector, tag, keycap, or modifier sequences from partial metadata.

### 11.6 Variants and skin tones

Skin-tone and other recognised variants MAY have their own routes and records.

When variants are included:

- The base emoji remains independently searchable.
- A variant points to its base with `variantOf`.
- Search ranking places an exact variant query above unrelated results.
- A generic query normally places the base emoji before its variants.
- Detail pages MAY show related variants.

### 11.7 Curated aliases and overrides

`data/overrides.json` stores local additions keyed by stable emoji ID. It exists so that a future upstream import does not erase useful aliases such as:

- `hello`
- `goodbye`
- `security`
- `cloud`
- `server`
- `warning`

The importer merges overrides after upstream data. It MUST preserve explicit published slugs unless a maintainer deliberately changes them and adds a legacy redirect.

### 11.8 Provenance lock file

`data/sources.lock.json` records the source versions used to generate the catalogue, for example:

- Unicode Emoji version.
- CLDR version and locale.
- Exact source URLs.
- Source release tag or commit where applicable.
- Cryptographic digest of each downloaded input.
- Importer version or repository commit.

The lock file makes an update reviewable and reproducible. Normal builds consume `data/emojis.json`; they do not redownload the locked sources.

## 12. Emoji update architecture

### 12.1 Manual catalogue change

A normal data contribution follows this flow:

1. Create a branch.
2. Modify `data/emojis.json` and/or `data/overrides.json`.
3. Run `npm run data:validate`.
4. Run `npm test`.
5. Run `npm run build`.
6. Inspect the new detail route locally.
7. Open a pull request.
8. CI regenerates the runtime catalogue and all detail pages in an isolated build.
9. Reviewers inspect the data diff and CI results.
10. Merge to `main` after approval.
11. The Pages workflow rebuilds and deploys the complete site.

### 12.2 Automated upstream refresh

`update-emoji-data.yml` MAY run on a schedule and MUST support `workflow_dispatch`.

Its responsibilities are:

1. Download a specifically selected Unicode Emoji release and matching CLDR data.
2. Verify available upstream checksums or record calculated digests.
3. Run `scripts/import-unicode.mjs`.
4. Preserve existing stable IDs, slugs, and curated overrides.
5. Update `data/emojis.json` and `data/sources.lock.json`.
6. Run all validation, tests, and build checks.
7. Create a branch and pull request containing the data update.
8. Require normal review and CI before merge.

The update workflow MUST NOT deploy directly and SHOULD NOT auto-merge.

### 12.3 Pull-request safety

Normal pull-request CI MUST NOT push generated changes into contributor branches.

Instead, every pull request triggers a fresh validation and build. This confirms that the flat database, search payload, and generated routes are valid without granting write permissions to untrusted pull-request code.

## 13. Homepage architecture

### 13.1 Static shell

`public/index.html` contains the semantic application shell:

- Site header and title.
- Search form.
- Category navigation container.
- Result summary.
- Emoji result grid.
- Incremental-render sentinel or **Show more** control.
- Empty state.
- Error state.
- Toast/status region.
- Footer and data-version information.

JavaScript populates data-driven content after loading the JSON catalogue.

### 13.2 Suggested semantic structure

```html
<header class="site-header">
  <a class="site-brand" href="./">Emoji Copy</a>
  <form class="search" role="search">
    <label for="emoji-search">Search emojis</label>
    <input
      id="emoji-search"
      name="q"
      type="search"
      autocomplete="off"
      enterkeyhint="search"
    >
  </form>
</header>

<main id="main-content">
  <nav aria-label="Emoji categories"></nav>
  <p id="result-summary" aria-live="polite"></p>
  <section id="emoji-grid" aria-busy="true"></section>
  <button id="show-more" type="button">Show more</button>
</main>

<div id="copy-status" role="status" aria-live="polite" aria-atomic="true"></div>
```

The final implementation may adjust class names but MUST preserve equivalent semantics.

### 13.3 Emoji card structure

Each card has two distinct actions:

- Open the detail page.
- Copy the emoji.

These actions MUST NOT be implemented as nested interactive elements.

Recommended structure:

```html
<article class="emoji-card">
  <a class="emoji-card__details" href="./waving-hand/">
    <span class="emoji-card__glyph" aria-hidden="true">👋</span>
    <span class="emoji-card__name">Waving hand</span>
  </a>

  <button
    class="emoji-card__copy"
    type="button"
    data-copy-value="👋"
    aria-label="Copy waving hand emoji"
  >
    <span aria-hidden="true">Copy</span>
  </button>
</article>
```

### 13.4 Hover, focus, and touch behaviour

The copy button:

- MAY be visually subdued by default on fine-pointer devices.
- MUST appear when the card is hovered.
- MUST appear when any card control receives keyboard focus.
- MUST remain focusable when visually subdued.
- MUST be visible by default on devices that do not support hover or use a coarse pointer.
- MUST have a visible focus indicator.
- MUST have a minimum usable touch target.

Copying occurs only after click, tap, Enter, or Space activation. Hovering alone MUST NEVER alter the clipboard.

Recommended CSS state model:

```css
.emoji-card__copy {
  opacity: 0;
}

.emoji-card:hover .emoji-card__copy,
.emoji-card:focus-within .emoji-card__copy,
.emoji-card__copy:focus-visible {
  opacity: 1;
}

@media (hover: none), (pointer: coarse) {
  .emoji-card__copy {
    opacity: 1;
  }
}
```

The production CSS MUST additionally handle reduced motion, contrast, target size, and disabled/error states.

### 13.5 Incremental rendering

The homepage SHOULD avoid inserting the entire catalogue into the DOM in a single blocking operation.

Recommended behaviour:

- Load the full JSON catalogue once.
- Build the in-memory search representation once.
- Render an initial batch, for example 100 to 150 cards.
- Render additional batches through a **Show more** button or an `IntersectionObserver` sentinel.
- Reset rendered batches when the query or category changes.
- Keep the result count accurate for the complete matching set, not merely the rendered batch.

A visible **Show more** fallback SHOULD remain available if automatic intersection loading is used.

## 14. Detail-page architecture

Each generated detail page MUST contain meaningful content before JavaScript runs.

### 14.1 Required content

A detail page includes:

- Link back to the homepage.
- Large native emoji glyph.
- Heading containing the emoji name.
- Prominent **Copy** button.
- Copyable emoji text.
- Code-point sequence.
- Category and subgroup.
- Keywords or common aliases.
- Related variants where available.
- Canonical URL.
- Page title and meta description.

Example heading:

```text
Waving hand emoji 👋
```

### 14.2 Copy control

The detail-page copy button uses a `data-copy-value` attribute or equivalent generated data. It MUST NOT use an inline `onclick` handler.

`detail.js` enhances the button and sends feedback to the shared status/toast component.

### 14.3 No-JavaScript behaviour

Without JavaScript:

- The emoji and its metadata remain readable.
- The user can manually select the emoji text.
- Navigation links continue to work.
- The page does not display a broken or permanently loading state.

The copy button MAY be hidden or disabled until JavaScript enhancement is available, provided a selectable emoji fallback is present.

## 15. Search architecture

### 15.1 Search source

Search uses the generated flat file at:

```text
/assets/data/emojis.json
```

The correct site base path is applied by the URL helper or by resolving relative to the JavaScript module.

### 15.2 Normalisation

`search.js` exposes pure functions for:

- Lowercasing.
- Unicode normalisation where helpful.
- Replacing punctuation and repeated whitespace.
- Treating spaces, underscores, and hyphens consistently.
- Tokenising queries.
- Building a normalised searchable string per emoji.
- Scoring and sorting matches.

The original emoji value and display name MUST remain unchanged.

### 15.3 Ranking

The initial search algorithm SHOULD use deterministic weighted matching:

1. Exact emoji match.
2. Exact slug match.
3. Exact normalised name match.
4. Exact alias match.
5. Name or alias prefix match.
6. Complete keyword token match.
7. Substring match.
8. Category or subgroup match.
9. Stable `sortOrder` as the final tie-breaker.

Generic searches SHOULD place a base emoji before its variants unless the query specifically identifies a variant.

### 15.4 Search performance

A linear scan over several thousand pre-normalised records is acceptable for version 1.

The implementation SHOULD:

- Precompute normalised search text after catalogue load.
- Debounce or schedule input processing lightly, approximately 50 to 100 milliseconds.
- Avoid a runtime fuzzy-search dependency initially.
- Avoid rebuilding the index for every keystroke.
- Use `DocumentFragment` or equivalent batched DOM insertion.

If measured catalogue growth later makes this inadequate, the `search.js` interface can be retained while its implementation changes.

### 15.5 URL state

Search state SHOULD be shareable.

Recommended parameters:

```text
/?q=wave
/?q=lock&category=objects
```

`url-state.js` is responsible for:

- Reading initial state.
- Updating state with `history.replaceState()` or `history.pushState()`.
- Preserving the GitHub Pages base path.
- Handling Back and Forward navigation.
- Avoiding a reload for normal search changes.

### 15.6 Keyboard shortcuts

The homepage MAY implement:

- `/` to focus the search box when the user is not already typing in a form control.
- `Escape` to clear the current search and category filter.

Keyboard shortcuts MUST be documented in accessible text and MUST NOT override normal text-entry behaviour.

### 15.7 Empty and failure states

No-result state:

```text
No emojis matched “query”. Try a shorter name or another keyword.
```

Catalogue-load failure:

- Display a clear inline error.
- Offer a retry control.
- Keep navigation and static page content usable.
- Log a useful technical error to the browser console without exposing sensitive data.

## 16. Clipboard architecture

### 16.1 Primary API

`clipboard.js` uses:

```js
await navigator.clipboard.writeText(emoji);
```

This call MUST occur as a direct result of a user activation.

GitHub Pages provides HTTPS, and local development MUST use an HTTP server rather than opening `index.html` through `file://`.

### 16.2 Fallback

A fallback MAY use a temporary, off-screen text control and a legacy copy command for browsers where the asynchronous Clipboard API is unavailable.

The fallback MUST:

- Use the exact emoji sequence.
- Restore the user’s focus.
- Remove temporary DOM content.
- Report failure honestly.

### 16.3 Feedback

After successful copy:

- Show a small non-modal status message such as `Copied 👋`.
- Announce the result through an `aria-live="polite"` region.
- Temporarily change the activated button label or icon.
- Do not move keyboard focus.
- Do not display a blocking alert or modal.

After failure:

- Show `Could not copy automatically`.
- Provide a selectable emoji fallback where practical.
- Do not claim the clipboard changed.

### 16.4 Event contract

Clipboard behaviour SHOULD be decoupled from rendering with a small result contract or custom event, for example:

```js
{
  ok: true,
  value: "👋",
  method: "clipboard-api"
}
```

This makes clipboard logic unit-testable and prevents homepage and detail-page code from duplicating feedback logic.

## 17. JavaScript module responsibilities

| Module | Responsibility |
|---|---|
| `app.js` | Homepage composition and initialisation only. |
| `catalogue.js` | Fetch, parse, validate basic runtime shape, cache, and expose catalogue data. |
| `clipboard.js` | Clipboard API, fallback, and copy result contract. |
| `detail.js` | Enhance generated detail-page controls. |
| `renderer.js` | Create safe DOM nodes, render cards, states, categories, and batches. |
| `search.js` | Pure query normalisation, indexing, matching, ranking, and filtering. |
| `site-paths.js` | Construct base-path-safe site and asset URLs. |
| `toast.js` | Non-modal visual and assistive feedback. |
| `url-state.js` | Query-string state and browser history integration. |

### 17.1 Module rules

Client modules MUST:

- Use native ES module syntax.
- Avoid global mutable application state where possible.
- Export pure functions for logic that can be tested without a browser.
- Use `textContent`, `setAttribute`, and DOM creation rather than concatenating untrusted HTML.
- Avoid inline scripts and inline event attributes.
- Avoid runtime dependencies unless an architecture change justifies one.
- Fail gracefully when optional browser features are unavailable.

## 18. CSS architecture

### 18.1 Files

- `tokens.css`: spacing, typography, radii, shadows, breakpoints, and colour custom properties.
- `base.css`: reset, body, headings, links, forms, and focus defaults.
- `layout.css`: site shell, header, grid, detail layout, and responsive rules.
- `components.css`: cards, buttons, search, categories, toast, badges, and states.
- `main.css`: import or layer entry point.

### 18.2 Conventions

CSS SHOULD:

- Use custom properties for design tokens.
- Use low-specificity selectors.
- Use a consistent component naming convention.
- Avoid IDs for visual styling.
- Avoid `!important` except for a documented accessibility override.
- Respect `prefers-reduced-motion`.
- Preserve visible focus indicators.
- Support zoom to at least 200% without loss of functionality.
- Keep copy controls usable at narrow viewport widths.

### 18.3 Native emoji font stack

The emoji glyph uses a native emoji-capable font stack, for example:

```css
font-family:
  "Apple Color Emoji",
  "Segoe UI Emoji",
  "Noto Color Emoji",
  sans-serif;
```

No downloadable emoji font is required for version 1.

## 19. Accessibility and usability requirements

The implementation SHOULD target WCAG 2.2 AA.

Mandatory behaviours include:

- A keyboard user can reach every detail link and copy button.
- Copy controls become visible on `:focus-within` and `:focus-visible`.
- Touch users do not depend on hover.
- Visible focus is not removed.
- Buttons have accessible names that identify the emoji being copied.
- Search has a persistent label, not only a placeholder.
- Result count changes are announced politely.
- Copy feedback is announced without stealing focus.
- Colour is not the only means of communicating state.
- Text and controls meet appropriate contrast.
- Motion is limited or disabled for users requesting reduced motion.
- Pointer targets are comfortably usable, with a target around 44 by 44 CSS pixels where practical.
- The page remains usable with browser zoom and text enlargement.
- Category controls communicate their selected state.
- The grid reading order matches the visual order.
- Decorative SVG icons use `aria-hidden="true"`.

Usability takes precedence over a visually minimal control that users cannot discover.

## 20. Security and privacy architecture

### 20.1 Runtime privacy

Version 1 MUST NOT use:

- Analytics.
- Tracking pixels.
- Advertising networks.
- Cookies.
- Fingerprinting.
- Third-party fonts.
- Third-party JavaScript.
- Remote emoji images.
- Cross-origin runtime API calls.

### 20.2 Content Security Policy

GitHub Pages does not provide application-controlled response headers, so a restrictive CSP SHOULD be provided with a `<meta>` element in generated HTML.

Example starting policy:

```html
<meta
  http-equiv="Content-Security-Policy"
  content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'"
>
```

The final policy MUST be tested in deployed GitHub Pages and local development. Directives unsupported in a meta-delivered CSP MUST NOT be assumed to work.

### 20.3 Safe DOM handling

Catalogue values are data, not trusted markup.

Client code MUST use safe DOM APIs. Build templates MUST HTML-escape names, keywords, categories, descriptions, and attribute values.

### 20.4 GitHub Actions security

Workflows MUST:

- Declare explicit minimum permissions.
- Keep pull-request jobs read-only.
- Pin third-party and GitHub-maintained actions to full immutable commit SHAs, with a comment naming the corresponding release.
- Use `npm ci`, not a mutable install command.
- Commit and review `package-lock.json`.
- Avoid interpolating untrusted pull-request values directly into shell commands.
- Avoid `pull_request_target` for building or executing contributor code.
- Avoid long-lived personal access tokens.
- Use the built-in `GITHUB_TOKEN` only with the permissions required by the job.

### 20.5 Dependency policy

The production browser application SHOULD have zero runtime package dependencies.

Development dependencies MUST have a clear purpose, be lockfile-pinned, and be reviewed through Dependabot pull requests.

## 21. Testing architecture

### 21.1 Test layers

#### Unit tests

Vitest unit tests cover isolated modules and pure logic.

Mandatory unit-test areas:

- Search normalisation.
- Search ranking and tie-breaking.
- Alias, keyword, category, and subgroup matching.
- Base-path-safe URL generation.
- Query-string parsing and serialisation.
- Clipboard success, fallback, and failure paths.
- Safe card rendering.
- Batched rendering state.
- Slug validation.
- Catalogue cross-record validation.
- Variant relationships.

#### DOM unit tests

A lightweight DOM environment tests:

- Copy button accessible labels.
- Hover-independent focus behaviour represented by class/state logic.
- Result and error-state rendering.
- Toast/status updates.
- Search form events.
- Category selection state.

CSS visual behaviour still requires browser/manual verification.

#### Build integration tests

Build tests use a small fixture catalogue and verify:

- `dist/index.html` exists.
- `dist/assets/data/emojis.json` exists.
- `dist/waving-hand/index.html` exists.
- Generated HTML contains the expected emoji, name, canonical URL, and copy control.
- Sitemap entries are correct.
- Redirect pages resolve to approved canonical routes.
- Unsafe slugs fail the build.
- Duplicate slugs fail the build.
- Root and project base-path builds both produce valid links.

#### Static validation

CI SHOULD validate:

- HTML.
- CSS.
- JavaScript linting.
- JSON schema.
- Formatting.
- Internal generated links.
- Missing local assets.

### 21.2 Coverage

Recommended initial thresholds:

- Statements: 85%
- Lines: 85%
- Functions: 85%
- Branches: 80%

Critical modules such as search, path handling, catalogue validation, and clipboard behaviour SHOULD exceed the global threshold.

Coverage is a guardrail, not a substitute for meaningful assertions.

### 21.3 Manual acceptance matrix

Before the first release, test at minimum:

| Area | Coverage |
|---|---|
| Desktop Chromium | Search, hover copy, detail route, keyboard copy |
| Desktop Firefox | Search, copy, direct route, feedback |
| Desktop Safari | Search, copy permissions, layout |
| iOS Safari | Touch-visible copy action, search, direct route |
| Android Chrome | Touch-visible copy action, search, direct route |
| Keyboard only | Full navigation, visible focus, copy feedback |
| Screen reader | Search labels, result count, button names, status announcements |
| Reduced motion | No unnecessary animation |
| Project Pages path | All assets and detail routes under `/repository/` |
| Domain root | All assets and routes under `/` |

### 21.4 Optional browser smoke tests

A later iteration MAY add a small Playwright suite for:

- Searching for `wave`.
- Copy-button activation with a mocked clipboard.
- Opening `/waving-hand/` directly.
- Confirming no failed local asset requests.

This is recommended but not required to begin the project.

## 22. Package scripts

The implementation SHOULD expose a predictable command interface:

```json
{
  "scripts": {
    "dev": "node scripts/dev-server.mjs",
    "build": "node scripts/build.mjs",
    "clean": "node scripts/build.mjs --clean-only",
    "data:validate": "node scripts/validate-data.mjs",
    "data:import": "node scripts/import-unicode.mjs",
    "lint": "npm run lint:js && npm run lint:css && npm run lint:html",
    "lint:js": "eslint .",
    "lint:css": "stylelint \"public/assets/css/**/*.css\"",
    "lint:html": "html-validate \"public/**/*.html\" \"templates/**/*.html\"",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "test": "vitest run --coverage",
    "test:watch": "vitest",
    "verify:build": "node scripts/verify-build.mjs",
    "check": "npm run format:check && npm run lint && npm run data:validate && npm run test && npm run build && npm run verify:build"
  }
}
```

Exact tool versions belong in `package.json` and `package-lock.json`.

## 23. Local development

### 23.1 Required commands

```bash
npm ci
npm run dev
```

The development server SHOULD:

- Build the current site into `dist/`.
- Serve it over `http://localhost:<port>/`.
- Map directory URLs to `index.html`.
- Rebuild when source, template, script, style, or data files change.
- Print the local URL and build errors clearly.
- Never expose files outside `dist/`.

Opening `public/index.html` directly through `file://` is unsupported because JSON fetching, ES modules, and clipboard security behave differently outside an HTTP context.

### 23.2 Local route verification

Developers MUST be able to open:

```text
http://localhost:4173/
http://localhost:4173/waving-hand/
```

The exact port may be configurable.

### 23.3 Project-path verification

A separate command or environment option SHOULD allow local testing beneath a base path:

```bash
SITE_URL=http://localhost:4173/emoji-copy/ npm run build
```

The resulting site can then be served so that tests verify GitHub project-site behaviour before deployment.

## 24. GitHub Actions architecture

### 24.1 `ci.yml`

Triggers:

- `pull_request`
- Pushes to `main`
- Manual dispatch, optionally

Minimum permissions:

```yaml
permissions:
  contents: read
```

Responsibilities:

1. Check out the repository.
2. Install the supported Node.js version.
3. Run `npm ci`.
4. Run `npm run check`.
5. Optionally upload the generated `dist/` as a short-lived CI artefact for review.

The job MUST NOT deploy and MUST NOT write to the repository.

### 24.2 `pages.yml`

Triggers:

- Push to `main`
- Manual dispatch

Required high-level jobs:

1. **Build**
   - Read-only repository permissions.
   - Configure GitHub Pages metadata.
   - Install dependencies with `npm ci`.
   - Run all quality checks.
   - Build with the Pages base URL.
   - Upload `dist/` with the official Pages artefact action.

2. **Deploy**
   - Depends on successful build.
   - Uses the `github-pages` environment.
   - Has only `pages: write` and `id-token: write` in addition to required read access.
   - Uses the official Pages deployment action.

Recommended workflow-level concurrency:

```yaml
concurrency:
  group: pages
  cancel-in-progress: false
```

The implementation SHOULD use these official action families:

- `actions/checkout`
- `actions/setup-node`
- `actions/configure-pages`
- `actions/upload-pages-artifact`
- `actions/deploy-pages`

Every `uses:` reference MUST be pinned to a full commit SHA. A comment SHOULD record the release tag represented by that SHA.

### 24.3 Pages environment protection

The `github-pages` environment SHOULD:

- Allow deployment only from `main`.
- Show the deployed URL.
- Optionally require approval for production if the repository’s governance model needs it.

### 24.4 Branch protection

`main` SHOULD require:

- Pull requests.
- At least one approval where practical.
- Passing CI checks.
- Resolved review conversations.
- No force pushes.
- No branch deletion.

### 24.5 Dependabot

Dependabot SHOULD check weekly for:

- npm development dependencies.
- GitHub Actions references.

Updates remain subject to the normal CI and review process.

## 25. Deployment configuration

### 25.1 Repository setup

The repository owner must configure:

- **Settings → Pages → Build and deployment → Source: GitHub Actions**.
- Required branch protection.
- The `github-pages` environment.
- An optional custom domain later.

### 25.2 Site URL

The build requires a canonical `SITE_URL`.

Sources, in preferred order:

1. The base URL emitted by the official Pages configuration action.
2. A repository environment variable for a custom domain or explicit override.
3. A safe local-development default.

The build MUST reject an invalid production URL.

### 25.3 No secrets required

The application itself requires no production secrets.

The deployment workflow uses GitHub-provided identity and token permissions. No API key or personal access token should be stored for normal Pages deployment.

## 26. Error handling and resilience

| Failure | Expected behaviour |
|---|---|
| Catalogue JSON cannot load | Show inline error and Retry; preserve static navigation. |
| Catalogue JSON is malformed | Stop initialisation, show error, log technical details. CI should have prevented deployment. |
| Clipboard permission/API fails | Show honest failure feedback and selectable emoji fallback. |
| Unknown detail route | Serve generated 404 page with link and search path back to the catalogue. |
| Unsupported emoji glyph | Still show and copy the Unicode sequence; appearance depends on the user platform. |
| Invalid or duplicate slug | Fail validation and build. |
| Broken generated asset link | Fail `verify-build.mjs`. |
| Unicode/CLDR upstream unavailable | Scheduled update fails without affecting the currently deployed site. |
| Update import changes an existing slug unexpectedly | Fail import or require explicit redirect approval. |
| Search query is empty | Return default catalogue ordering. |
| Search query is very long | Clamp to a reasonable length and handle safely. |

## 27. Performance architecture

### 27.1 Runtime budget targets

Initial targets, excluding the emoji JSON payload:

- JavaScript: under 75 KB uncompressed.
- CSS: under 50 KB uncompressed.
- No runtime framework bundle.
- No external font download.
- One primary catalogue request.
- No third-party network requests.

The emoji JSON SHOULD remain human-readable in source and may be minified in `dist/` without shortening field names.

### 27.2 Rendering strategy

- Use batched rendering.
- Reuse normalised search records.
- Clear and replace result fragments efficiently.
- Avoid attaching a unique listener to every card when event delegation is suitable.
- Avoid forced synchronous layout measurements in loops.
- Use CSS grid for layout.
- Do not add virtualisation until measurement shows it is necessary.

### 27.3 Caching

Version 1 will rely on normal browser and GitHub Pages HTTP caching.

A service worker is intentionally deferred because stale cache invalidation could cause old emoji data and generated routes to persist unexpectedly.

## 28. SEO and metadata

### 28.1 Homepage

The homepage SHOULD include:

- Descriptive `<title>`.
- Meta description.
- Canonical URL.
- Open Graph title and description.
- Favicon.
- Semantic heading structure.

### 28.2 Detail pages

Generated page metadata SHOULD follow a consistent pattern:

```text
Title:       👋 Waving hand emoji — Copy Emoji
Description: Copy the waving hand emoji 👋 and view its Unicode code point, category, and keywords.
```

The build MUST HTML-escape generated metadata.

### 28.3 Sitemap

`sitemap.xml` includes:

- Homepage.
- Every canonical emoji detail route.
- Other public static pages.

Legacy redirect routes SHOULD NOT be listed as canonical sitemap entries.

### 28.4 404 page

The generated `404.html` SHOULD:

- Explain that the emoji page was not found.
- Link to the homepage.
- Offer a search action or preserve the unknown final path segment as a suggested query.
- Use base-path-safe assets and links.

## 29. Licensing and data attribution

The repository MUST choose and include a source-code licence before public release. MIT is a reasonable default but remains an owner decision.

Unicode and CLDR source data have their own terms and attribution requirements. The implementation MUST:

- Retain required notices.
- Include appropriate attribution in repository documentation.
- Record source versions and provenance.
- Avoid copying page content, layout code, or proprietary assets from GetEmoji.

The project may be inspired by the usability of existing emoji-copy sites, but its code, design, and data pipeline must be independently implemented.

## 30. Adding an emoji: maintainer contract

A maintainer adding an emoji manually should need to:

1. Add or update one record in `data/emojis.json`.
2. Add optional aliases to `data/overrides.json`.
3. Run `npm run check`.
4. Review the generated detail page locally.
5. Open a pull request.

No maintainer should need to hand-create:

- A detail-page directory.
- Search-index code.
- A sitemap entry.
- A category card.
- A route-specific JavaScript file.

Those outputs are generated from data.

## 31. AI agent implementation sequence

An AI coding agent SHOULD implement the application in this order:

### Phase 1: Repository and tooling

- Create the documented directory structure.
- Add package metadata, lockfile, formatting, linting, and Vitest configuration.
- Add a minimal fixture catalogue and JSON schema.
- Add `.gitignore` for `dist/`, coverage, and local temporary files.

### Phase 2: Data validation and build generator

- Implement catalogue validation.
- Implement safe path and HTML escaping helpers.
- Implement deterministic build copying.
- Generate the runtime JSON file.
- Generate `/waving-hand/index.html` from a fixture record.
- Generate sitemap, robots, and 404 outputs.
- Add build integration tests.

### Phase 3: Homepage application

- Implement catalogue loading.
- Implement pure search and ranking.
- Implement URL state.
- Implement batched rendering.
- Implement category filtering.
- Add empty, loading, and failure states.

### Phase 4: Clipboard and feedback

- Implement shared clipboard module.
- Implement hover/focus/touch copy controls.
- Implement accessible toast/status feedback.
- Enhance generated detail pages.
- Add clipboard and DOM unit tests.

### Phase 5: Styling and accessibility

- Implement design tokens and responsive grid.
- Verify focus, contrast, touch targets, reduced motion, and zoom.
- Test desktop, mobile, keyboard, and assistive-technology flows.

### Phase 6: Complete data pipeline

- Implement Unicode/CLDR importer.
- Add source lock file and overrides merge.
- Import the selected release.
- Validate stable slugs and route collisions.

### Phase 7: Automation

- Add read-only PR CI.
- Add protected GitHub Pages build and deploy workflow.
- Add Dependabot.
- Add optional controlled update workflow.
- Pin all workflow actions to immutable SHAs.

### Phase 8: Documentation and release readiness

- Complete README and contributing guide.
- Document GitHub Pages setup.
- Add data attribution and licences.
- Run the full acceptance matrix.
- Confirm the deployed project-path URLs.

## 32. Definition of done

The initial release is complete only when all of the following are true:

- [ ] The site deploys from `main` to GitHub Pages through GitHub Actions.
- [ ] No backend is required.
- [ ] The homepage loads the JSON catalogue and displays emoji cards.
- [ ] Search finds emojis by name, alias, keyword, category, and slug.
- [ ] Searching `wave` or `hello` ranks the waving-hand emoji appropriately.
- [ ] Hover reveals a copy action on desktop.
- [ ] Keyboard focus reveals the same copy action.
- [ ] The copy action is visible and usable on touch devices.
- [ ] Hover alone never writes to the clipboard.
- [ ] Copy activation gives accurate visible and screen-reader feedback.
- [ ] `/waving-hand/` is a real generated static route.
- [ ] Refreshing or directly opening `/waving-hand/` works on GitHub Pages.
- [ ] The site works both at a domain root and beneath a repository base path.
- [ ] Adding a valid JSON record automatically produces a searchable card, route, and sitemap entry.
- [ ] Invalid, duplicate, unsafe, or reserved slugs fail CI.
- [ ] Unit and integration tests pass.
- [ ] Coverage thresholds pass.
- [ ] HTML, CSS, JavaScript, and JSON validation pass.
- [ ] Pull-request workflows have read-only permissions.
- [ ] Deployment uses the `github-pages` environment and minimum required permissions.
- [ ] GitHub Actions are pinned to immutable commit SHAs.
- [ ] The runtime makes no third-party requests.
- [ ] There are no adverts, pop-ups, cookie banners, or trackers.
- [ ] Source and Unicode/CLDR attribution are present.

## 33. Explicit implementation prohibitions

The implementing agent MUST NOT:

- Introduce a frontend framework without an approved architecture change.
- Add a backend, serverless function, or hosted database.
- Use SPA-only routing for emoji detail pages.
- Depend on a custom 404 hack for valid emoji routes.
- Copy an emoji automatically on hover.
- Hide the copy action from keyboard or touch users.
- Copy HTML, source code, or scraped content from GetEmoji.
- Fetch live Unicode data during every build.
- Commit `dist/` unless the repository owner explicitly changes this policy.
- Use inline `onclick` handlers.
- Insert catalogue content with unsafe `innerHTML`.
- Give write permissions to normal pull-request workflows.
- Deploy untested pull-request code directly to production.
- Add third-party runtime scripts, fonts, or analytics without explicit approval.

## 34. Future-compatible extensions

The architecture can later support these without replacing the core model:

- Favourites stored locally.
- Recently copied emojis stored locally.
- Multiple selected emojis copied as a sequence.
- Dark mode.
- Category landing pages.
- Localised catalogues generated from additional CLDR locales.
- A compact fuzzy-search index.
- Related-emoji recommendations.
- Keyboard command palette.
- PWA installation after a cache-invalidation strategy is designed.
- Custom domain deployment.
- Automated accessibility browser testing.

Each substantial extension should be documented with an architecture decision record.

## 35. References

Authoritative implementation references:

- GitHub Pages overview: <https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages>
- GitHub Pages custom workflows: <https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages>
- GitHub Pages publishing source: <https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site>
- Official Pages deployment action: <https://github.com/actions/deploy-pages>
- Official Pages configuration action: <https://github.com/actions/configure-pages>
- Official Pages artefact action: <https://github.com/actions/upload-pages-artifact>
- GitHub Actions secure-use guidance: <https://docs.github.com/en/actions/reference/security/secure-use>
- Unicode Emoji data: <https://www.unicode.org/Public/emoji/latest/>
- Unicode Emoji specification, UTS #51: <https://www.unicode.org/reports/tr51/>
- Unicode CLDR project: <https://cldr.unicode.org/>
- Unicode CLDR JSON data: <https://github.com/unicode-org/cldr-json>
- Clipboard `writeText()` API: <https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText>
- Clipboard API overview: <https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API>
- Secure contexts: <https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts>
