import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(".");
const temp = mkdtempSync(join(tmpdir(), "ontology-review-mutation-"));
const mutants = [
  {
    source: "site/src/review-schema.js",
    oldText: 'if (hash !== manifest.package_sha256) fail("Package tree hash mismatch; the review bundle changed.");',
    newText: 'if (false) fail("Package tree hash mismatch; the review bundle changed.");',
    test: "tests/review.test.mjs",
    env: "ONTOLOGY_REVIEW_SCHEMA_SOURCE",
    assertion: /Package tree hash mismatch|Missing expected rejection/,
  },
  {
    source: "site/src/review.js",
    oldText: "if (privateFindings.length) throw new Error(privateFindings[0]);",
    newText: "if (false) throw new Error(privateFindings[0]);",
    test: "tests/review-security.test.mjs",
    env: "ONTOLOGY_REVIEW_SOURCE",
    assertion: /Missing expected rejection|Private SKU Material|CCH_0000224/,
  },
  {
    source: "site/src/review.js",
    oldText: 'throw new Error(`Unpinned remote OWL import in ${source.path}: ${target}`);',
    newText: "void 0;",
    test: "tests/review-security.test.mjs",
    env: "ONTOLOGY_REVIEW_SOURCE",
    assertion: /Missing expected rejection|Unpinned/,
  },
  {
    source: "site/src/brand-guard.js",
    oldText: "    /#e41e2b/i,",
    newText: "    /never-match-this-colour/i,",
    test: "tests/review-brand-guard.test.mjs",
    env: "ONTOLOGY_BRAND_GUARD_SOURCE",
    assertion: /brand guard findings|branding is forbidden|throws/,
  },
  {
    source: "site/src/proposals.js",
    oldText: 'if (!event || event.event_type !== "decision-approved") {',
    newText: "if (false) {",
    test: "tests/review.test.mjs",
    env: "ONTOLOGY_PROPOSALS_SOURCE",
    assertion: /approved owner-decision event|Missing expected exception/,
  },
];

try {
  let killed = 0;
  let unapplied = 0;
  for (const [index, mutant] of mutants.entries()) {
    const source = readFileSync(resolve(root, mutant.source), "utf8");
    const matches = source.split(mutant.oldText).length - 1;
    if (matches !== 1) {
      console.error(`${mutant.source}: mutation target matched ${matches} times`);
      unapplied += 1;
      continue;
    }
    const path = join(temp, `mutant-${index}.js`);
    writeFileSync(path, source.replace(mutant.oldText, mutant.newText));
    const result = spawnSync(process.execPath, [mutant.test], {
      cwd: root,
      env: { ...process.env, [mutant.env]: path },
      encoding: "utf8",
    });
    const output = `${result.stdout || ""}${result.stderr || ""}`;
    if (result.status === 1 && mutant.assertion.test(output)) killed += 1;
    else {
      console.error(`${mutant.source}: mutant survived or failed for an unrelated reason\n${output}`);
    }
  }
  assert.equal(unapplied, 0, "every review mutation must apply");
  assert.equal(killed, mutants.length, "every review mutation must be killed by its named assertion");
  console.log(`ontology review mutation: killed ${killed}/${mutants.length} · unapplied ${unapplied}`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
