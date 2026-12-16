# Ontology Studio - MVP Plan

## 1. Confirmed scope

Build a private, local-first ontology editor published as a GitHub Pages web app for one
primary user.

The app:

- Uses Ponytail engineering discipline: the smallest complete implementation, few dependencies,
  no speculative extension framework and no abstractions without an immediate user need.
- Has no collaboration, shared accounts, repository integration or backend.
- Uses multi-module workspaces.
- Supports OWL 2 DL editing and Turtle import/export.
- Supports separate TBox, ABox and RBox views.
- Exposes no blank nodes in the authoring UI and never creates an editable blank-node entity.
- Does not include SHACL or shape authoring in the MVP.
- Shows asserted ontology relationships. It does not imply inferred knowledge.
- Does not claim logical consistency without a real DL reasoner.
- Imports frequently used external ontologies, initially BFO, CCO and IAO.

Language, framework and graph library are implementation choices. Select the simplest mature
browser stack that supports RDF parsing, deterministic Turtle serialization, Web Workers and
IndexedDB. Avoid dependencies not justified by a concrete MVP screen or test.

## 2. Terminology

- **IRI**: stable identifier generated for an entity or ontology.
- **URL**: network location used to retrieve an imported ontology.
- **Namespace**: prefix-to-IRI mapping that can be added, edited or removed per workspace.
- **Module**: editable Turtle document inside one workspace.
- **Import**: read-only ontology loaded from a URL or local file.

When the earlier request said "URL", the plan interprets generated entity identifiers as
**IRIs** and network retrieval locations as **URLs**.

## 3. MVP user outcomes

The user can:

1. Create a multi-module workspace and configure its ontology base IRI.
2. Add, edit and remove namespace mappings.
3. Import one or multiple Turtle files.
4. Add frequently used ontologies from curated presets or a custom URL.
5. Keep imported ontologies read-only and visually distinct from local modules.
6. Browse an ontology-level hub-and-spoke map, then classes, individuals and properties in the
   selected ontology's TBox, ABox and RBox views.
7. Search by label, alternate label, CURIE and full IRI.
8. Select an entity and see only its asserted lineage and direct relationships.
9. Follow lineage across namespace and module boundaries.
10. Hover a node or edge to preview useful metadata and relationships.
11. Edit class parents, equivalence and common OWL restrictions.
12. Edit property domain, range, characteristics, inverse properties and chains.
13. Edit named individuals and OWL 2 DL facts without exposing or manually creating blank nodes.
14. Save locally, undo and redo, and recover unsaved work after refresh.
15. Export the entire project, one module or one combined Turtle document.
16. Run structural and OWL-profile checks before export.

## 4. Workspace model

```text
ontology-project.json
modules/
  main.ttl
  domain.ttl
  individuals.ttl
imports/
  index.json
  snapshots/
checks/
  latest.json
```

The manifest stores:

- Workspace title, description and base IRI.
- Module list, labels and ownership.
- Namespace prefix mappings.
- IRI allocation counters or reservations.
- Curated and custom import definitions.
- Pinned import versions and local snapshots.
- Display preferences and saved views.
- Validation waivers with reasons.
- Application/schema version for future migrations.

One workspace contains several modules, but the interface edits one module at a time unless a
bulk operation explicitly lists every affected module.

## 5. Main layout

Header:

- Workspace selector.
- Module selector.
- TBox / ABox / RBox tabs.
- Global search and command palette.
- Validation state.
- Undo and redo.
- Import.
- Export.

Body:

- Left: ontology-source navigator on the workspace overview; an expandable class, individual or
  property tree after opening one ontology.
- Right: selected-entity workbench with overview, relationship, classification/usage and Turtle
  tabs.

Responsive behavior:

- Switch between Browse and Entity regions on narrow screens.
- Preserve useful keyboard navigation and a graph-independent list view.

## 6. Namespace management

The namespace manager supports:

- Add prefix and IRI.
- Edit prefix or IRI with a collision preview.
- Remove a mapping when local entities using the prefix can be converted to another valid prefix.
- Mark a namespace as default for new entities.
- Detect duplicate prefixes, duplicate IRIs and reserved OWL/RDF prefix misuse.
- Display provenance: local module, imported ontology or vocabulary dependency.
- Choose a safe fallback display for an entity whose namespace mapping was removed.

Removing a mapping never changes entity IRIs. It only changes prefix serialization and display.
If an IRI is still used, show its full IRI until another mapping is assigned.

Cross-namespace lineage remains visible by default when it is directly connected to the
selected entity. Color and source badges distinguish namespaces and modules.

