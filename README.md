# Ontology Studio

Ontology Studio is a local-first OWL 2 DL editor designed for static browser hosting, including
GitHub Pages. It
keeps workspace state in IndexedDB and can save explicit, revision-checked cloud checkpoints to
Supabase. GitHub authentication restricts the deployed application to the configured account while
Supabase RLS independently protects database rows.

The project code is licensed under the [MIT License](LICENSE).

## Repository layout

```text
site/                         Deployable application; the only folder uploaded to GitHub Pages
  index.html
  src/                        App, styles and Web Worker source
  vendor/                     Vendored runtime dependency
supabase/migrations/          One-owner database schema and RLS migration
tests/                        VM tests, mutation check and performance probe
fixtures/                     Ontology fixtures used by tests
docs/                         Product and implementation plan
```

## Run

Serve [site](site) with any static HTTP server. The app uses relative paths, so it works below a
GitHub Pages project path.

Opening [site/index.html](site/index.html) directly is useful for local review, but a static server is the
recommended path because Web Workers and some browser security capabilities are origin-sensitive.
When reviewing from `localhost`, append `?local-preview=1` to bypass deployed sign-in without enabling
cloud access or uploading data.

## MVP features

- Multi-module workspaces, namespaces and opaque stable IRI allocation.
- Protégé-style class, individual and property trees with a graph-free entity workbench.
- Ranked fuzzy search by label, alternate label, local name, notation, CURIE and full IRI,
  with optional definition text.
- Named class, property and individual authoring, with common OWL 2 DL forms.
- Internal, non-editable structural blank nodes for restrictions and RDF lists.
- Manchester-style expressions for equivalence and supported class expressions.
- Atomic local, pasted and URL imports, with BFO, CCO and IAO presets.
- Read-only imports and clearly attributed local/imported entities.
- Structural QC with stable finding IDs, repair guidance and reasoned waivers.
- Undo/redo, IndexedDB autosave, recovery, deterministic Turtle serialization and ZIP reopen.
- GitHub-only application access, manual Supabase save/open/delete, and three retained cloud checkpoints.
- Recoverable workspace reset with an optional backup ZIP; New, Reset, Reopen and Revert to session
  start keep the replaced workspace restorable from the Workspace menu.
- Module, combined, selected-branch and whole-workspace exports.
- Expandable class hierarchy, class-grouped individual tree and property groups with kind-specific
  colour and shape.
- One workspace-wide ontology tree: classes from every module and import appear under `owl:Thing`,
  with individuals grouped by asserted class and properties grouped by kind.
- Workspace-wide search: a term resolves across every loaded module and import without requiring
  source-ontology selection.
- Hierarchy breadcrumb, pinned and recent entities, resizable panels and a keyboard-driven
  command palette (`Ctrl K`).
- System, light and dark themes.
- Keyboard, reduced-motion and focus support with a graph-independent hierarchical navigator.
- A dedicated Vocabulary view for SKOS concept schemes, concepts, alternate labels, notations
  and asserted broader, narrower, related and in-scheme navigation.
- Aggregated ontology-source relationships with inspectable assertion evidence and explicit
  unresolved-import status.
- Contract-checked review ZIP import with read-only owner review, source-bound response envelopes
  and decision-linked specialist proposal export.
- Append-only Supabase review events and checkpoint restore records.
- URL-backed ontology/entity/view/search state with browser Back and Forward restoration.
- Focused Browse, Canvas and Details navigation on mobile and no-CORS import recovery inventory.

## Important limits

- No DL reasoner runs in the browser. QC explicitly says `No reasoner was run`.
- No SHACL authoring, collaboration, custom application server or repository write integration.
- Cloud checkpoints are explicit rather than continuous background synchronization.
- URL imports are tried directly. A CORS failure leaves the workspace unchanged and offers local
  download/import instead of routing content through an untrusted proxy.
- Anonymous ABox individuals and unsupported blank-node patterns are blocking findings.
- Curated URLs are release-pinned; upgrades require a deliberate import action and review.
- CCH ontology content can be loaded as ordinary workspace data. The product shell intentionally
  contains no CCH logo, CCH colour palette or CCH font.
- Review packages are fail-closed. Product package approval, reviewer assignment and production
  release remain outside the Studio application.

## Testing

The focused suite uses Node standard-library tests and the canonical local
`serverless_kit` harness:

From a machine with Node available:

```text
SERVERLESS_KIT_ROOT=/path/to/serverless_kit/src/index.mjs node tests/ontology-studio.test.mjs
```

`SERVERLESS_KIT_ROOT` points at the canonical harness; the repository deliberately does not copy
that shared test library.

Run the review contract, security, brand and Supabase checks with:

```text
node tests/review.test.mjs
node tests/review-security.test.mjs
node tests/review-brand-guard.test.mjs
node tests/review-mutation.mjs
node tests/review-browser.mjs
node tests/supabase.test.mjs
```

See [the Studio review contract](docs/STUDIO-REVIEW-CONTRACT.md) for package, response, proposal
and rollback boundaries.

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
- Pages serves static assets without infrastructure authentication. Client-side gating is a UX
  boundary, while Supabase Auth and RLS protect cloud data.
- The tests, plan and development documentation become public along with the deployed app.
- Future contributors can copy, fork and redistribute project code under the MIT License.
- N3.js remains governed by its own MIT notice in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

The public site and source remain accessible, but editing and cloud data are restricted by Supabase
Auth and RLS. The app stores current work in the browser's IndexedDB; ontology data leaves the
browser only through an explicit export, import, manual cloud save or sharing action. Every future
static asset added to the site must still pass the disclosure gate before publication.

## Data

IndexedDB is the immediate autosave store for the browser origin. Supabase stores only workspaces
that the allowlisted user explicitly saves through the Cloud menu. A save stores the current
workspace snapshot and retains up to three earlier revisions. Use ZIP export for portable backup
or transfer. Imported ontology contents are cached in workspace snapshots and remain separate
from editable modules.

See [docs/SUPABASE.md](docs/SUPABASE.md) for the dashboard URL configuration, SQL migration and
free-tier operating model.
