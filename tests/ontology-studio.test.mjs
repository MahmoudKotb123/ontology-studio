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
    "loadAllStores",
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
    "ontologySourceModels",
    "visibleOntologies",
    "ontologyHierarchy",
    "visibleEntities",
    "entityEditableInScope",
    "entityTypesInSource",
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
  app.state.project.modules[0].name = "coca-cola-domain";
  app.state.project.modules[0].text = `@prefix ex: <https://example.org/coca-cola/> .
@prefix up: <https://example.org/upstream/> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
<https://example.org/coca-cola/> a owl:Ontology ; rdfs:label "Coca-Cola Domain"@en .
ex:Beverage a owl:Class ; rdfs:label "Beverage"@en ; rdfs:subClassOf up:Product .
ex:CocaCola a owl:Class ; rdfs:label "Coca Cola"@en ; rdfs:subClassOf ex:Beverage .
ex:CherryCocaCola a owl:Class ; rdfs:label "Cherry Coca Cola"@en ; rdfs:subClassOf ex:CocaCola .
ex:Referenced a owl:Class ; rdfs:label "Referenced only"@en .
`;
  app.state.project.imports.push({
    id: "upstream-domain",
    name: "upstream-products.ttl",
    editable: false,
    text: `@prefix up: <https://example.org/upstream/> .
@prefix cc: <https://example.org/coca-cola/> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
<https://example.org/upstream/> a owl:Ontology ; rdfs:label "Upstream Products"@en .
up:Product a owl:Class ; rdfs:label "Product"@en .
cc:Beverage a owl:Class ; rdfs:label "Beverage"@en .
cc:Beverage rdfs:subClassOf up:Product .
cc:Referenced rdfs:label "Referenced only"@en .
`,
  });
  app.loadAllStores();

  const overview = app.ontologySourceModels();
  a.eq("ontology overview includes every module and import", overview.models.length, 2);
  const cocaSource = overview.models.find((model) => model.label === "Coca-Cola Domain");
  a.ok("ontology overview counts all declared local classes", cocaSource?.classes === 4);
  const upstreamSource = overview.models.find((model) => model.label === "Upstream Products");
  a.ok("duplicate class declaration remains attributed to every source", upstreamSource?.classes === 2);
  a.ok("reference-only entities do not inherit another source's rdf:type", upstreamSource?.entities.every((entity) =>
    entity.label !== "Referenced only" || !app.entityTypesInSource(entity, "upstream-domain").includes("http://www.w3.org/2002/07/owl#Class")
  ));
  a.ok("ontology overview exposes cross-source hierarchy references", overview.links.some((link) =>
    link.sourceId === app.state.project.modules[0].id
    && link.targetId === "upstream-domain"
    && link.relations.includes("subClassOf")
  ));

  app.state.search = "coca cola";
  const searchOverview = app.visibleOntologies();
  a.eq("global ontology search finds the source containing a hidden class", searchOverview.models.length, 1);
  a.ok("global ontology search reports the matched contained entity", searchOverview.models[0].matchedEntities.some((entity) =>
    entity.label === "Coca Cola"
  ));
  app.state.selectedOntology = app.state.project.modules[0].id;
  app.state.mode = "TBox";
  a.eq("ontology scope excludes classes from other sources", app.visibleEntities().map((entity) => entity.label), ["Cherry Coca Cola", "Coca Cola"]);
  a.ok("a class duplicated by an import stays editable in its local source",
    app.entityEditableInScope(app.state.indexes.entities.get("https://example.org/coca-cola/Beverage"), app.state.project.modules[0].id));
  a.eq("a class duplicated by an import is read-only in the imported source",
    app.entityEditableInScope(app.state.indexes.entities.get("https://example.org/coca-cola/Beverage"), "upstream-domain"), false);
  const scopedHierarchy = app.ontologyHierarchy(app.state.project.modules[0].id);
  a.eq("scope search includes asserted ancestors and external context", scopedHierarchy.nodes.map((node) => node.label), ["Product", "Beverage", "Coca Cola", "Cherry Coca Cola"]);
  a.ok("scope hierarchy marks an imported parent as external context", scopedHierarchy.nodes.find((node) => node.label === "Product")?.external);
  a.eq("duplicate assertions produce one hierarchy edge", scopedHierarchy.edges.filter((edge) =>
    edge.child.endsWith("/Beverage") && edge.parent.endsWith("/Product")
  ).length, 1);
  app.state.listLimit = 2;
  const boundedHierarchy = app.ontologyHierarchy(app.state.project.modules[0].id);
  a.eq("search results remain bounded until the user expands the hierarchy", boundedHierarchy.nodes.length, 2);
  a.ok("bounded hierarchy reports the remaining node count", boundedHierarchy.truncated > 0);
  app.state.listLimit = 300;
  app.state.search = "";
  app.state.selectedOntology = null;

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
