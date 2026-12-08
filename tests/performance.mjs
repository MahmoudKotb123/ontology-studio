import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { performance } from "node:perf_hooks";

const root = resolve(".");
const kitRoot = process.env.SERVERLESS_KIT_ROOT;
if (!kitRoot) {
  throw new Error("Set SERVERLESS_KIT_ROOT to serverless_kit/src/index.mjs before running the benchmark.");
}
const { makeEnv, makeIdbStub, loadApp } = await import(pathToFileURL(kitRoot).href);
const html = readFileSync(resolve(root, "site", "index.html"), "utf8");
const presets = /<script type="application\/json" id="built-in-presets">([\s\S]*?)<\/script>/.exec(html)?.[1] || "[]";
const combined = readFileSync(resolve(root, "site", "vendor", "n3.min.js"), "utf8")
  + "\n;\nvar N3 = window.N3;\n"
  + readFileSync(resolve(root, "site", "src", "app.js"), "utf8");
const temp = mkdtempSync(join(tmpdir(), "ontology-studio-perf-"));
const harness = join(temp, "test-app.html");
writeFileSync(harness, `<!doctype html><html><body><script type="application/json" id="built-in-presets">${presets}</script><script>${combined.replace(/<\/script/gi, "<\\/script")}</script></body></html>`);

function time(fn) {
  const start = performance.now();
  const value = fn();
  return { value, ms: performance.now() - start };
}

function deepFixture(size) {
  const lines = [
    "@prefix ex: <https://fixture.example/deep/> .",
    "@prefix owl: <http://www.w3.org/2002/07/owl#> .",
    "@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .",
  ];
  for (let index = 0; index < size; index += 1) {
    lines.push(`ex:C_${index} a owl:Class ; rdfs:label "Deep Entity ${index}" ${index ? `; rdfs:subClassOf ex:C_${index - 1}` : ""} .`);
  }
  return lines.join("\n");
}

function wideFixture(size) {
  const lines = [
    "@prefix ex: <https://fixture.example/wide/> .",
    "@prefix owl: <http://www.w3.org/2002/07/owl#> .",
    "@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .",
    "ex:Root a owl:Class ; rdfs:label \"Wide Root\" .",
  ];
  for (let index = 0; index < size; index += 1) {
    lines.push(`ex:C_${index} a owl:Class ; rdfs:label "Wide Child ${index}" ; rdfs:subClassOf ex:Root .`);
  }
  return lines.join("\n");
}

function mixedFixture(size) {
  const lines = [
    "@prefix ex: <https://fixture.example/mixed/> .",
    "@prefix owl: <http://www.w3.org/2002/07/owl#> .",
    "@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .",
    "ex:hasPart a owl:ObjectProperty .",
  ];
  for (let index = 0; index < size; index += 1) {
    lines.push(`ex:C_${index} a owl:Class ; rdfs:label "Mixed Class ${index}" .`);
    lines.push(`ex:I_${index} a owl:NamedIndividual, ex:C_${index} ; rdfs:label "Mixed Individual ${index}" ; ex:hasPart ex:I_${Math.max(0, index - 1)} .`);
  }
  return lines.join("\n");
}

function vocabularyFixture(size) {
  const lines = [
    "@prefix value: <https://fixture.example/value/> .",
    "@prefix owl: <http://www.w3.org/2002/07/owl#> .",
    "@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .",
    "@prefix skos: <http://www.w3.org/2004/02/skos/core#> .",
    "<https://fixture.example/value.owl> a owl:Ontology ; rdfs:label \"Large value vocabulary\" .",
    "value:Scheme a skos:ConceptScheme ; skos:prefLabel \"Large scheme\" .",
  ];
  for (let index = 0; index < size; index += 1) {
    lines.push(`value:C_${index} a skos:Concept ; skos:prefLabel "Concept ${index}" ; skos:notation "N_${index}" ; skos:inScheme value:Scheme .`);
  }
  return lines.join("\n");
}

