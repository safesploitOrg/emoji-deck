# Contributing

Use Node.js 22 or newer. Install exact development dependencies with `npm ci`, then run
`npm run check` before opening a pull request.

Emoji records live in `data/emojis.json`. Published slugs are stable: if one must change, add the
old slug to `data/redirects.json`. Local aliases belong in `data/overrides.json`. Never hand-create
a generated route or commit `dist/`.

Upstream Unicode and CLDR refreshes are controlled changes. Pin the selected releases, verify and
record source digests in `data/sources.lock.json`, keep downloaded inputs out of normal builds, and
submit the resulting catalogue diff for review.

The project targets WCAG 2.2 AA. Verify new interactions with keyboard-only use, touch-sized targets,
visible focus, reduced motion, and accurate screen-reader feedback.
