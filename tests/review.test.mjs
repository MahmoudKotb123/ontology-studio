import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { webcrypto } from "node:crypto";
import { createRequire } from "node:module";
import { join, relative, resolve } from "node:path";
import vm from "node:vm";

const root = resolve(".");
const fixtureRoot = resolve(root, "tests", "fixtures", "studio-review");
const encoder = new TextEncoder();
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
  "site/src/review.js",
  "site/src/brand-guard.js",
  process.env.ONTOLOGY_PROPOSALS_SOURCE || "site/src/proposals.js",
]) {
  vm.runInContext(readFileSync(resolve(root, file), "utf8"), context, { filename: file });
}
const require = createRequire(import.meta.url);
const { Parser } = require(resolve(root, "site", "vendor", "n3.min.js"));

function fixtureEntries() {
  const entries = new Map();
  const visit = (directory) => {
    for (const name of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, name.name);
      if (name.isDirectory()) visit(path);
      else entries.set(relative(fixtureRoot, path).replaceAll("\\", "/"), readFileSync(path));
    }
  };
  visit(fixtureRoot);
  return entries;
}

const entries = fixtureEntries();
const manifest = JSON.parse(new TextDecoder().decode(entries.get("manifest.json")));
const expectedHash = "696cfbf131d38147d01f3043b18299430bea26455a268e62f2c5283b7e27063e";
assert.equal(await window.OntologyReviewSchema.packageTreeHash(entries), expectedHash);
assert.equal(
  window.OntologyReviewSchema.canonicalJson({
    text: "Café",
    escaped: 'A "quoted" value',
    integer: 7,
    decimal: 1.5,
  }),
  '{"decimal":1.5,"escaped":"A \\"quoted\\" value","integer":7,"text":"Café"}'
);
const verified = await window.OntologyReviewSchema.verifyPackage(entries);
assert.equal(verified.manifest.package_sha256, expectedHash);
assert.equal(verified.review.questions[0].question_id, "FIXTURE-001");
assert.equal(verified.evidenceIds.length, 1);

const parser = new Parser();
const parseSource = (path) => ({
  path,
  text: new TextDecoder().decode(entries.get(path)),
  quads: parser.parse(new TextDecoder().decode(entries.get(path))),
});
const sourcePaths = [
  ...manifest.ontology_files,
  "dependencies/vendor/dependency.ttl",
];
const parsed = sourcePaths.map(parseSource);
const inspection = await window.OntologyReview.inspectPackage(entries, parsed, verified);
assert.deepEqual(
  JSON.parse(JSON.stringify(inspection.counts)),
  {
    "atomic-code-value": 1,
    "governed-combination-record": 1,
  }
);
assert.equal(inspection.externalEvidence.length, 0);

const stale = new Map(entries);
stale.set("ontology/product-tbox.ttl", encoder.encode(
  new TextDecoder().decode(entries.get("ontology/product-tbox.ttl")) + "\n# changed\n"
));
await assert.rejects(
  window.OntologyReviewSchema.verifyPackage(stale),
  /Package tree hash mismatch|evidence/i
);

const mismatchedPackage = new Map(entries);
const mismatchedReview = JSON.parse(
  new TextDecoder().decode(mismatchedPackage.get("review/review-envelope.json"))
);
mismatchedReview.package_id = "different-package";
const mismatchedReviewBytes = encoder.encode(JSON.stringify(mismatchedReview));
mismatchedPackage.set("review/review-envelope.json", mismatchedReviewBytes);
const mismatchedManifest = {
  ...manifest,
  review_envelope_sha256: await window.OntologyReviewSchema.sha256Hex(mismatchedReviewBytes),
  package_sha256: "",
};
mismatchedPackage.set(
  "manifest.json",
  encoder.encode(JSON.stringify(mismatchedManifest))
);
mismatchedManifest.package_sha256 = await window.OntologyReviewSchema.packageTreeHash(mismatchedPackage);
mismatchedPackage.set(
  "manifest.json",
  encoder.encode(JSON.stringify(mismatchedManifest))
);
await assert.rejects(
  window.OntologyReviewSchema.verifyPackage(mismatchedPackage),
  /Review envelope package binding mismatch/
);

assert.equal(window.OntologyReviewSchema.transitionAllowed("open", "response-saved"), true);
assert.equal(window.OntologyReviewSchema.transitionAllowed("open", "decision-approved"), false);
assert.equal(window.OntologyReviewSchema.transitionAllowed("approved", "decision-reopened"), true);
assert.equal(window.OntologyReviewSchema.transitionAllowed("approved", "response-saved"), false);

const eventId = "8f1e6fbb-2b5e-4e77-8f3f-5e6dce2a42e6";
const project = {
  review: {
    workspace_mode: "review-only",
    package_sha256: expectedHash,
    events: [{
      event_id: eventId,
      event_type: "decision-approved",
      question_id: "FIXTURE-001",
      package_sha256: expectedHash,
    }],
  },
};
const proposal = window.OntologyProposals.buildProposal(project, {
  question_id: "FIXTURE-001",
  proposal_id: "fixture-proposal",
  affected_iris: ["https://cchellenic.org/id/CCH_0000246"],
  intended_meaning: "Fixture meaning",
  reuse_decision: "Reuse the approved class",
  bfo_placement: "Confirm through ontology review",
  relation_decision: "No new relation",
  owl_skos_shacl_changes: [],
  expected_entailments: ["Fixture record is classified"],
  forbidden_entailments: ["Fixture SKU is classified as a private Material"],
  competency_query_changes: [],
  mapping_evidence: ["FIXTURE-E-001"],
  review_owner: "Fixture ontology reviewer",
  review_reference: "ONTOLOGY-REF-001",
});
assert.equal(proposal.decision_event_ids[0], eventId);
assert.throws(
  () => window.OntologyProposals.buildProposal(
    { review: { ...project.review, events: [] } },
    {
      question_id: "FIXTURE-001",
      proposal_id: "forbidden",
      affected_iris: ["https://cchellenic.org/id/CCH_0000246"],
      expected_entailments: ["x"],
      forbidden_entailments: ["y"],
      intended_meaning: "x",
      reuse_decision: "x",
      bfo_placement: "x",
      relation_decision: "x",
      review_owner: "x",
      review_reference: "x",
    }
  ),
  /approved owner-decision event/
);
assert.throws(
  () => window.OntologyProposals.buildProposal(
    {
      review: {
        ...project.review,
        events: [
          ...project.review.events,
          {
            event_id: "8f1e6fbb-2b5e-4e77-8f3f-5e6dce2a42e7",
            event_type: "decision-reopened",
            question_id: "FIXTURE-001",
            package_sha256: expectedHash,
          },
        ],
      },
    },
    {
      question_id: "FIXTURE-001",
      proposal_id: "stale",
      affected_iris: ["https://cchellenic.org/id/CCH_0000246"],
      expected_entailments: ["x"],
      forbidden_entailments: ["y"],
      intended_meaning: "x",
      reuse_decision: "x",
      bfo_placement: "x",
      relation_decision: "x",
      review_owner: "x",
      review_reference: "x",
    }
  ),
  /approved owner-decision event/
);

console.log("Ontology review contract checks passed.");
