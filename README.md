# Ontology Studio

Ontology Studio is a local-first OWL 2 DL editor designed for static browser hosting, including
GitHub Pages. It
keeps workspace state in IndexedDB and supports multi-module Turtle workspaces without a backend.

The project code is licensed under the [MIT License](LICENSE).

## Repository layout

```text
site/                         Deployable application; the only folder uploaded to GitHub Pages
  index.html
  src/                        App, styles and Web Worker source
  vendor/                     Vendored runtime dependency
tests/                        VM tests, mutation check and performance probe
fixtures/                     Ontology fixtures used by tests
docs/                         Product and implementation plan
```

## Run

Serve [site](site) with any static HTTP server. The app uses relative paths, so it works below a
GitHub Pages project path.

Opening [site/index.html](site/index.html) directly is useful for local review, but a static server is the
recommended path because Web Workers and some browser security capabilities are origin-sensitive.

## MVP features

- Multi-module workspaces, namespaces and opaque stable IRI allocation.
- TBox, ABox and RBox browsing with scoped graph and relationship-list views.
- Search by label, CURIE, IRI and optional definition text.
- Named class, property and individual authoring, with common OWL 2 DL forms.
- Internal, non-editable structural blank nodes for restrictions and RDF lists.
- Manchester-style expressions for equivalence and supported class expressions.
- Atomic local, pasted and URL imports, with BFO, CCO and IAO presets.
- Read-only imports and clearly attributed local/imported entities.
- Structural QC with stable finding IDs, repair guidance and reasoned waivers.
- Undo/redo, IndexedDB autosave, recovery, deterministic Turtle serialization and ZIP reopen.
- Recoverable workspace reset with an optional backup ZIP; New, Reset, Reopen and Revert to session
  start keep the replaced workspace restorable from the Workspace menu.
- Module, combined, selected-branch and whole-workspace exports.
- Interactive relationship graph: parents above, children below, wrapped labels, pan, zoom,
  draggable nodes with per-entity remembered layouts, and keyboard equivalents.
- Hierarchy breadcrumb, pinned and recent entities, resizable panels and a keyboard-driven
  command palette (`Ctrl K`).
- System, light and dark themes.
- Keyboard, reduced-motion, focus and graph/list accessibility alternatives.

## Important limits

- No DL reasoner runs in the browser. QC explicitly says `No reasoner was run`.
- No SHACL authoring, collaboration, backend, authentication or repository write integration.
- URL imports are tried directly. A CORS failure leaves the workspace unchanged and offers local
  download/import instead of routing content through an untrusted proxy.
- Anonymous ABox individuals and unsupported blank-node patterns are blocking findings.
- Curated URLs are release-pinned; upgrades require a deliberate import action and review.

## Testing

The focused suite uses Node standard-library tests and the canonical local
`serverless_kit` harness:

From a machine with Node available:

```text
SERVERLESS_KIT_ROOT=/path/to/serverless_kit/src/index.mjs node tests/ontology-studio.test.mjs
```

`SERVERLESS_KIT_ROOT` points at the canonical harness; the repository deliberately does not copy
that shared test library.

Fixtures in [fixtures](fixtures) include valid structural OWL, an anonymous ABox blocker and a
cyclic hierarchy.

Run the browser-model benchmark with `node tests/performance.mjs`. It prints measured results by
default. Set `PERFORMANCE_REPORT` to explicitly write a machine-local JSON report.

## Deployment

The [GitHub Pages workflow](.github/workflows/deploy-pages.yml) uploads only [site](site). Tests,
fixtures, plans and development documentation are not deployed. On a GitHub plan that supports
Pages for the chosen repository visibility, select **GitHub Actions** as the Pages source, then
run the workflow manually. It does not deploy on every commit while Pages is unavailable.

The repository is intended for public static hosting. Review the publication trade-offs before
adding any new asset to the deployed `site/` directory.

## Public versus private

Making the repository public is required to use free GitHub Pages on the current account plan.
The main benefit is a shareable site URL and easier discovery, forking, reuse and portfolio review.

The downsides are:

- The complete repository and commit history become downloadable by anyone.
- A later secret, personal detail or internal-only note cannot be reliably reclaimed from existing
  forks and clones.
- Pages serves the complete static site without authentication; restricting the application page
  is not possible from the client alone.
- The tests, plan and development documentation become public along with the deployed app.
- Future contributors can copy, fork and redistribute project code under the MIT License.
- N3.js remains governed by its own MIT notice in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Public visibility does not upload the user's ontology workspaces: the app stores them in the
browser's IndexedDB. Ontology data leaves the browser only through an explicit export, import or
manual sharing action. This is a useful separation, but every future static asset added to the site
must still pass the disclosure gate before publication.

## Data

Nothing is sent to a server by the application. Workspace state is local to the browser origin;
use ZIP export for portable backup or transfer. Imported ontology contents are cached in the
workspace and remain separate from editable modules.
