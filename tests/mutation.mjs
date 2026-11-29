import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(".");
const sourcePath = resolve(root, "site", "src", "app.js");
const source = readFileSync(sourcePath, "utf8");
const oldText = "return { ok: unsupported.length === 0, unsupported, blankCount: blankSubjects.size };";
const newText = "return { ok: true, unsupported, blankCount: blankSubjects.size };";

const matches = source.split(oldText).length - 1;
assert.equal(matches, 1, "blank-node mutation target must occur exactly once");
const mutant = source.replace(oldText, newText);
assert.notEqual(mutant, source, "blank-node mutation must change the source");

const temp = mkdtempSync(join(tmpdir(), "ontology-studio-mutation-"));
const mutantPath = join(temp, "app-mutant.js");
writeFileSync(mutantPath, mutant);

try {
  const result = spawnSync(process.execPath, ["tests/ontology-studio.test.mjs"], {
    cwd: root,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1", ONTOLOGY_APP_SOURCE: mutantPath },
    encoding: "utf8",
  });
  const output = `${result.stdout || ""}${result.stderr || ""}`;
  assert.equal(result.status, 1, "the test runner must exit as a test failure for this mutant");
  assert.match(output, /anonymous ABox blank node is blocked/, "the suite must kill the anonymous-ABox mutant by the named assertion");
  console.log("ontology-studio mutation: killed 1/1 · survived 0 · unapplied 0");
} finally {
  rmSync(temp, { recursive: true, force: true });
}
