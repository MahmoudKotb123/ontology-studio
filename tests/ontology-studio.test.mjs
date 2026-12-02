import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const kitRoot = process.env.SERVERLESS_KIT_ROOT;
if (!kitRoot) {
  throw new Error("Set SERVERLESS_KIT_ROOT to serverless_kit/src/index.mjs before running this suite.");
}
const {
  makeAsserts,
  makeEnv,
  makeIdbStub,
  loadApp,
} = await import(pathToFileURL(kitRoot).href);

const root = resolve(".");
const appPath = process.env.ONTOLOGY_APP_SOURCE
  ? resolve(process.env.ONTOLOGY_APP_SOURCE)
  : resolve(root, "site", "src", "app.js");
const vendorPath = resolve(root, "site", "vendor", "n3.min.js");
const htmlPath = resolve(root, "site", "index.html");
const fixture = (name) => readFileSync(resolve(root, "fixtures", name), "utf8");
const a = makeAsserts("ontology-studio");

const productBytes = [
  "site/index.html",
  "site/src/styles.css",
  "site/src/supabase-config.js",
  "site/src/cloud.js",
  "site/src/app.js",
  "site/src/worker.js",
  "site/vendor/n3.min.js",
]
  .map((path) => readFileSync(resolve(root, path)));
const controls = productBytes.flatMap((bytes) => [...bytes]).filter((value) =>
  value !== 9 && value !== 10 && value !== 13 && value < 32
);
a.eq("product files contain no control bytes below 0x20 except whitespace", controls.length, 0);

const originalHtml = readFileSync(htmlPath, "utf8");
const builtInPresets = /<script type="application\/json" id="built-in-presets">([\s\S]*?)<\/script>/.exec(originalHtml)?.[1] || "[]";
const combinedScript = readFileSync(vendorPath, "utf8")
  + "\n;\nvar N3 = window.N3;\n"
  + readFileSync(appPath, "utf8");
const tempDir = mkdtempSync(join(tmpdir(), "ontology-studio-tests-"));
const harnessPath = join(tempDir, "test-app.html");
writeFileSync(harnessPath, `<!doctype html><html><body>
  <div id="app"></div><div id="tooltip" hidden></div><div id="toasts"></div>
  <script type="application/json" id="built-in-presets">${builtInPresets}</script>
  <script>${combinedScript.replace(/<\/script/gi, "<\\/script")}</script>
</body></html>`);

