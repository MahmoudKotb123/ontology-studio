import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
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
const SYNTHETIC_WORKSPACE_SOURCES = {
  "main": `@prefix syn: <https://ontology.example/synthetic/> .
@prefix core: <https://ontology.example/core/> .
@prefix product: <https://ontology.example/product/> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
<https://ontology.example/synthetic.owl> a owl:Ontology ;
  rdfs:label "Synthetic Main"@en ;
  owl:imports <https://ontology.example/core.owl>, <https://ontology.example/product.owl>,
    <https://ontology.example/product-values.owl>, <https://ontology.example/missing.owl> .
syn:ExampleProduct a owl:Class ; rdfs:label "Example product"@en ;
  rdfs:subClassOf product:SoftDrink, core:Brand .
syn:ExampleProductZero a owl:Class ; rdfs:label "Example product zero"@en ; rdfs:subClassOf syn:ExampleProduct .
syn:Pack a owl:Class ; rdfs:label "Pack"@en ;
  rdfs:subClassOf core:CommercialProduct, <https://ontology.example/external/PackagingConcept> .
syn:hasPackage a owl:ObjectProperty ; rdfs:label "has package"@en ;
  rdfs:domain syn:ExampleProduct ; rdfs:range syn:Pack .`,
  "core": `@prefix core: <https://ontology.example/core/> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
<https://ontology.example/core.owl> a owl:Ontology ; rdfs:label "Synthetic Shared Core"@en .
core:CommercialProduct a owl:Class ; rdfs:label "Commercial product"@en .
core:Brand a owl:Class ; rdfs:label "Brand"@en ; rdfs:subClassOf core:CommercialProduct .`,
  "product": `@prefix core: <https://ontology.example/core/> .
@prefix product: <https://ontology.example/product/> .
@prefix value: <https://ontology.example/product/value/> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
<https://ontology.example/product.owl> a owl:Ontology ;
  rdfs:label "Synthetic Product TBox"@en ; owl:imports <https://ontology.example/core.owl> .
product:SoftDrink a owl:Class ; rdfs:label "Soft drink"@en ; rdfs:subClassOf core:CommercialProduct .
product:FlavouredSoftDrink a owl:Class ; rdfs:label "Flavoured soft drink"@en ; rdfs:subClassOf product:SoftDrink .
product:Cola a owl:Class ; rdfs:label "Cola"@en ; rdfs:subClassOf product:FlavouredSoftDrink .
product:hasFlavour a owl:ObjectProperty ; rdfs:label "has flavour"@en ;
  rdfs:domain product:SoftDrink ; rdfs:range value:Flavour .`,
  "values": `@prefix value: <https://ontology.example/product/value/> .
@prefix core: <https://ontology.example/core/> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix skos: <http://www.w3.org/2004/02/skos/core#> .
<https://ontology.example/product-values.owl> a owl:Ontology ; rdfs:label "Synthetic Product Values"@en .
value:ProductVocabulary a skos:ConceptScheme ; skos:prefLabel "Product value vocabulary"@en .
value:Flavour a skos:Concept ; skos:prefLabel "Flavour"@en ; skos:inScheme value:ProductVocabulary ; skos:notation "FLV" ; skos:altLabel "Taste profile"@en .
value:Cola a skos:Concept ; skos:prefLabel "Cola"@en ; skos:altLabel "Cola flavour"@en ; skos:notation "COL" ; skos:broader value:Flavour ; skos:related core:Brand ; skos:inScheme value:ProductVocabulary .
value:Cherry a skos:Concept ; skos:prefLabel "Cherry"@en ; skos:notation "CHR" ; skos:broader value:Flavour ; skos:related value:Cola ; skos:inScheme value:ProductVocabulary .
value:Vanilla a skos:Concept ; skos:prefLabel "Vanilla"@en ; skos:notation "VAN" ; skos:broader value:Flavour ; skos:inScheme value:ProductVocabulary .
value:Package a skos:Concept ; skos:prefLabel "Package"@en ; skos:notation "PKG" ; skos:inScheme value:ProductVocabulary .
value:GlassBottle a skos:Concept ; skos:prefLabel "Glass bottle"@en ; skos:notation "GBL" ; skos:broader value:Package ; skos:inScheme value:ProductVocabulary .
value:Can a skos:Concept ; skos:prefLabel "Can"@en ; skos:notation "CAN" ; skos:broader value:Package ; skos:inScheme value:ProductVocabulary .
value:PetBottle a skos:Concept ; skos:prefLabel "PET bottle"@en ; skos:altLabel "Plastic bottle"@en ; skos:notation "PET" ; skos:broader value:Package ; skos:inScheme value:ProductVocabulary .`,
  "unsupported-abox": `@prefix ex: <https://ontology.example/unsupported/> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix rdf: <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .
ex:Unsupported a owl:Ontology .
_:anonymousStock rdf:type owl:NamedIndividual, ex:UnsupportedIndividual ; ex:quantity 10 .`,
};
const a = makeAsserts("ontology-studio");

