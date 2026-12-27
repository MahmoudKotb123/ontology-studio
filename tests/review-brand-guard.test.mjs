import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";

const root = resolve(".");
const window = {};
vm.runInContext(
  readFileSync(resolve(root, process.env.ONTOLOGY_BRAND_GUARD_SOURCE || "site/src/brand-guard.js"), "utf8"),
  vm.createContext({ window }),
  { filename: "brand-guard.js" }
);

const files = [
  "site/index.html",
  "site/src/styles.css",
  "site/src/app.js",
  "site/src/review.js",
  "site/src/review-schema.js",
  "site/src/proposals.js",
];
for (const file of files) {
  const findings = window.OntologyBrandGuard.findings(
    readFileSync(resolve(root, file), "utf8"),
    file
  );
  assert.equal(findings.length, 0, `brand guard findings in ${file}`);
}
assert.throws(
  () => window.OntologyBrandGuard.assertNeutral("CCHBC Bressay Display #E41E2B", "mutant"),
  /branding is forbidden/
);
assert.throws(
  () => window.OntologyBrandGuard.assertNeutral("#E41E2B", "colour-mutant"),
  /branding is forbidden/
);
console.log("Ontology review brand guard checks passed.");