## 7. TBox, ABox and RBox

### 7.1 TBox

Manage:

- Classes.
- Parents and children.
- Equivalent classes.
- Disjoint classes.
- OWL restrictions.
- Labels, definitions, comments and deprecation.

OWL restrictions and RDF lists may be encoded internally with structural blank nodes by the RDF
serializer. These are implementation details, are never exposed as selectable graph entities,
and are not available for manual creation or annotation. User-authored individuals remain named
IRIs. The distinction is necessary because common OWL 2 ontologies use structural blank nodes
for valid class expressions and lists.

### 7.2 ABox

Manage:

- Named individuals only; anonymous ABox individuals are not supported.
- Class assertions.
- Object-property facts.
- Datatype-property facts.
- Same-as and different-from statements.

Reject anonymous ABox individuals and any unsupported blank-node pattern. Recognize and
preserve the structural blank-node patterns required by supported OWL 2 expressions and RDF
lists without displaying them as entities.

### 7.3 RBox

Manage:

- Object, datatype and annotation properties.
- Parent and child properties.
- Equivalent and inverse properties.
- Domain and range.
- Functional, inverse-functional, transitive, symmetric, asymmetric, reflexive and
  irreflexive characteristics.
- Property chains.
- Property disjointness.

## 8. Selection and lineage

Selecting an entity renders a workbench of bounded asserted information:

- The selected entity.
- Direct parents and direct children for classes/properties.
- Direct equivalent entities.
- Direct domain/range or usage relationships.
- Direct restrictions involving the selected class.
- Cross-module and cross-namespace entities when directly connected.

Long relationship lists are expanded only on request. The UI must state:

- What is visible.
- How many direct neighbors exist.
- Which expansions came from imported ontologies.

The navigator must include orphan entities and must not depend on a graph visualization.

### 8.1 Hover behavior

Hovering an entity row shows, after a short stable delay:

- Preferred label and CURIE.
- Full IRI.
- Namespace and source module/ontology.
- Entity kind.
- Definition when available.
- Parent and child counts.
- Property domain/range summary.
- Direct relationship count.

Hovering a relationship shows:

- Relation/property label.
- Predicate IRI.
- Source and target identifiers.
- Asserted/in-source module.
- A one-line semantics explanation for common OWL/RDFS relations.

Tooltips must be keyboard reachable and must not contain the only route to information.

### 8.2 Search

Search ranks:

- Preferred and alternate labels.
- Local names.
- CURIEs.
- Full IRIs.
- Definitions only when the user enables that scope.

Ranking supports exact, prefix, token, acronym and bounded typo/transposition matches. Search
normalizes case, diacritics, punctuation and CamelCase boundaries while preserving stable IRI
matching. Large ABox searches remain bounded and incremental.

Results show label, CURIE, kind, source namespace, module/ontology and editability.

### 8.3 App-wide contextual explanations

Every action, relation and ontology editor control has a reusable contextual-help definition
containing:

- Short title.
- One-sentence explanation of what it does.
- One concrete ontology example.
- Semantic warning or side effect when relevant.
- Optional formal name and Turtle shape.
- Context-specific values from the selected entity, property or module.

Help appears on mouse hover and keyboard focus. It is also available through the context menu
or an adjacent help button, so hover is never the only access path.

Examples:

- **Add parent**: "Adds an asserted subclass relationship. Example: `Battery` is a subclass of
  `Physical Entity`."
- **Equivalent class**: "Declares a necessary-and-sufficient definition. Example:
  `Battery-powered Vehicle` is equivalent to `Vehicle` with `has power source` some `Battery`."
- **Set domain**: "Any subject using this property is entailed to belong to the domain class.
  Example: every subject of `has part` is a `Material Entity`."
- **Set range**: "Any object of this property is entailed to belong to the range class. Example:
  every object of `occurs in` is a `Site`."
- **Some values from**: "Requires at least one value of the stated kind. Example: a `Person`
  has at least one `Role`."
- **Only values from**: "Restricts all existing values to the stated kind but does not require a
  value. Example: every recorded `has ingredient` value must be a `Material Entity`."
- **Property chain**: "Composes two properties. Example: `located in` followed by `part of`
  implies `located in`."
- **Deprecate entity**: "Marks the IRI as obsolete while keeping it stable. Example: deprecate
  `LegacyCustomer` and point new work to `Customer`."
- **Remove namespace mapping**: "Removes only the prefix alias; full IRIs remain unchanged.
  Example: removing `cco:` displays the complete CCO IRIs."

Relation help is consistently available on graph edges, graph labels, hierarchy rows, domain and
range controls, restrictions, property characteristics, individual facts, relation search
previews and validation repairs.