try {
  const env = makeEnv();
  const indexedDB = makeIdbStub();
  const app = loadApp(harnessPath, [
    "state",
    "n3Status",
    "createWorkspace",
    "parseTurtle",
    "serializeTurtle",
    "blankNodePolicy",
    "parseManchester",
    "expressionToQuads",
    "runQualityChecks",
    "nextIri",
    "createZip",
    "readZip",
    "setEntityAnnotation",
  ], env, { indexedDB, quiet: true });

  a.ok("vendored N3 capability is available", app.n3Status().ok);

  const parsed = app.parseTurtle(fixture("valid-roundtrip.ttl"), "https://example.org/ontology/");
  if (!parsed?.ok) console.error("PARSE_RESULT", parsed);
  a.ok("valid Turtle parses", parsed.ok);
  a.ok("valid Turtle produces quads", parsed.quads.length > 0);
  const outputA = await app.serializeTurtle(parsed.quads, parsed.prefixes, "https://example.org/ontology/");
  const outputB = await app.serializeTurtle(parsed.quads, parsed.prefixes, "https://example.org/ontology/");
  a.eq("serialization is deterministic", outputA, outputB);
  const reparsed = app.parseTurtle(outputA, "https://example.org/ontology/");
  a.ok("serialized Turtle reparses", reparsed.ok);
  a.eq("round trip preserves statement count", reparsed.quads.length, parsed.quads.length);

  const canonical = (quads) => {
    const blanks = [...new Set(quads.flatMap((quad) =>
      [quad.subject, quad.object].filter((term) => term.termType === "BlankNode").map((term) => term.value)
    ))].sort();
    const ids = new Map(blanks.map((value, index) => [value, `blank-${index}`]));
    const term = (value) => value.termType === "BlankNode"
      ? `${value.termType}:${ids.get(value.value)}`
      : `${value.termType}:${value.value}`;
    return quads.map((quad) => [
      term(quad.subject),
      term(quad.predicate),
      term(quad.object),
      quad.object.language || quad.object.datatype?.value || "",
    ].join("|")).sort();
  };
  a.eq("round trip preserves the RDF statement set", canonical(reparsed.quads), canonical(parsed.quads));

  const broken = app.parseTurtle("@prefix ex: <https://example.org/> . ex:A ex:p .", "https://example.org/");
  a.eq("malformed Turtle is refused", broken.ok, false);
  a.ok("parse errors remain explanatory", Boolean(broken.error));

  const structural = parsed.quads;
  a.ok("supported restriction blank nodes pass policy", app.blankNodePolicy(structural).ok);
  const anonymous = app.parseTurtle(fixture("anonymous-abox.ttl"));
  a.ok("negative anonymous-ABox fixture is syntactically valid", anonymous.ok);
  a.eq("anonymous ABox blank node is blocked", app.blankNodePolicy(anonymous.quads).ok, false);
  a.ok("blank-node finding identifies the policy failure", /blank-node|Anonymous/.test(app.blankNodePolicy(anonymous.quads).unsupported[0].reason));

  app.state.project = app.createWorkspace();
  app.state.indexes.entities.clear();
  app.state.project.prefixes.ex = "https://example.org/ontology/";
  const expression = app.parseManchester("ex:Vehicle and ex:hasPart some ex:Battery");
  a.eq("Manchester parser respects conjunction", expression.op, "and");
  const expressionQuads = [];
  const expressionTerm = app.expressionToQuads(expression, expressionQuads);
  a.eq("class expressions become internal structural blank nodes", expressionTerm.termType, "BlankNode");
  a.ok("intersection expression is encoded", expressionQuads.some((quad) => quad.predicate.value.endsWith("intersectionOf")));
  a.ok("existential restriction is encoded", expressionQuads.some((quad) => quad.predicate.value.endsWith("someValuesFrom")));
  a.ok("generated expression blank nodes are recognized as structural", app.blankNodePolicy(expressionQuads).ok);

  const iriA = app.nextIri();
  const iriB = app.nextIri();
  a.ne("IRI allocator reserves distinct identifiers", iriA, iriB);
  a.ok("IRI allocator uses the configured opaque pattern", /^https:\/\/example\.org\/ontology\/TERM_\d{6}$/.test(iriA));

  app.state.project.modules[0].text = fixture("cyclic-hierarchy.ttl");
  app.state.qc = null;
  const cycleQc = app.runQualityChecks();
  a.ok("QC detects cyclic subclass hierarchy", cycleQc.findings.some((item) => item.ruleId === "cyclic-subclass"));
  a.eq("QC explicitly records that no reasoner ran", cycleQc.reasoner, "none");
  a.ok("QC reports the checked statement denominator", cycleQc.counts.quads > 0);

  app.state.project.modules[0].text = `@prefix ex: <https://example.org/ontology/> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
ex:C a owl:Class ; rdfs:subClassOf [ a owl:Restriction ; owl:onProperty ex:p ; owl:allValuesFrom ex:D ] .
ex:D a owl:Class .
ex:p a owl:ObjectProperty .
`;
  const onlyQc = app.runQualityChecks();
  a.ok("QC detects bare only without existence", onlyQc.findings.some((item) => item.ruleId === "bare-only"));

  const IAO_DEFINITION = "http://purl.obolibrary.org/obo/IAO_0000115";
  app.state.project.modules[0].text = `@prefix ex: <https://example.org/ontology/> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix obo: <http://purl.obolibrary.org/obo/> .
ex:C a owl:Class ; obo:IAO_0000115 "Old definition"@en, "Ancienne definition"@fr .
`;
  await app.setEntityAnnotation("https://example.org/ontology/C", IAO_DEFINITION, "New definition", "en", "Old definition");
  const definitions = app.parseTurtle(app.state.project.modules[0].text, "https://example.org/ontology/").quads
    .filter((quad) => quad.subject.value === "https://example.org/ontology/C" && quad.predicate.value === IAO_DEFINITION)
    .map((quad) => quad.object.value)
    .sort();
  a.eq("editing a definition replaces the edited value and keeps other definitions", definitions, ["Ancienne definition", "New definition"]);

  const zip = await app.createZip([
    { name: "ontology-project.json", text: '{"schemaVersion":1}' },
    { name: "modules/main.ttl", text: fixture("valid-roundtrip.ttl") },
  ]);
  const restored = await app.readZip(zip);
  a.eq("ZIP reader restores every stored entry", restored.size, 2);
  a.ok("ZIP reader preserves entry content", /ex:ElectricVehicle/.test(new TextDecoder().decode(restored.get("modules/main.ttl"))));

  process.exitCode = a.report();
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