const productBytes = [
  "site/index.html",
  "site/src/styles.css",
  "site/src/supabase-config.js",
  "site/src/cloud.js",
  "site/src/review-schema.js",
  "site/src/review.js",
  "site/src/proposals.js",
  "site/src/brand-guard.js",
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
  + [
    "site/src/review-schema.js",
    "site/src/brand-guard.js",
    "site/src/proposals.js",
    "site/src/review.js",
  ].map((path) => readFileSync(resolve(root, path), "utf8")).join("\n;\n")
  + "\n;\n"
  + readFileSync(appPath, "utf8");
const tempDir = mkdtempSync(join(tmpdir(), "ontology-studio-tests-"));
const harnessPath = join(tempDir, "test-app.html");
writeFileSync(harnessPath, `<!doctype html><html><body>
  <div id="app"></div><div id="tooltip" hidden></div><div id="toasts"></div>
  <dialog id="modal"><form method="dialog" class="modal-shell"><h2 id="modal-title"></h2><div id="modal-body"></div><footer id="modal-actions"></footer></form></dialog>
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
    "curie",
    "displayIdentifier",
    "setEntityAnnotation",
    "ontologySourceModels",
    "visibleOntologies",
    "ontologyHierarchy",
    "visibleEntities",
    "entityEditableInScope",
    "entityTypesInSource",
    "vocabularyEntities",
    "inspectImportSources",
    "importSources",
    "defaultListLayout",
    "fitGraphView",
    "graphLayoutReadable",
    "graphMeta",
    "graphNodeMeta",
    "appendItems",
    "navigationUrl",
    "selectOntology",
    "ontologyDefaultMode",
    "predicateName",
    "individualCardFacts",
    "individualCardFactKind",
    "entityCardFacts",
    "cardEmbedsRow",
    "canvasGraphViewport",
    "entitySearchScore",
    "textSearchScore",
    "boundedDamerauDistance",
    "boundedTreeRows",
    "classTreeRows",
    "classMemberEntities",
    "workbenchClassificationMarkup",
    "reconcileSelectionSearch",
    "inspectReviewPackage",
    "importReviewPackage",
    "assertReviewBundleCurrent",
  ], env, { indexedDB, quiet: true });

  a.ok("vendored N3 capability is available", app.n3Status().ok);
  a.ok("Vocabulary view is registered in the application shell", /data-view="Vocabulary"/.test(originalHtml));
  a.ok("mobile Browse and Entity regions are registered", /data-mobile-region="browse"[\s\S]*data-mobile-region="canvas"/.test(originalHtml));
  a.ok("graph layout controls are absent from the application shell", !/data-layout="graph"|data-act="zoom-in"|data-act="zoom-out"/.test(originalHtml));
  a.ok("workspace source selectors are absent from the application shell", !/id="source-filter"|id="module-select"/.test(originalHtml));
  a.ok("application shell carries no CCH brand logo reference", !/cchbc|coca-cola hbc|#E41E2B/i.test(originalHtml));
  a.ok("application styles carry no CCH brand palette or logo selector", !/cchbc|cch-logo|#E41E2B/i.test(readFileSync(resolve(root, "site", "src", "styles.css"), "utf8")));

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
cc:SampleCola a owl:NamedIndividual, cc:CocaCola ; rdfs:label "Sample Cola"@en .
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
  app.state.selectedOntology = null;
  const workspaceSearch = app.visibleEntities();
  a.ok("workspace search is not split by source ontology", workspaceSearch.some((entity) =>
    entity.label === "Coca Cola"
  ));
  app.state.selectedOntology = app.state.project.modules[0].id;
  app.state.mode = "TBox";
  a.eq("ontology scope excludes classes from other sources", app.visibleEntities().map((entity) => entity.label), ["Coca Cola", "Cherry Coca Cola"]);
  a.ok("a class duplicated by an import stays editable in its local source",
    app.entityEditableInScope(app.state.indexes.entities.get("https://example.org/coca-cola/Beverage"), app.state.project.modules[0].id));
  app.state.project.review = { workspace_mode: "review-only" };
  a.eq("review-only mode blocks local ontology authoring",
    app.entityEditableInScope(app.state.indexes.entities.get("https://example.org/coca-cola/Beverage"), app.state.project.modules[0].id), false);
  delete app.state.project.review;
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

  app.state.mode = "TBox";
  app.state.search = "";
  const workspaceTree = app.classTreeRows();
  a.eq("workspace tree starts with owl:Thing", workspaceTree.rows[0].label, "owl:Thing");
  a.ok("workspace root is expanded by default", workspaceTree.rows[0].expanded);
  a.ok("workspace tree includes the imported parent", workspaceTree.rows.some((row) => row.label === "Product"));
  app.state.treeCollapsed.add("workspace|TBox|http://www.w3.org/2002/07/owl#Thing");
  a.eq("collapsing owl:Thing leaves only the workspace root", app.classTreeRows().rows.length, 1);
  app.state.treeCollapsed.clear();
  const beverageMembers = app.classMemberEntities("https://example.org/coca-cola/Beverage");
  a.eq("class members include individuals typed through subclasses in other sources", beverageMembers.map((entity) => entity.label), ["Sample Cola"]);
  const beverage = app.state.indexes.entities.get("https://example.org/coca-cola/Beverage");
  const beverageWorkbench = app.workbenchClassificationMarkup(beverage, "class");
  a.ok("class member workbench does not report a loaded member as absent", !/No named individuals/.test(beverageWorkbench));
  a.ok("class member workbench counts inherited loaded members", /1 named individuals are asserted/.test(beverageWorkbench));
  app.state.selected = beverage.iri;
  app.state.search = "Cherry";
  a.ok("unrelated search clears when it would hide the selected entity", app.reconcileSelectionSearch());
  a.eq("search reconciliation keeps the selected entity visible", app.state.search, "");
  app.state.selected = null;

  const scopedProject = JSON.stringify(app.state.project);
  const synthetic = app.createWorkspace({ title: "Synthetic multi-source workspace", baseIRI: "https://ontology.example/synthetic/" });
  synthetic.modules[0].name = "synthetic-main";
  synthetic.modules[0].text = SYNTHETIC_WORKSPACE_SOURCES.main;
  synthetic.prefixes = {
    ...synthetic.prefixes,
    syn: "https://ontology.example/synthetic/",
    core: "https://ontology.example/core/",
    product: "https://ontology.example/product/",
    value: "https://ontology.example/product/value/",
  };
  synthetic.imports = [
    { id: "synthetic-core", name: "synthetic-core.ttl", text: SYNTHETIC_WORKSPACE_SOURCES.core, editable: false, url: "https://ontology.example/core.owl" },
    { id: "synthetic-product", name: "synthetic-product.ttl", text: SYNTHETIC_WORKSPACE_SOURCES.product, editable: false, url: "https://ontology.example/product.owl" },
    { id: "synthetic-values", name: "synthetic-values.ttl", text: SYNTHETIC_WORKSPACE_SOURCES.values, editable: false, url: "https://ontology.example/product-values.owl" },
  ];
  app.state.project = synthetic;
  app.loadAllStores();
  const syntheticOverview = app.ontologySourceModels();
  const coreModel = syntheticOverview.models.find((model) => model.id === "synthetic-core");
  const productModel = syntheticOverview.models.find((model) => model.id === "synthetic-product");
  const valueModel = syntheticOverview.models.find((model) => model.id === "synthetic-values");
  a.eq("synthetic workspace keeps OWL class totals separate", productModel?.classes, 3);
  a.eq("synthetic workspace counts SKOS concepts separately", valueModel?.concepts, 8);
  a.eq("synthetic workspace counts SKOS concept schemes separately", valueModel?.conceptSchemes, 1);
  a.eq("synthetic workspace classifies a value vocabulary by role", valueModel?.role.id, "value-vocabulary");
  a.eq("synthetic workspace classifies content modules distinctly", productModel?.role.id, "imported-ontology");
  a.ok("source-imported prefixes compact full IRIs", app.curie("https://ontology.example/product/value/PetBottle") === "value:PetBottle");
  a.ok("unmapped IRIs use an explicit compact identifier", app.displayIdentifier("https://outside.example/opaque") === "…/opaque");
  a.eq("declared properties use their ontology label", app.predicateName("https://ontology.example/product/hasFlavour"), "has flavour");
  const cardFacts = app.individualCardFacts([
    { termType: "NamedNode", value: "https://ontology.example/product/Product" },
    { termType: "NamedNode", value: "http://www.w3.org/2002/07/owl#NamedIndividual" },
  ], [
    { direction: "out", relation: "has package", predicate: { value: "https://ontology.example/synthetic/hasPackage" }, object: { termType: "NamedNode", value: "https://ontology.example/product/Pack" } },
    { direction: "out", relation: "identifier", predicate: { value: "http://purl.org/dc/terms/identifier" }, object: { termType: "Literal", value: "SKU-1" } },
  ]);
  a.eq("individual graph card exposes class types", cardFacts.types, ["Product"]);
  a.eq("individual graph card groups object properties", cardFacts.objectProperties[0].label, "has package");
  a.eq("annotation metadata stays out of individual graph cards", cardFacts.datatypeProperties.length, 0);
  a.eq("declared object property is embedded in the individual card", app.individualCardFactKind({
    predicate: { value: "https://ontology.example/synthetic/hasPackage" },
    object: { termType: "NamedNode" },
  }), "objectProperties");
  const propertyCardFacts = app.entityCardFacts("datatypeProperty", [], [
    { direction: "out", relation: "domain", predicate: { value: "http://www.w3.org/2000/01/rdf-schema#domain" }, object: { termType: "NamedNode", value: "https://ontology.example/product/Product" } },
    { direction: "out", relation: "source", predicate: { value: "http://purl.org/dc/terms/source" }, object: { termType: "Literal", value: "reviewed fixture" } },
  ]);
  a.eq("property graph card contains outgoing named relationships", propertyCardFacts.relationships[0].label, "domain");
  a.eq("property graph card contains outgoing literal values", propertyCardFacts.values[0].label, "source");
  a.ok("outgoing property relation is embedded", app.cardEmbedsRow("datatypeProperty", {
    direction: "out",
    object: { termType: "NamedNode" },
  }));
  a.ok("incoming class usage is embedded in a class card", app.cardEmbedsRow("class", {
    direction: "in",
    subject: { termType: "NamedNode" },
    object: { termType: "NamedNode" },
  }));
  a.ok("ontology map reports unresolved OWL imports", syntheticOverview.unresolved.some((item) =>
    item.sourceId === app.state.project.modules[0].id && item.targetIri.endsWith("/missing.owl")
  ));
  a.ok("ontology map identifies unloaded external reference terms", syntheticOverview.unresolved.some((item) =>
    item.reason === "External dependency not loaded" && item.targetIri.endsWith("/PackagingConcept")
  ));
  a.eq("individual-only sources open in ABox", app.ontologyDefaultMode({ individuals: 10 }), "ABox");
  a.eq("property-only sources open in RBox", app.ontologyDefaultMode({ objectProperties: 2 }), "RBox");
  a.eq("class sources retain TBox as the default", app.ontologyDefaultMode({ classes: 2, individuals: 10 }), "TBox");
  const productCoreLink = syntheticOverview.links.find((link) => link.sourceId === "synthetic-product" && link.targetId === "synthetic-core");
  a.ok("ontology map aggregates repeated source-pair links", productCoreLink?.count > 1 && productCoreLink.relations.length >= 2);
  a.ok("ontology link evidence groups assertions by predicate", productCoreLink?.evidence.every((item) => item.count > 0 && item.assertions.length > 0));
  const productPairCount = syntheticOverview.links.filter((link) => link.sourceId === "synthetic-product" || link.targetId === "synthetic-product").length;
  a.eq("source-pair connections are not raw assertion volume", productModel?.connections, productPairCount);
  const vocabularyCoreLink = syntheticOverview.links.find((link) => link.sourceId === "synthetic-values" && link.targetId === "synthetic-core");
  a.ok("SKOS assertions participate in source-link evidence", vocabularyCoreLink?.relations.includes("skos:related"));

  app.state.selectedOntology = "synthetic-values";
  app.state.mode = "Vocabulary";
  app.state.search = "";
  app.state.listLimit = 4;
  const boundedVocabulary = app.vocabularyEntities();
  a.eq("large-vocabulary list remains bounded in the DOM", boundedVocabulary.rows.length, 4);
  a.eq("bounded vocabulary still reports the complete concept denominator", boundedVocabulary.concepts, 8);
  a.eq("bounded vocabulary still reports the complete scheme denominator", boundedVocabulary.schemes, 1);
  a.ok("bounded vocabulary reports collapsed entries", boundedVocabulary.truncated > 0);
  app.state.search = "Plastic bottle";
  a.eq("SKOS alternate labels are searchable", app.vocabularyEntities().rows.map((entity) => entity.label), ["PET bottle"]);
  app.state.search = "PET";
  a.eq("SKOS notation is searchable", app.vocabularyEntities().rows.map((entity) => entity.label), ["PET bottle"]);
  app.state.selected = "https://ontology.example/product/value/PetBottle";
  app.state.search = "Cherry";
  a.ok("filtered vocabulary keeps the selected concept visible", app.vocabularyEntities().rows.some((entity) => entity.iri === app.state.selected));
  app.state.selected = null;
  app.state.search = "";
  app.state.listLimit = 300;

  const canEntity = app.state.indexes.entities.get("https://ontology.example/product/value/Can");
  a.eq("short unrelated labels do not receive fuzzy matches", app.entitySearchScore(canEntity, "Plastic bottle"), 0);
  const petBottleEntity = app.state.indexes.entities.get("https://ontology.example/product/value/PetBottle");
  a.ok("fuzzy search ranks typo matches", app.entitySearchScore(petBottleEntity, "Platic bottle") > 0);
  app.state.selected = "selected-off-page";
  const boundedTree = app.boundedTreeRows([{ iri: "first" }, { iri: "selected-off-page" }], 1);
  a.ok("bounded tree retains the selected off-page entity", boundedTree.some((row) => row.iri === "selected-off-page"));
  app.state.selected = null;

  a.eq("dense ontology overviews default to list mode", app.defaultListLayout("overview", { models: Array.from({ length: 9 }), links: [], unresolved: [] }), true);
  a.eq("small ontology overviews preserve graph readability choice", app.defaultListLayout("overview", { models: Array.from({ length: 2 }), links: [], unresolved: [] }), false);
  a.eq("broad class hierarchies default to list mode", app.defaultListLayout("hierarchy", { classCount: 65 }), true);
  a.eq("broad vocabularies default to list mode", app.defaultListLayout("vocabulary", { total: 25 }), true);
  const fitted = app.fitGraphView({
    nodes: new Map([
      ["a", { x: 0, y: 0, w: 200, h: 70 }],
      ["b", { x: 3000, y: 0, w: 200, h: 70 }],
    ]),
  }, 800, 500);
  a.ok("graph fitting contains the leftmost node", fitted.x <= -148);
  a.ok("graph fitting contains the rightmost node", fitted.x + fitted.w >= 3148);
  a.eq("wide graphs fail the readability threshold", app.graphLayoutReadable({
    nodes: new Map([
      ["a", { x: 0, y: 0, w: 200, h: 70 }],
      ["b", { x: 3000, y: 0, w: 200, h: 70 }],
    ]),
  }, 800, 500), false);
  const overviewGraph = {
    nodes: new Map([
      ["hub", { x: 0, y: 0, w: 220, h: 92, kind: "ontology" }],
      ["metric", { x: 84, y: 102, w: 72, h: 45, kind: "metric" }],
    ]),
  };
  a.eq("overview metric pills do not determine graph readability", app.graphLayoutReadable(overviewGraph, 800, 500), true);
  a.eq("small ontology overview preserves graph mode", app.defaultListLayout("overview", {
    models: Array.from({ length: 2 }),
    links: [],
    unresolved: [],
    graph: overviewGraph,
    width: 800,
    height: 500,
  }), false);
  a.eq("a wide hierarchy defaults to list mode", app.defaultListLayout("hierarchy", {
    classCount: 12,
    graph: {
      nodes: new Map(Array.from({ length: 7 }, (_, index) =>
        [`node-${index}`, { x: index * 224, y: 0, w: 200, h: 80 }]
      )),
    },
    width: 620,
    height: 560,
  }), true);
  const longCompactIri = "https://example.org/ontology/COCA_COLA_000000000000000000000000";
  a.ok("graph identifiers remain inside their node boxes", app.graphMeta(longCompactIri).length <= 26);
  a.ok("external status remains inside graph node boxes", app.graphNodeMeta({
    iri: longCompactIri,
    unresolved: true,
  }).length <= 26);
  const largeItems = Array.from({ length: 150000 }, (_, index) => index);
  let largeAppendLength = 0;
  try { largeAppendLength = app.appendItems([], largeItems).length; } catch {}
  a.eq("large ontology QC avoids argument limits", largeAppendLength, largeItems.length);

  const importBefore = JSON.stringify(app.state.project);
  const mixedImport = [
    { name: "supported-new.ttl", text: "@prefix ex: <https://ontology.example/new/> .\n@prefix owl: <http://www.w3.org/2002/07/owl#> .\n<https://ontology.example/new.owl> a owl:Ontology .\nex:Supported a owl:Class ." },
    { name: "unsupported-abox.ttl", text: SYNTHETIC_WORKSPACE_SOURCES["unsupported-abox"] },
  ];
  const blocked = await app.importSources(mixedImport);
  a.eq("mixed import waits for explicit recovery", blocked, false);
  a.eq("failed import leaves the workspace byte-stable", JSON.stringify(app.state.project), importBefore);
  const retainedReview = app.state.importSession;
  a.ok("failed import inventory names the unsupported file", retainedReview?.rows.some((row) =>
    row.name === "unsupported-abox.ttl" && row.status === "unsupported"
  ));
  const importsBeforePartial = app.state.project.imports.length;
  if (retainedReview) await app.importSources(retainedReview.candidates, "import", { allowPartial: true });
  a.eq("explicit supported-files choice imports only the parsed source", app.state.project.imports.length, importsBeforePartial + 1);

  app.state.selectedOntology = "synthetic-values";
  app.state.selected = "https://ontology.example/product/value/PetBottle";
  app.state.mode = "Vocabulary";
  app.state.layout = "list";
  app.state.search = "PET";
  app.state.mobileRegion = "details";
  const url = new URL(app.navigationUrl());
  a.eq("navigation URL does not carry ontology scope", url.searchParams.get("ontology"), null);
  a.eq("navigation URL carries the selected entity", url.searchParams.get("entity"), "https://ontology.example/product/value/PetBottle");
  a.eq("navigation URL carries the active view", url.searchParams.get("view"), "Vocabulary");
  a.eq("navigation URL carries search", url.searchParams.get("q"), "PET");
  a.eq("navigation URL carries mobile region", url.searchParams.get("region"), "details");

  app.state.project = JSON.parse(scopedProject);
  app.state.importSession = null;
  app.state.selected = null;
  app.state.selectedOntology = null;
  app.state.search = "";
  app.state.mode = "TBox";
  app.state.layout = "graph";
  app.loadAllStores();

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

  const reviewFixture = resolve(root, "tests", "fixtures", "studio-review");
  const reviewEntries = [];
  const collectReviewEntries = (directory) => {
    for (const item of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, item.name);
      if (item.isDirectory()) collectReviewEntries(path);
      else reviewEntries.push({
        name: relative(reviewFixture, path).replaceAll("\\", "/"),
        bytes: readFileSync(path),
      });
    }
  };
  collectReviewEntries(reviewFixture);
  const reviewZip = await app.createZip(reviewEntries);
  Object.defineProperty(reviewZip, "name", { value: "fixture-product-review.zip" });
  await app.importReviewPackage(reviewZip);
  a.eq("review package imports the complete bounded closure", app.state.project.imports.length, 4);
  a.eq("review package switches the workspace to review-only mode", app.state.project.review.workspace_mode, "review-only");
  a.eq("review package imports owner questions", app.state.project.review.questions.length, 1);
  a.eq("review package retains canonical package binding", app.state.project.review.package_sha256,
    "696cfbf131d38147d01f3043b18299430bea26455a268e62f2c5283b7e27063e");
  a.eq("review package cannot expose an editable module",
    app.state.project.modules.some((module) => module.editable), false);
  a.eq("review mode opens the Review tab", app.state.mode, "Review");
  const originalReviewText = app.state.project.imports[0].text;
  app.state.project.imports[0].text += "\n# changed review source\n";
  let staleBlocked = false;
  try {
    await app.assertReviewBundleCurrent();
  } catch (error) {
    staleBlocked = /changed/.test(error.message);
  }
  a.ok("a changed review member blocks response submission", staleBlocked);
  app.state.project.imports[0].text = originalReviewText;

  process.exitCode = a.report();
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