Action help is consistently available on toolbars, menus, side-panel buttons, import/export
steps, namespace management, modules, waivers, repairs and confirmations.

When generic help is insufficient, generate the example from the selected context. For example,
hovering `Add parent` for `ElectricCar` uses `ElectricCar is a subclass of <candidate>`.

Help content must be:

- Short enough for a tooltip.
- Stored in one catalog rather than duplicated in components.
- Testable for completeness by action/relation ID.
- Localized and independent from implementation code.
- Explicitly labeled as an example, not as an assertion in the user's ontology.
- Written to explain OWL open-world consequences plainly.

Destructive or semantically significant actions explain the effect before confirmation:
what remains, what is rewritten, what is removed and what a later reasoner may infer.

## 9. Entity side panel

Stable sections:

1. Identity: label, IRI, CURIE, type and owner module.
2. Definition and annotations.
3. Parents, children and equivalents.
4. Domain, range, restrictions and usage.
5. Namespace and import provenance.
6. Validation findings.
7. Raw asserted Turtle for the entity.

Editing a label never changes its IRI. Editing an IRI is a separate operation with a preview
and explicit reference rewrite.

Entity actions:

- Copy label, CURIE, IRI and Turtle snippet.
- Rename label.
- Deprecate and nominate replacement.
- Change IRI with reference preview.
- Open source module.
- Pin entity or save its view.
- Add parent, equivalent, relation or annotation.

## 10. OWL 2 DL editor

Support the practical OWL 2 DL constructs listed below without exposing blank nodes to the
user:

- `SubClassOf`.
- `EquivalentClasses`.
- `DisjointClasses`.
- Existential and universal restrictions.
- Qualified minimum, exact and maximum cardinality.
- `HasValue`.
- Intersection, union and complement.
- `ObjectProperty`, `DatatypeProperty` and `AnnotationProperty`.
- Domain, range, inverse, equivalence and disjointness.
- Property characteristics.
- Property chains.
- Individual facts and type assertions.
- Same/different individual assertions.

Each construct shows:

- Plain-language explanation.
- Manchester-style expression where practical.
- Turtle preview.
- Profile impact.
- Side effects expected if later evaluated by a reasoner.

The editor rejects unsupported RDF shapes rather than approximating their meaning.

### 10.1 Equivalence

The editor distinguishes:

- Subclass: necessary condition.
- Equivalent class: necessary and sufficient definition.

Before saving an equivalent class, display a warning that a reasoner may classify additional
instances under it. Default to subclass unless the user explicitly selects equivalence.

### 10.2 Domain and range

Display domain/range as entailment, not validation:

- Existing subjects/objects affected.
- Imported and local classes that may receive new types.
- Declared-disjoint conflicts detectable without a reasoner.

Do not offer SHACL generation in the MVP.

### 10.3 Restrictions

Guard against common authoring mistakes:

- Bare `only` does not require a value.
- `some` requires at least one value.
- Cardinality may imply identity when the unique-name assumption is absent.
- Annotation properties cannot be used in these logical restrictions.
- Union/complement/cardinality affects the declared OWL 2 DL profile but is allowed.

## 11. Stable IRI generation

For each editable module:

- One base IRI or namespace.
- One configurable IRI pattern.
- Opaque stable local identifiers by default.
- No IRI derived from a mutable label.
- Collision checks across all local modules and loaded imports.
- Reserved IDs committed atomically with the new entity.

Recommended default:

```text
https://example.org/ontology/TERM_000001
```

Label changes do not change the identifier. Moving between modules requires an explicit
reference-rewrite preview.

## 12. Imports

Supported import sources:

- One or multiple local Turtle files.
- Pasted Turtle.
- Public URL.
- Curated presets for BFO, CCO and IAO.

The curated list stores:

- Display name.
- Canonical download URL.
- Source/version page.
- Expected ontology IRI.
- Optional required imports.
- Last verified date.

Do not hard-code downloaded ontology contents into the app bundle when a release-pinned URL
and local snapshot can be managed more safely.

Initial curated import catalog, verified on 2026-11-29:

