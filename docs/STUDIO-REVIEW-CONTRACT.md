# Ontology Studio Review Contract

## Purpose

Ontology Studio imports bounded review packages from the CCH Ontology repository.
The imported workspace is review-only.
The owner can answer package questions, but the owner cannot author ontology statements.

The CCH owner decision workbook remains authoritative for business approval.
Ontology Studio does not approve or release a CCH ontology.

## Package boundary

The importer accepts only these ZIP member paths:

```text
manifest.json
ontology/<name>.ttl
review/review-envelope.json
review/evidence-index.json
review/response-template.json
dependencies/catalog-v001.xml
dependencies/dependencies.lock.json
dependencies/vendor/<path>
validation/<name>.json
```

The importer rejects:

- Traversal, absolute, non-NFC, duplicate and case-colliding paths.
- Members outside the allowlist.
- Missing members.
- Changed member or package hashes.
- Duplicate question and evidence IDs.
- Missing evidence locator, anchor or source hash.
- Absolute evidence source paths.
- Private Material, source-record and `CCH_0000224` individuals.
- Unresolved and unpinned OWL imports.
- Stale response envelopes.

The package hash uses `cch-canonical-tree-sha256-v1`.
ZIP metadata, compression and timestamps do not enter the hash.

## Review-only workspace

An imported workspace stores:

- `workspace_mode: review-only`
- Package ID and canonical package hash
- Source fingerprint and frozen snapshot identity
- Ontology and dependency member hashes
- Review questions, packet routes and evidence IDs
- Response drafts and authenticated review events

Every imported ontology source is read-only.
The UI blocks entity authoring, module edits, undo and redo.

## Response flow

1. The owner opens the Review tab.
2. The owner selects one package option.
3. The owner records an answer, rationale, review reference and identity.
4. Studio recomputes loaded member hashes.
5. Studio requires a valid package and source fingerprint.
6. Supabase validates the assignment and previous event.
7. Supabase appends an immutable review event.

Allowed local response states are `answered`, `needs-evidence` and `deferred`.
Approval is a separate database event.
An answer is never an approval.

## Workbook flow

The CCH owner workbook exports the same decision-envelope contract.
Ontology Studio accepts the JSON envelope.
Ontology Studio does not accept XLSX files directly.

The workbook importer refuses:

- Stale source fingerprints.
- Extra, removed or renamed sheets.
- Changed question text.
- Unknown question IDs.
- Unknown selected options.
- Answered responses without rationale or a review reference.

## Proposals

An ontology specialist can export a proposal only after an authenticated
`decision-approved` event exists for the current package.
The proposal names:

- The approved decision event.
- Affected CCH IRIs.
- Intended meaning and ontology placement.
- Expected and forbidden entailments.
- Competency and mapping evidence.

The export is a JSON download.
It does not mutate the CCH source repository.

## Supabase

The review migration creates:

- `review_bundles`
- `review_assignments`
- `review_events`
- `review_checkpoints`

The browser cannot insert, update or delete these tables directly.
Guarded functions verify identity, assignment, package hash, question, state
transition and prior event ID.
Checkpoint restore creates a new event.

## Current gate status

The package and browser contracts are implemented with synthetic fixtures.
The Product owner decisions remain open.
The CCH exporter therefore refuses the governed Product package.

Production Product packaging, Supabase assignment approval, trusted approval
retrieval and CCH patch application remain blocked.