try {
  const app = loadApp(harness, [
    "state", "createWorkspace", "parseTurtle", "serializeTurtle", "loadAllStores",
    "visibleEntities", "selectEntity", "runQualityChecks", "vocabularyEntities",
  ], makeEnv(), { indexedDB: makeIdbStub(), quiet: true });
  const fixtures = [
    ["deep-narrow-hierarchy", deepFixture(500)],
    ["wide-node", wideFixture(1200)],
    ["mixed-tbox-abox-rbox", mixedFixture(500)],
  ];
  const report = {
    generatedAt: new Date().toISOString(),
    note: "Measurements are observations for this run, not fixed performance gates.",
    fixtures: [],
  };
  for (const [name, text] of fixtures) {
    const project = app.createWorkspace({ baseIRI: "https://fixture.example/" });
    project.modules[0].text = text;
    app.state.project = project;
    const parse = time(() => app.parseTurtle(text, project.baseIRI));
    if (!parse.value.ok) throw new Error(`${name} fixture failed to parse: ${parse.value.error}`);
    const index = time(() => app.loadAllStores());
    app.state.search = "Entity";
    const search = time(() => app.visibleEntities());
    const selectedIri = [...app.state.indexes.entities.keys()][0];
    const selection = time(() => app.selectEntity(selectedIri));
    const qc = time(() => app.runQualityChecks());
    const serialized = await app.serializeTurtle([...app.state.aggregate.values()].map((item) => item.quad), project.prefixes, project.baseIRI);
    report.fixtures.push({
      name,
      bytes: Buffer.byteLength(text),
      quads: parse.value.quads.length,
      namedEntities: app.state.indexes.entities.size,
      searchMatches: search.value.length,
      qcFindings: qc.value.counts.findings,
      parseMs: Number(parse.ms.toFixed(3)),
      indexMs: Number(index.ms.toFixed(3)),
      searchMs: Number(search.ms.toFixed(3)),
      selectionMs: Number(selection.ms.toFixed(3)),
      qcMs: Number(qc.ms.toFixed(3)),
      outputBytes: Buffer.byteLength(serialized),
    });
  }
  const vocabularyText = vocabularyFixture(1200);
  const vocabularyProject = app.createWorkspace({ baseIRI: "https://fixture.example/value/" });
  vocabularyProject.modules[0].text = vocabularyText;
  app.state.project = vocabularyProject;
  const vocabularyParse = time(() => app.parseTurtle(vocabularyText, vocabularyProject.baseIRI));
  const vocabularyIndex = time(() => app.loadAllStores());
  app.state.selectedOntology = vocabularyProject.modules[0].id;
  app.state.mode = "Vocabulary";
  app.state.search = "Concept 1179";
  const vocabularySearch = time(() => app.vocabularyEntities());
  const selectedConcept = vocabularySearch.value.rows[0]?.iri;
  const vocabularySelection = selectedConcept
    ? time(() => app.selectEntity(selectedConcept))
    : { ms: 0 };
  const vocabularyQc = time(() => app.runQualityChecks());
  const vocabularySerialized = await app.serializeTurtle([...app.state.aggregate.values()].map((item) => item.quad), vocabularyProject.prefixes, vocabularyProject.baseIRI);
  report.fixtures.push({
    name: "large-skos-vocabulary",
    bytes: Buffer.byteLength(vocabularyText),
    quads: vocabularyParse.value.quads.length,
    namedEntities: app.state.indexes.entities.size,
    searchMatches: vocabularySearch.value.rows.length,
    vocabularyConcepts: vocabularySearch.value.concepts,
    renderedRows: vocabularySearch.value.rows.length,
    qcFindings: vocabularyQc.value.counts.findings,
    parseMs: Number(vocabularyParse.ms.toFixed(3)),
    indexMs: Number(vocabularyIndex.ms.toFixed(3)),
    searchMs: Number(vocabularySearch.ms.toFixed(3)),
    selectionMs: Number(vocabularySelection.ms.toFixed(3)),
    qcMs: Number(vocabularyQc.ms.toFixed(3)),
    outputBytes: Buffer.byteLength(vocabularySerialized),
  });
  const output = process.env.PERFORMANCE_REPORT;
  if (output) writeFileSync(output, JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ output: output || "stdout", fixtures: report.fixtures.map((item) => ({
    name: item.name, quads: item.quads, parseMs: item.parseMs, qcMs: item.qcMs, searchMs: item.searchMs,
  })) }, null, 2));
} finally {
  rmSync(temp, { recursive: true, force: true });
}