| Ontology | Release | Direct import URL | Ontology IRI | Release page |
|---|---|---|---|---|
| BFO 2020 | `release-2024-01-29` | `https://raw.githubusercontent.com/BFO-ontology/BFO-2020/release-2024-01-29/src/owl/bfo-core.ttl` | `http://purl.obolibrary.org/obo/bfo.owl` | `https://github.com/BFO-ontology/BFO-2020/releases/tag/release-2024-01-29` |
| CCO | `v2.2` | `https://github.com/CommonCoreOntology/CommonCoreOntologies/releases/download/v2.2/CommonCoreOntologiesMerged-2.2.ttl` | `https://www.commoncoreontologies.org/CommonCoreOntologiesMerged` | `https://github.com/CommonCoreOntology/CommonCoreOntologies/releases/tag/v2.2` |
| IAO | `v2026-03-30` | `https://raw.githubusercontent.com/information-artifact-ontology/IAO/v2026-03-30/iao.owl` | `http://purl.obolibrary.org/obo/iao.owl` | `https://github.com/information-artifact-ontology/IAO/releases/tag/v2026-03-30` |

Version IRIs:

- BFO: `http://purl.obolibrary.org/obo/bfo/2020/bfo-core.ttl`.
- CCO: `https://www.commoncoreontologies.org/2026-08-13/CommonCoreOntologiesMerged`.
- IAO: `http://purl.obolibrary.org/obo/iao/2026-03-30/iao.owl`.

Preset behavior:

- Store the release-pinned URL, release page, ontology IRI, version IRI and verified date.
- Pin the currently selected release so the same workspace does not change unexpectedly.
- Permit checking for a newer release, but require an explicit upgrade action and diff preview.
- Deduplicate the same ontology/version if BFO is included through a CCO import and also selected
  directly.
- Treat IAO as an ontology with possible external imports; resolve and cache each dependency in
  the import transaction or report the unresolved dependency without discarding the workspace.
- Keep the merged CCO preset separate from CCO modules. Use the merged asset for the simplest
  initial import experience.

### 12.1 Import transaction

1. Read or fetch source.
2. Parse in a Web Worker.
3. Inventory classes, individuals, properties, namespaces and ontology IRIs.
4. Resolve requested dependencies.
5. Detect collisions and unsupported blank-node constructs.
6. Show changes by TBox/ABox/RBox.
7. Choose editable module or read-only import.
8. Commit all files atomically.

Failure leaves the previous workspace unchanged. Error details distinguish malformed Turtle,
network failure, CORS restriction, missing import and unsupported construct.

### 12.2 CORS limitation

GitHub Pages cannot make a browser fetch every public ontology URL. The MVP should:

- Try direct browser fetch first.
- Explain CORS clearly when blocked.
- Offer local file download/import as the fallback.
- Cache successful imports locally.

Do not send the ontology through an untrusted third-party proxy. Adding a server proxy is
outside the MVP.

### 12.3 Imported ontology behavior

External terms:

- Are read-only.
- Remain searchable.
- Participate in lineage and relation display.
- Are marked by source namespace and import label.
- Can be referenced by local axioms.
- Cannot be renamed or redefined without explicit local-copy action.

## 13. Structural and profile quality checks

Checks should be fast enough to run after edits and before export.

### 13.1 Identity and syntax

- Turtle parse errors.
- Invalid/relative IRI where no base is available.
- Prefix collision.
- IRI collision.
- Duplicate local labels after normalization.
- Unknown foreign IRI.
- Local term in a reserved foreign namespace.

### 13.2 Hierarchy and property checks

- Cyclic `subClassOf`.
- Cyclic `subPropertyOf`.
- Disjoint-ancestor crossings visible from asserted ancestry.
- Property used but undeclared or not imported.
- Class used but undeclared or not imported.
- Object property with literal values.
- Datatype property with IRI values.
- Domain/range on annotation properties.
- Deprecated entity in new local statements.
- Orphan local entity.
- Ambiguous punning.

### 13.3 OWL authoring checks

- Equivalent classes whose bodies exactly duplicate another local definition.
- Bare `only` restriction without `some` or an explicitly accepted existence policy.
- Cardinality that can imply identity.
- Functional or inverse-functional property requiring review.
- Property chain with incompatible domain/range.
- A restriction that uses an annotation property.
- Construct outside the selected OWL 2 DL syntax subset, if a subset is configured.

### 13.4 Blank-node policy check

Structural blank nodes used by supported OWL axioms and RDF lists may be parsed, indexed and
serialized internally, but never presented as editable entities. Anonymous ABox individuals or
unsupported blank-node graph patterns are blocking findings. Never silently skolemize them.

### 13.5 Findings

Every finding includes:

- Stable rule ID.
- Severity.
- Entity IRI or statement identity.
- Namespace and source module.
- Explanation.
- Repair action.
- Navigation target.
- Waiver state.

A QC summary includes checked file/module/entity/statement counts. A clean result says
`No reasoner was run`; it does not say the ontology is consistent.

## 14. Reasoner status

