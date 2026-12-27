import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(".");
const sourcePath = resolve(root, "site", "src", "app.js");
const source = readFileSync(sourcePath, "utf8");
const temp = mkdtempSync(join(tmpdir(), "ontology-studio-mutation-"));
try {
  const mutants = [
    {
      name: "anonymous blank node allowed",
      oldText: "return { ok: unsupported.length === 0, unsupported, blankCount: blankSubjects.size };",
      newText: "return { ok: true, unsupported, blankCount: blankSubjects.size };",
      assertion: /anonymous ABox blank node is blocked/,
    },
    {
      name: "SKOS concepts counted as zero",
      oldText: "concepts: entities.filter((entity) => entityTypesInSource(entity, source.id).includes(SKOS_CONCEPT)).length,",
      newText: "concepts: 0,",
      assertion: /synthetic workspace counts SKOS concepts separately/,
    },
    {
      name: "vocabulary list unbounded",
      oldText: "const rows = entities.slice(0, state.listLimit);",
      newText: "const rows = [...entities];",
      assertion: /large-vocabulary list remains bounded in the DOM/,
    },
    {
      name: "dense ontology layout always lists",
      oldText: "|| (data.models?.length || 0) > 8",
      newText: "|| true",
      assertion: /small ontology overviews preserve graph readability choice/,
    },
    {
      name: "graph fit clips wide content",
      oldText: "const scale = Math.max((maxX - minX) / Math.max(width, 1), (maxY - minY) / Math.max(height, 1), 1);",
      newText: "const scale = Math.min(Math.max((maxX - minX) / width, (maxY - minY) / height, 1), 1.25);",
      assertion: /graph fitting contains the rightmost node/,
    },
    {
      name: "large ontology QC uses argument spread",
      oldText: `for (const item of items) target.push(item);\n  return target;`,
      newText: `return target.push(...items), target;`,
      assertion: /large ontology QC avoids argument limits/,
    },
    {
      name: "mixed imports auto-commit",
      oldText: "if (review.blocking.length && !allowPartial) {",
      newText: "if (false && !allowPartial) {",
      assertion: /mixed import waits for explicit recovery/,
    },
    {
      name: "review-only authoring enabled",
      oldText: '  if (state.project?.review?.workspace_mode === "review-only") return false;',
      newText: "  if (false) return false;",
      assertion: /review-only mode blocks local ontology authoring/,
    },
    {
      name: "stale review member accepted",
      oldText: "    if (actual !== expected) throw new Error(`The review bundle changed; response submission is blocked for ${path}.`);",
      newText: "    if (false) throw new Error(`The review bundle changed; response submission is blocked for ${path}.`);",
      assertion: /a changed review member blocks response submission/,
    },
    {
      name: "fuzzy search disabled",
      oldText: "  entity.searchScoreCache = { key: cacheKey, value: best };\n  return best;",
      newText: "  entity.searchScoreCache = { key: cacheKey, value: 0 };\n  return 0;",
      assertion: /fuzzy search ranks typo matches/,
    },
    {
      name: "selected tree row omitted when paged",
      oldText: "  if (selected && !shown.some((row) => row.iri === state.selected)) shown.push(selected);\n  return shown;",
      newText: "  return shown;",
      assertion: /bounded tree retains the selected off-page entity/,
    },
    {
      name: "class members ignore subclass assertions",
      oldText: "  for (const iri of classIris) {\n    for (const member of incomingValues(iri, RDF_TYPE)) {",
      newText: "  for (const iri of [classIri]) {\n    for (const member of incomingValues(iri, RDF_TYPE)) {",
      assertion: /class members include individuals typed through subclasses in other sources/,
    },
  ];
  let killed = 0;
  let survived = 0;
  let unapplied = 0;
  for (const [index, mutation] of mutants.entries()) {
    const matches = source.split(mutation.oldText).length - 1;
    if (matches !== 1) {
      console.error(`${mutation.name}: mutation target matched ${matches} times`);
      unapplied += 1;
      continue;
    }
    const mutantPath = join(temp, `app-mutant-${index}.js`);
    const mutant = source.replace(mutation.oldText, mutation.newText);
    assert.notEqual(mutant, source, `${mutation.name} must alter the product`);
    writeFileSync(mutantPath, mutant);
    const result = spawnSync(process.execPath, ["tests/ontology-studio.test.mjs"], {
      cwd: root,
      env: { ...process.env, ELECTRON_RUN_AS_NODE: "1", ONTOLOGY_APP_SOURCE: mutantPath },
      encoding: "utf8",
    });
    const output = `${result.stdout || ""}${result.stderr || ""}`;
    if (result.status === 1 && mutation.assertion.test(output)) killed += 1;
    else {
      survived += 1;
      console.error(`${mutation.name}: survived or was killed by an unrelated failure\n${output}`);
    }
  }
  assert.equal(unapplied, 0, "every planned mutation must apply");
  assert.equal(survived, 0, "every applied mutation must be killed by its named assertion");
  console.log(`ontology-studio mutation: killed ${killed}/${mutants.length} · survived ${survived} · unapplied ${unapplied}`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
