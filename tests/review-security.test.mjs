import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { webcrypto } from "node:crypto";
import { createRequire } from "node:module";
import { join, relative, resolve } from "node:path";
import vm from "node:vm";

const root = resolve(".");
const fixtureRoot = resolve(root, "tests", "fixtures", "studio-review");
const window = {};
const context = vm.createContext({
  window,
  TextEncoder,
  TextDecoder,
  crypto: webcrypto,
  console,
});
for (const file of [
  process.env.ONTOLOGY_REVIEW_SCHEMA_SOURCE || "site/src/review-schema.js",
  process.env.ONTOLOGY_REVIEW_SOURCE || "site/src/review.js",
  "site/src/brand-guard.js",
]) {
  vm.runInContext(readFileSync(resolve(root, file), "utf8"), context, { filename: file });
}
const require = createRequire(import.meta.url);
const { Parser } = require(resolve(root, "site", "vendor", "n3.min.js"));

function entries() {
  const values = new Map();
  const visit = (directory) => {
    for (const item of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, item.name);
      if (item.isDirectory()) visit(path);
      else values.set(relative(fixtureRoot, path).replaceAll("\\", "/"), readFileSync(path));
    }
  };
  visit(fixtureRoot);
  return values;
}

assert.throws(
  () => window.OntologyReviewSchema.normalizeMemberPath("../private.ttl"),
  /Ambiguous|Unsafe/
);
assert.throws(
  () => window.OntologyReviewSchema.validateMemberPaths(["ontology/A.ttl", "ontology/a.ttl"]),
  /Case-colliding/
);
assert.throws(
  () => window.OntologyReviewSchema.normalizeMemberPath("ontology/cafe\u0301.ttl"),
  /NFC-normalized/
);
assert.throws(
  () => window.OntologyReviewSchema.validateManifest({
    schema_version: 1,
    package_id: "x",
    cch_snapshot_version: "x",
    cch_snapshot_manifest_sha256: "x",
    ontology_files: ["ontology/../../private.ttl"],
    review_envelope: "review/review-envelope.json",
    review_envelope_sha256: "x",
    evidence_index: "review/evidence-index.json",
    evidence_index_sha256: "x",
    included_populations: [],
    excluded_populations: [],
    expected_individual_counts_by_role: {},
    competency_question_ids: [],
    validation_files: [],
    package_sha256: "x",
    release_state: "development-review",
  }),
  /Ambiguous|Unsafe/
);
assert.throws(
  () => window.OntologyReviewSchema.validateEvidenceIndex({
    evidence: [{
      evidence_id: "E1",
      source_path: "C:\\private\\source.xlsx",
      source_sha256: "a".repeat(64),
      locator: "line 1",
      anchor: "fixture",
      evidence_type: "source",
      interpretation: "fixture",
    }],
  }),
  /package-relative/
);

const packageEntries = entries();
const verified = await window.OntologyReviewSchema.verifyPackage(packageEntries);
const parser = new Parser();
const parse = (path, bytes = packageEntries.get(path)) => ({
  path,
  text: new TextDecoder().decode(bytes),
  quads: parser.parse(new TextDecoder().decode(bytes)),
});
const parsed = [
  ...verified.manifest.ontology_files.map((path) => parse(path)),
  parse("dependencies/vendor/dependency.ttl"),
];
const privateBytes = new TextEncoder().encode(
  new TextDecoder().decode(packageEntries.get("ontology/product-vocabulary.ttl"))
  + "\n<urn:private:sku> a <http://www.w3.org/2002/07/owl#NamedIndividual>, <https://cchellenic.org/id/CCH_0000224> .\n"
);
const privateParsed = [
  ...parsed.filter((source) => source.path !== "ontology/product-vocabulary.ttl"),
  parse("ontology/product-vocabulary.ttl", privateBytes),
];
await assert.rejects(
  window.OntologyReview.inspectPackage(packageEntries, privateParsed, verified),
  /Private SKU Material|CCH_0000224/
);

const unpinnedEntries = new Map(packageEntries);
const lock = JSON.parse(new TextDecoder().decode(unpinnedEntries.get("dependencies/dependencies.lock.json")));
lock.dependencies = [];
unpinnedEntries.set(
  "dependencies/dependencies.lock.json",
  new TextEncoder().encode(JSON.stringify(lock))
);
await assert.rejects(
  window.OntologyReview.inspectPackage(unpinnedEntries, parsed, verified),
  /Unpinned|Unresolved/
);

assert.equal(window.OntologyBrandGuard.findings(
  '<img src="cch-logo.svg"><style>color:#E41E2B</style>',
  "site/index.html"
).length, 2);
assert.equal(window.OntologyBrandGuard.findings(
  '<title>Ontology Studio</title><style>color:var(--accent)</style>',
  "site/index.html"
).length, 0);

console.log("Ontology review security checks passed.");