No browser DL reasoner is required for the MVP. Structural checks detect selected modelling
problems, not logical consistency.

Future reasoning must be a separate optional feature and must state:

- Which reasoner ran.
- Which version ran.
- Which ontology modules/imports were included.
- Whether the result was classification, consistency or explanation.
- Whether the generated inferences are temporary or exportable.

Do not add inferred edges to the normal asserted graph without a visible `inferred` mode.

## 15. Import and export

### 15.1 Export

Support:

- Whole workspace ZIP containing manifest and modules.
- Individual module Turtle.
- Combined Turtle.
- Selected branch plus required imported/local dependencies.
- Copyable selected-entity Turtle.

Before export:

- Run syntax and structural checks.
- Block errors unless the user explicitly records a waiver.
- Use deterministic prefix and statement ordering.
- Ensure exported user terms have full valid IRIs.
- Report which imports are included versus referenced by URL.

### 15.2 Reopen

Importing an exported ZIP restores:

- Modules.
- Namespace mappings.
- Import declarations.
- IRI allocation state.
- Saved layout preferences.
- Schema version.

Do not restore search indexes; rebuild them.

## 16. Local persistence

Use IndexedDB for:

- Autosaved workspace.
- Import caches.
- Search index.
- Recent workspaces.
- Saved views.

Use a transactional save model:

- Draft change.
- Validate and apply command.
- Persist graph delta.
- Confirm state.

Recover interrupted saves by retaining the last valid snapshot and pending command log. Avoid
storing ontology text only in `localStorage`.

## 17. Editing behavior and QoL

Required:

- Undo and redo for every local edit.
- Autosave and recovery state.
- Dirty/saved indicators.
- Keyboard shortcuts and searchable command palette.
- Copy IRI, CURIE and Turtle.
- Resizable panels with persisted layout.
- Breadcrumb hierarchy navigation.
- Search within children and relationships.
- Recent entities and pinned entities.
- Fit-to-selection, zoom and reset layout.
- Dark mode and high-contrast support.
- Graph/list toggle.
- Bulk selection preview before any bulk edit.
- Confirmed deprecation rather than silent deletion.
- Error recovery without resetting the workspace.
- Contextual explanation and example for every action and relationship on hover and focus.

Accessibility is required for the MVP:

- Keyboard access to all controls.
- Focus restoration after dialogs.
- Visible focus.
- Screen-reader labels.
- Text/list alternative to graph-only information.

## 18. Large ontology design

Use a worker and indexed model:

- Parse and serialize in a Web Worker.
- Store RDF quads in an RDF/JS-compatible representation.
- Build canonical term, incoming-edge and outgoing-edge indexes.
- Build label, CURIE, IRI, parent/child and property-usage indexes.
- Keep ontology state separate from graph layout.
- Virtualize long entity lists.
- Load only local lineage into the renderer.
- Expand children or relations in bounded groups.
- Cache loaded imports in IndexedDB.

Performance rules:

- Never reparse the graph on entity selection.
- Never serialize on each keystroke.
- Never render the whole ontology merely because it was loaded.
- Do not fix an arbitrary node limit before measuring real fixtures.
- If a neighborhood is large, show a counted expandable group and a searchable list.

## 19. Testing

### 19.1 Core tests

- IRI allocation and collision prevention.
- Namespace add/edit/remove behavior.
- Prefix and CURIE resolution.
- Cross-namespace lineage.
- Import transaction rollback.
- Supported OWL 2 DL expressions.
- Blank-node rejection.
- Undo/redo.
- Deterministic export.
- ZIP/project reopen.

### 19.2 Round-trip tests

For every editable construct:

1. Parse fixture.
2. Apply UI model command.
3. Serialize Turtle.
4. Reparse output.
5. Compare RDF statements as a set.
6. Compare the application-visible entity model.

### 19.3 Negative fixtures

- Malformed Turtle.
- Anonymous ABox individual.
- Unsupported blank-node structure.
- Duplicate IRIs and labels.
- Prefix collision.
- Cyclic hierarchy.
- Unknown foreign term.
- Invalid domain/range use.
- Multi-file import where one file fails.
- CORS failure and local-file fallback.

### 19.4 Graph interaction tests

- Select from TBox/ABox/RBox search.
- Show direct cross-namespace parents and children.
- Expand and collapse a wide node.
- Verify unrelated ontology branches are absent.
- Use hover by mouse and keyboard.
- Verify list mode exposes the same relationships.
- Verify every action and relationship resolves to help containing an example.
- Verify hover and keyboard focus expose the same explanation.
- Verify destructive confirmations include the relevant semantic effect.

### 19.5 Performance fixtures

