# DSA Handbook

An interactive Persian-language data structures and algorithms handbook. The reader, diagrams, and algorithm lab run entirely in the browser. The original book's content, visual design, English simulator controls, syntax-highlighted code, and pre-rendered KaTeX formulas are retained.

## Publish on GitHub Pages

1. Extract this archive into a new repository, for example `dsa-handbook`. Commit all files, including `docs/` and `.nojekyll`.
2. Push to the `main` branch on GitHub.
3. Open **Settings → Pages → Build and deployment**.
4. Select **Deploy from a branch**, select `main` and `/docs`, and save.
5. GitHub will publish the generated site at `https://<username>.github.io/<repository>/` (or your configured custom domain).

The `docs/` directory is ready to publish as supplied. No package installation, backend, or GitHub Actions deployment workflow is required. All local asset paths are relative to the site, so repository subpaths work without a hard-coded base URL. Hash routes such as `#chapter_5` and `#lab/dijkstra` are unchanged.

## Local development

Requirements: Python 3.10+ and Node.js 20+ (Node is used only for tests and convenience commands). There are no npm or Python package dependencies.

```sh
npm run build       # regenerate docs/ from src/
npm test            # algorithm and diagram tests
npm run check       # verify docs/ matches src/
npm run serve       # preview at http://localhost:8000
```

Without npm, run `python3 scripts/build.py`, `node --test tests/*.test.js`, and `python3 -m http.server 8000 --directory docs` directly. Use an HTTP server rather than opening `docs/index.html` through `file://`, because modern browsers restrict local ES module loading.

## Project layout

```text
.
├── src/                       # Canonical editable sources
│   ├── index.html              # Page shell and ordered includes
│   ├── chapters/               # 10 numbered chapter fragments
│   ├── pages/                  # Home page and algorithm lab
│   ├── partials/               # Sidebar, topbar, footer, icons, simulator
│   └── assets/
│       ├── css/
│       │   ├── main.css        # Ordered stylesheet imports
│       │   ├── base/           # Design tokens, defaults, original typeface CSS
│       │   ├── layout/         # Shell and responsive rules
│       │   ├── pages/          # Home and chapter styles
│       │   ├── components/     # Simulator, SVG diagrams, playback
│       │   └── vendor/         # Original KaTeX stylesheet
│       ├── js/
│       │   ├── main.js         # UI state, playback, routing, initialization
│       │   ├── algorithms/     # Algorithm implementations by subject
│       │   ├── core/           # Demo registry, frame recorder, utilities
│       │   ├── visuals/        # Shared SVG renderers
│       │   └── data/           # Atlas examples, topic labels, formula markup
│       └── images/             # SVG favicon
├── docs/                      # Generated, deployable static site
├── scripts/build.py           # Dependency-free static assembly
├── tests/                     # Node built-in test runner
├── .github/workflows/         # CI checks, not a deployment mechanism
├── package.json
├── THIRD_PARTY_NOTICES.md
└── README.md
```

## Updating the handbook

**Edit `src/`, never `docs/` directly.** The build replaces the generated directory, including old assets. After every edit, rebuild, run tests, and commit both source and output.

- To update a chapter, edit its numbered HTML fragment. Preserve its `id`, `data-chapter`, atlas elements, and simulator slot. Lesson links are generated from `data-algorithms` identifiers.
- To update the look, change design tokens in `src/assets/css/base/foundation.css`, then the relevant component styles. The order of imports in `main.css` controls the cascade. Original embedded typeface data remains in its own CSS rather than in the main styles.
- To update a simulator, find its `demo(...)` registration in `src/assets/js/algorithms/`. The algorithm produces serializable snapshots through `step(kind, caption, state)`. Renderers and playback are shared, so the algorithm need not manipulate the DOM directly.
- To add a demo, register a unique identifier, chapter number, English title, input type, run function, and optional cost/sample/key metadata. Reuse an existing renderer where possible. If adding a new module, import it from `main.js` and the test suite. New cost labels should include corresponding KaTeX markup in `data/cost-markup.js`.
- To add an illustration, register a diagram in `data/diagrams.js` and reference it in the appropriate atlas entry in `data/topics.js`. Shared icons are SVG symbols in `partials/icons.html`.
- To add a chapter, add the HTML fragment, include it in `src/index.html`, update navigation and home links, and extend `data/topics.js` and the chapter coverage test. Use the existing chapter markup as a template.

## Validation and licensing

The tests exercise the default inputs of all registered algorithms, render their frames and atlas diagrams, and check sorting with duplicates and negative numbers. The CI workflow checks the committed generated site and runs the tests on pushes and pull requests.

The original third-party notices are retained in the page and copied to `THIRD_PARTY_NOTICES.md`. No license for the book's original text or code has been selected on the author's behalf. Choose an appropriate content/code license before inviting reuse; public GitHub hosting alone does not grant a general reuse license.