Create three representative fixture classes:

- Deep narrow hierarchy.
- Wide node with many children.
- Mixed TBox/ABox/RBox with many imported namespaces.

Measure parse, index, search, selection, validation and export. Record fixture size and actual
measurements before deciding performance gates.

## 20. Delivery phases

### Phase 1 - Core model

- Project/manifest schema.
- Multi-module model.
- Turtle parser/serializer adapter.
- Stable IRI allocator.
- Namespace management.
- Term and adjacency indexes.
- Undo/redo and IndexedDB save.

Gate: a multi-module project survives parse/edit/save/export/reparse without semantic drift.

### Phase 2 - Browser

- TBox/ABox/RBox navigation.
- Search.
- Scoped graph and list mode.
- Side panel.
- Cross-namespace lineage.
- Hover summary.

Gate: selection never renders an unrelated full ontology, and graph/list show the same asserted
relationships.

### Phase 3 - OWL editor

- Classes, properties and named individuals.
- Equivalence and hierarchy editor.
- Domain/range.
- Restrictions and property chains.
- Turtle explanation panel.

Gate: supported OWL 2 DL constructs round-trip and can be undone without exposing structural
blank nodes in the editor.

### Phase 4 - Import and validation

- Multi-file import.
- URL and curated BFO/CCO/IAO presets.
- Read-only imports.
- Structural QC.
- Blank-node blocker.
- Deterministic single/multi-module export.

Gate: all imports are atomic, CORS has a recoverable fallback and every QC rule has a negative
fixture.

### Phase 5 - Product hardening

- Web Worker processing.
- Large-list virtualization.
- Recovery flow.
- Keyboard and accessibility pass.
- Performance measurements.
- GitHub Pages deployment workflow.

Gate: measured large fixtures remain navigable through scoped lineage and list mode.

## 21. MVP non-goals

- Collaboration or repository write integration.
- GitHub authentication.
- User accounts.
- SHACL.
- Blank-node authoring, anonymous individuals or skolemization.
- Automatic reasoning or inferred mode.
- Arbitrary SPARQL querying.
- Real-time synchronization.
- Trusted proxy for CORS bypass.
- Full RDF/XML/JSON-LD/N-Triples UI support.

## 22. Implementation decisions to make once

These should be resolved at project start and then kept stable:

1. Exact browser application framework.
2. RDF parser/store/serializer library.
3. Incremental graph rendering library.
4. Canonical BFO, CCO and IAO release URLs.
5. Which OWL 2 DL constructs need direct GUI forms in MVP versus advanced expression mode.
6. Deterministic IRI counter policy across imported data and multiple modules.

## 23. MVP definition of done

The MVP is complete when a user can:

- Use a multi-module workspace with managed namespaces.
- Import BFO, CCO and IAO by preset or URL and local Turtle files.
- Add local axioms referencing imported classes and properties.
- Follow parents and children across namespaces and modules.
- Edit TBox, ABox and RBox using OWL 2 DL constructs.
- Inspect relationships on hover.
- Undo, save, recover and export.
- Reopen an exported project without semantic drift.
- See clear structural findings and explicit `No reasoner was run`.

## 24. CCH workspace UI/UX and visual-quality plan

This is the post-MVP product plan for making the app work well with the real CCH ontology
suite. It is based on a workspace containing local modules, imported dependencies, OWL
classes and a large product SKOS vocabulary. The goal is a calm, dependable authoring tool,
not a marketing dashboard or a generic AI product interface.

### 24.1 Browsable SKOS concepts and concept schemes

Add a **Vocabulary** view when an ontology source contains SKOS concepts or schemes.

- Count concepts and schemes separately from TBox classes, ABox individuals and RBox
  properties.
- Browse schemes, concepts, preferred labels, alternate labels, notations and definitions.
- Show `broader`, `narrower`, `related` and `inScheme` navigation.
- Search across labels, alternate labels, notation, CURIE and IRI.
- Default large vocabularies to a virtualized list or tree rather than a graph.
- Offer Graph only for a selected concept's bounded neighbourhood.
- Preserve keyboard selection and reveal the selected concept when filters change.

Done when every concept in the CCH product value vocabulary is counted, searchable and
selectable without rendering the full vocabulary in the DOM.

### 24.2 Ontology map semantics and scaling

Replace raw assertion counts with relationship summaries that a person can interpret.

- Aggregate repeated assertions between a source pair.
- Distinguish `owl:imports`, asserted cross-ontology references and unresolved dependencies.
- Put each aggregate edge behind an expandable evidence list containing predicate, count and
  source assertions.
- Do not represent instance-like or vocabulary-reference volume as ontology complexity.
- Identify ontology stubs, metadata-only modules, value vocabularies and content-bearing
  modules with distinct, readable labels.
- Use source-level status rather than making every ontology card equally prominent.

Done when a dense CCH workspace shows a small number of meaningful connections and the
assertion count can be inspected without dominating the map.

### 24.3 Readable graph strategy

Treat graph readability as more important than fitting every visible node into one viewport.

- Enforce a minimum readable graph scale; never shrink labels below the usable text threshold
  simply to make the whole graph fit.
- Default the ontology overview to a card/list layout when it exceeds the readable graph
  threshold.
- Default broad TBox hierarchies to list/tree mode.
- Keep Graph mode for a selected entity or a bounded local neighbourhood.
- Add **Focus selection** alongside Fit, Zoom and Reset.
- Cluster large ontology sets by source role or domain when useful.
- Offer grouped expansion such as “12 more children” instead of rendering every child.

Done when the unmodified CCH overview is navigable without zooming until labels are readable,
and the selected-content graph still supports pan, zoom, keyboard movement and list fallback.

### 24.4 Compact namespace and dependency display

- Import prefix mappings from Turtle rather than repeatedly displaying full IRIs.
- Automatically display `cch:`, `cco:`, `skos:` and other declared prefixes in navigator and
  graph content.
- Keep the full IRI available in details, copy actions and an expandable or focusable label.
- Mark unresolved external terms as `External dependency not loaded`.
- Offer a direct action to locate, import or inspect the missing dependency.
- Preserve full source IRI in exports and semantic data; compact display must not modify RDF.

Done when common CCH and CCO terms are readable in-place and the user can distinguish a
compact display label from an unavailable dependency.

### 24.5 Mobile and narrow-screen shell

Replace the current vertically stacked three-pane layout with a focused mobile flow.

- Provide three mobile regions: **Browse**, **Canvas** and **Details**.
- Put Details in a bottom sheet or full-height drawer with an obvious close action.
- Default dense ontology and vocabulary content to list/tree mode on narrow screens.
- Move New, Reset, Cloud, Import and secondary global actions into an overflow or Workspace
  menu.
- Keep one visible primary action for the current context.
- Make main touch targets at least 44 CSS pixels and avoid precision-only icon controls.
- Keep the status bar compact; it must not obscure focused content or consume the working area.
- Preserve the selected entity and filters when moving among Browse, Canvas and Details.

Done when the core browse-select-inspect flow is usable at 375 px and 390 px without
horizontal scrolling or a long duplicated page.

### 24.6 Predictable navigation

- Represent ontology, entity, view, display mode and active search in the URL.
- Support browser Back and Forward with preserved scroll position and filter state.
- Generate shareable links for the selected ontology/entity where the local workspace permits
  it.
- Use consistent breadcrumbs: Workspace → Ontology → Entity.
- Keep the final label visible; disclose truncation through wrapping or an operable expansion.

Done when a user can move from ontology overview to an entity, use browser Back, and return to
the same workspace context without reconstructing it manually.

### 24.7 Recoverable, explainable import flow

Keep multi-file imports atomic, but make failure recovery visible and actionable.

- Add a pre-commit inventory with one row per file.
- Show status: parsed, dependency missing, unsupported construct, malformed, or duplicate.
- Preserve selected files and pasted text after failure.
- Offer **Remove failing file and retry** and **Import supported files only** as explicit choices.
- Explain the consequence of excluding a file, including broken or unresolved imports.
- Never auto-ignore a failed file.
- Keep workspace rollback behavior unchanged.
- Show parse progress per file and a final transaction result.

Done when one unsupported CCH dependency reports exactly which file failed, leaves the
workspace unchanged, and offers a clear recovery path without requiring the user to reselect
all files.

### 24.8 Authoring form and dialog quality

- Add a focusable error summary for multi-field failures and an inline error beside each field.
- Connect errors to fields with `aria-describedby` and `aria-invalid`.
- Preserve entered values after every failed submission.
- Validate most fields on blur, not on the first keystroke.
- Warn before closing a dialog with changed, unsaved form values; do not warn when untouched.
- Disable only controls for an operation currently in flight.
- Restore focus to the opener after close, or to the next logical control if it no longer
  exists.
- State the semantic consequence before destructive or identity-changing confirmations.

Done when invalid data is recoverable without re-entry and every modal can be completed,
cancelled or corrected with the keyboard.

### 24.9 Restrained visual system

The redesign should feel well made, product-specific and stable. Avoid visual conventions
that read as generic AI output or as a decorative concept mock-up.

#### Character

- Calm, editorial workbench rather than futuristic dashboard.
- Clear information hierarchy over visual effects.
- Dense where the work is dense; spacious where text and decisions need attention.
- Consistent native-feeling controls with one visual language.
- No decorative glow, excessive glass blur, gradient overload, floating gradient blobs,
  oversized rounded cards, random sparkles, or “AI assistant” motifs.
- No animation without a navigation, state or loading meaning.

#### Structure

- Retain a simple app shell: compact header, navigator, canvas, details panel and status bar.
- Use a consistent 4/8 px spacing scale.
- Limit border radii to a small system: compact control, standard panel and dialog.
- Use elevation only to separate overlays, not every surface.
- Keep typography close to the existing system UI; use a single measured type scale.
- Use monospaced text only for IRIs, CURIEs, Turtle and numeric identifiers.
- Keep graph labels, relation labels, long IDs and body copy on separate typographic levels.
- Use list/table alignment to make large content scannable rather than adding more cards.

#### Product identity

- Do not apply CCH branding to this application.
- Do not ship a CCH logo, CCH colour palette, CCH fonts or other organization-specific brand
  assets in the product shell, authentication screen, exports or supporting views.
- Keep the existing neutral Ontology Studio identity, product typography and technical colour
  system.
- Workspace labels and imported ontology content may name CCH data without turning the
  application itself into a branded CCH product.
- Preserve equal-quality system, light and dark themes; colour must never be the only state cue.

#### Controls and states

- One primary action per screen or dialog.
- Destructive actions use the same danger treatment everywhere and remain visually separated.
- Hover, focus, selected, disabled, busy, success, warning and error states must remain
  distinguishable in both themes.
- Use SVG icons from one consistent family with consistent stroke weight.
- Icon-only controls require accessible names; decorative icons remain hidden from assistive
  technology.
- Preserve existing keyboard and pressed state semantics.

Done when the app remains recognizably Ontology Studio: neutral, technical and independent of
CCH brand assets while handling CCH ontology content correctly.

### 24.10 Realistic CCH regression fixture

Keep a repeatable local review fixture representing:

- The CCH main entry point and domain modules.
- The shared core.
- Product TBox and product value vocabulary.
- A supported imported dependency set.
- One deliberately unsupported import.
- Large SKOS concept and concept-scheme counts.
- Cross-ontology imports and unresolved dependency references.

The fixture tests behavior, not production data publication:

- SKOS concept and scheme totals match the parsed source.
- Ontology relationship counts use aggregation rather than raw assertion volume.
- Large sources open in list/tree mode and remain responsive.
- Prefixes appear correctly and full IRIs remain available.
- Unsupported imports roll back and provide per-file recovery.
- Graph and List expose the same selected relationships.
- Mobile Browse/Canvas/Details transitions preserve selection.
- URL-backed Back/Forward restores state.
- Dialog errors, focus restoration and unsaved-change handling work without a pointer.

### 24.11 Delivery slices

1. **Vocabulary and source model**
   - Separate ontology, OWL and SKOS counts.
   - Add scheme/concept indexes.
   - Add virtualized vocabulary browsing.
2. **Dense-workspace navigation**
   - Aggregate ontology links.
   - Add readable graph thresholds and list/tree defaults.
   - Add compact namespace and unresolved-dependency states.
3. **Navigation and recovery**
   - URL-backed state.
   - Mobile region navigation.
   - Recoverable per-file import flow.
   - Dialog and field-error behavior.
4. **Visual refinement**
   - Consolidate spacing, typography, colour and control tokens.
   - Verify that the neutral Ontology Studio identity contains no CCH brand assets.
   - Validate light and dark modes.
5. **Verification**
   - CCH fixture checks.
   - Keyboard, reduced-motion, touch, responsive and graph/list parity.
   - Visual review at 375, 768, 1024 and 1440 px.

### 24.12 UI/UX definition of done

The CCH workspace upgrade is complete when:

- The large product vocabulary is visible and usable.
- Dense ontology relationships remain interpretable without exposing raw assertion noise.
- No important graph content is readable only after excessive zooming.
- Mobile uses a focused single-context flow rather than a stacked desktop layout.
- The user can recover from import and form failures without repeating work.
- Navigation state survives Back/Forward and can be shared when appropriate.
- The design looks intentionally restrained and product-specific, not generated from generic
  AI-dashboard conventions.
- The application contains no CCH logo, CCH brand palette or CCH font, while CCH workspace
  content remains accurate and readable.
- Keyboard, reduced-motion, contrast, touch-size and graph/list parity checks pass in both
  light and dark themes.
