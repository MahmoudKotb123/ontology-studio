"use strict";

/* ── Constants and state ──────────────────────────────────────────────────── */

const APP_NAME = "Ontology Studio";
const SCHEMA_VERSION = 1;
const DB_NAME = "ontology-studio";
const DB_VERSION = 1;
const RDF = "http://www.w3.org/1999/02/22-rdf-syntax-ns#";
const RDFS = "http://www.w3.org/2000/01/rdf-schema#";
const OWL = "http://www.w3.org/2002/07/owl#";
const XSD = "http://www.w3.org/2001/XMLSchema#";
const RDF_TYPE = RDF + "type";
const RDFS_LABEL = RDFS + "label";
const RDFS_COMMENT = RDFS + "comment";
const RDFS_SUBCLASS = RDFS + "subClassOf";
const RDFS_SUBPROP = RDFS + "subPropertyOf";
const RDFS_DOMAIN = RDFS + "domain";
const RDFS_RANGE = RDFS + "range";
const SKOS_DEF = "http://www.w3.org/2004/02/skos/core#definition";
const IAO_DEF = "http://purl.obolibrary.org/obo/IAO_0000115";
const SKOS = "http://www.w3.org/2004/02/skos/core#";
const SKOS_CONCEPT = SKOS + "Concept";
const SKOS_SCHEME = SKOS + "ConceptScheme";
const SKOS_PREF_LABEL = SKOS + "prefLabel";
const SKOS_ALT_LABEL = SKOS + "altLabel";
const SKOS_NOTATION = SKOS + "notation";
const SKOS_BROADER = SKOS + "broader";
const SKOS_NARROWER = SKOS + "narrower";
const SKOS_RELATED = SKOS + "related";
const SKOS_IN_SCHEME = SKOS + "inScheme";
const ENTITY_TYPES = {
  TBox: [OWL + "Class"],
  RBox: [OWL + "ObjectProperty", OWL + "DatatypeProperty", OWL + "AnnotationProperty"],
  ABox: [OWL + "NamedIndividual"],
  Vocabulary: [SKOS_CONCEPT, SKOS_SCHEME],
};
const TYPE_KIND = new Map([
  [OWL + "Class", "class"],
  [OWL + "ObjectProperty", "objectProperty"],
  [OWL + "DatatypeProperty", "datatypeProperty"],
  [OWL + "AnnotationProperty", "annotationProperty"],
  [OWL + "NamedIndividual", "individual"],
  [SKOS_CONCEPT, "concept"],
  [SKOS_SCHEME, "conceptScheme"],
]);
const CHARACTERISTICS = [
  [OWL + "FunctionalProperty", "Functional"],
  [OWL + "InverseFunctionalProperty", "Inverse functional"],
  [OWL + "TransitiveProperty", "Transitive"],
  [OWL + "SymmetricProperty", "Symmetric"],
  [OWL + "AsymmetricProperty", "Asymmetric"],
  [OWL + "ReflexiveProperty", "Reflexive"],
  [OWL + "IrreflexiveProperty", "Irreflexive"],
];
const DEFAULT_PREFIXES = {
  owl: OWL,
  rdf: RDF,
  rdfs: RDFS,
  xsd: XSD,
};
const HELP = {
  "add-parent": ["Add parent", "Adds an asserted subclass relationship.", "Battery is a subclass of Physical Entity."],
  "equivalent-class": ["Equivalent class", "Declares a necessary-and-sufficient definition; a reasoner may classify more instances under it.", "Battery-powered Vehicle is equivalent to Vehicle with a Battery power source."],
  "add-domain": ["Set domain", "Entails that every subject using this property belongs to the domain class; it does not reject data.", "A subject of has part becomes a Material Entity."],
  "add-range": ["Set range", "Entails that every object of this property belongs to the range class; it does not reject data.", "An object of occurs in becomes a Site."],
  "restriction-some": ["Some values from", "Requires at least one value of the stated kind.", "A Person has at least one Role."],
  "restriction-only": ["Only values from", "Restricts every existing value, but does not require a value to exist.", "Every recorded ingredient must be a Material Entity; zero ingredients still satisfies this axiom."],
  "property-chain": ["Property chain", "Composes properties in order to imply a result property.", "located in followed by part of implies located in."],
  "deprecate": ["Deprecate entity", "Keeps the IRI stable while marking it obsolete and naming a replacement.", "LegacyCustomer remains usable; new work points to Customer."],
  "relation-node": ["Open relationship endpoint", "Selects this named entity and updates the scoped graph to the ontology that declares it.", "Select Material Entity to follow a class relation into BFO."],
  "relation-edge": ["Asserted relationship", "Shows a statement asserted in one of the loaded ontology sources. External-namespace endpoints remain visible for navigation.", "Coca Cola subClassOf Brand remains visible even when the parent is declared in another source."],
  "remove-namespace": ["Remove namespace mapping", "Removes only the prefix alias; full IRIs remain unchanged.", "Removing cco: displays the complete CCO IRI."],
  "blank-nodes": ["Structural blank nodes", "OWL restrictions and RDF lists may use internal blank nodes. They are never editable entities.", "A restriction node represents `has part some Battery` without exposing the node."],
  "subClassOf": ["Subclass", "Asserts a necessary class condition; it does not by itself classify every matching instance.", "Battery is a subclass of Material Entity."],
  "equivalentClass": ["Equivalent class", "A necessary-and-sufficient definition that may classify additional instances.", "Battery-powered Vehicle is equivalent to its defining class expression."],
  "domain": ["Domain", "Entails a subject type; it is not a closed-world rejection rule.", "A subject using has part becomes an entity of the declared domain."],
  "range": ["Range", "Entails an object type; it is not a closed-world rejection rule.", "An object of occurs in becomes an entity of the declared range."],
  "sameAs": ["Same as", "Declares identity between individuals. They denote one individual in OWL.", "A legacy customer record may be the same individual as the new customer record."],
  "differentFrom": ["Different from", "Declares that two individual IRIs denote distinct individuals.", "Two separately identified battery units are different from each other."],
};
const ACTION_HELP = {
  "new-workspace": ["New workspace", "Creates an empty local-first ontology project after confirmation.", "Create a project for a bounded domain and choose its base IRI."],
  "add-entity": ["Add entity", "Allocates a stable IRI and adds a named class, individual or property to the active module.", "Add Battery as an owl:Class under the configured TERM pattern."],
  "add-module": ["Add module", "Adds a separate editable Turtle document to the current workspace.", "Keep individuals in an individuals module and classes in a domain module."],
  "namespaces": ["Manage namespaces", "Edits display prefixes and serialisation aliases without changing entity identities.", "Map ex: to the workspace base IRI."],
  "import": ["Import", "Previews and commits local files, pasted Turtle or a pinned ontology atomically.", "Import BFO as a read-only source before writing local axioms."],
  "export": ["Export", "Offers module, combined, branch or complete-workspace export after QC.", "Export the whole workspace ZIP for backup and reopen."],
  "run-checks": ["Run checks", "Runs structural and profile checks. It does not run a DL reasoner.", "Run checks before a Turtle or ZIP export."],
  "undo": ["Undo", "Reverses the latest local command and preserves the command in redo history.", "Undo a newly added parent assertion."],
  "redo": ["Redo", "Reapplies the most recently undone local command.", "Redo an IRI reference rewrite after reviewing it."],
  "change-iri": ["Change IRI", "Shows the reference count, then rewrites all local assertions that use the IRI.", "Replace an imported temporary IRI with a final stable local IRI."],
  "deprecate": ["Deprecate entity", "Marks an IRI obsolete while preserving historical references and an optional replacement.", "Deprecate LegacyCustomer and point to Customer."],
  "confirm-deprecate": ["Confirm deprecation", "Asserts owl:deprecated true on this IRI and, if a replacement is chosen, IAO 'term replaced by' pointing to it. Nothing is deleted and existing references stay valid.", "Deprecate LegacyCustomer with Customer as its replacement."],
  "export-workspace": ["Export workspace", "Creates a ZIP containing the manifest, modules, imports and latest QC report.", "Move the workspace to another browser using the exported ZIP."],
  "close-details": ["Close details", "Hides the details drawer on narrow screens; the selection is kept.", "Close the drawer to see the whole relationship graph, then select any entity to reopen it."],
  "fit": ["Fit to view", "Zooms and centres the graph so every visible node fits the canvas.", "Fit after dragging nodes far apart."],
  "zoom-in": ["Zoom in", "Enlarges the graph around its centre. Scrolling or + does the same.", "Zoom in to read a long class label."],
  "zoom-out": ["Zoom out", "Shrinks the graph around its centre. Scrolling or - does the same.", "Zoom out to see all children of a broad class."],
  "reset-view": ["Reset layout", "Discards dragged node positions and zoom, and restores the default parents-above, children-below layout.", "Reset after rearranging nodes for a screenshot."],
  "expand": ["Expand neighbourhood", "Shows more direct relationships than the default neighbour limit.", "Expand a class with many children to see all of them."],
  "reset-workspace": ["Reset workspace", "Starts again from an empty workspace after confirmation. Offers a backup ZIP first and keeps the old workspace restorable from the Workspace menu.", "Reset after experimenting with a pasted ontology."],
  "restore-previous": ["Restore previous workspace", "Swaps back the workspace replaced by the last New, Reset, Reopen or Recover. The current one becomes the previous workspace, so this is reversible.", "Undo an accidental reset."],
  "cloud-menu": ["Cloud workspace", "Opens Supabase cloud save, restore, checkpoint and sign-out actions for the allowlisted GitHub account.", "Save a workspace before continuing from another computer."],
  "cloud-save": ["Save to cloud", "Creates a Supabase cloud copy or a new bounded revision after a successful local save.", "Save a recoverable checkpoint of the current ontology."],
  "cloud-open-list": ["Open cloud workspace", "Lists only workspaces owned by the authenticated allowlisted GitHub account.", "Continue a workspace from another device."],
  "cloud-history": ["Cloud checkpoints", "Lists the three most recent previous Supabase cloud saves for this workspace.", "Restore a checkpoint made before a large edit."],
  "cloud-signout": ["Sign out", "Ends the Supabase session and locks the application interface.", "Lock Ontology Studio on a shared computer."],
  "theme": ["Theme", "Cycles between following the system setting, light and dark. The choice is remembered in this browser.", "Use dark mode for long modelling sessions."],
  "open-qc": ["Checks report", "Opens the structural check report for the current workspace. No reasoner is run.", "Review the blocking finding before exporting."],
  "reveal-selection": ["Show selection", "Scrolls the navigator to the selected entity and opens its details.", "Find the selected class again after scrolling the list."],
  "toggle-pin": ["Pin entity", "Adds or removes the selected entity from the Pinned list at the top of the navigator.", "Pin the classes you are actively modelling."],
  "command": ["Command palette", "Searches every command by name. Use the arrow keys and Enter, or press Ctrl K from anywhere.", "Type 'reset' to find Reset workspace."],
  "workspace-menu": ["Workspace menu", "Workspace-wide actions: import, new, modules, namespaces, settings, checks, reopen, revert, restore and reset.", "Open it to restore the workspace replaced by your last reset."],
  "workspace-settings": ["Workspace settings", "Edits the title, description, base IRI, IRI pattern, graph neighbour limit and automatic checks.", "Change the IRI pattern to TERM_{n} before adding terms."],
  "focus-search": ["Search entities", "Moves focus to the navigator search box. Press / from anywhere.", "Search 'vehicle' to find Vehicle and Electric Vehicle."],
  "load-more-entities": ["Load next group", "Shows the next 300 matching entities in the navigator.", "Load more when a large import lists thousands of classes."],
  "dismiss-banner": ["Dismiss", "Hides this status banner. It does not undo what the banner reports.", "Dismiss a parser warning after reading it."],
  "layout-graph": ["Show graph", "Shows the selected entity's direct asserted relationships as a graph.", "Switch to the graph to see parents above and children below."],
  "layout-list": ["Show relationship list", "Shows the same direct asserted relationships as a grouped, screen-reader friendly list.", "Use the list to read every relationship with its predicate."],
  "focus-selection": ["Focus selection", "Moves the graph to the selected entity at readable scale without fitting every other node.", "Focus PET bottle after a dense vocabulary graph opens."],
  "copy-workspace-link": ["Copy workspace view link", "Copies source, entity, view, layout, search and mobile-region state into the current URL. The local or cloud workspace must also be available to the receiving browser.", "Open the copied link in a browser with the same IndexedDB workspace."],
  "ontology-link-evidence": ["Connection evidence", "Shows the grouped asserted statements behind a source-to-source ontology connection.", "Inspect how a CCH module references a shared core class."],
  "mobile-browse": ["Browse", "Shows the searchable source and entity navigator on narrow screens.", "Choose a concept source before opening the vocabulary canvas."],
  "mobile-canvas": ["Entity", "Shows the selected entity workbench without the navigator taking workspace space.", "Inspect a class or named individual at 375 px."],
  "import-show-review": ["Return to import review", "Shows the retained per-file parse inventory again.", "Review the unsupported file without selecting it again."],
  "import-edit-selection": ["Edit import inputs", "Returns to retained pasted text and URL inputs while keeping the previous inventory available.", "Replace only the malformed file."],
  "import-remove-failing": ["Remove failing and retry", "Explicitly removes files that failed review, then imports the remaining parsed sources atomically.", "Remove one unsupported ABox file and retry the supported Turtle file."],
  "import-supported-only": ["Import supported files only", "Commits only the parsed candidates listed in this review. Failing files are named and are not silently ignored.", "Import the product vocabulary while leaving the unsupported dependency out."],
  "ontology-overview": ["All ontologies", "Returns from one ontology's hierarchy to the workspace map of ontology hubs and their interconnections.", "Return to the workspace map to compare local modules with imported ontologies."],
  "select-ontology": ["Open ontology", "Scopes the navigator and hierarchy canvas to the classes declared by this ontology source.", "Open the ontology containing Coca Cola instead of searching the whole workspace graph."],
  "copy": ["Copy", "Copies this value to the clipboard.", "Copy a full IRI to paste into a SPARQL query."],
  "copy-entity-turtle": ["Copy Turtle", "Copies the selected entity's asserted outgoing statements to the clipboard as Turtle.", "Paste a class's Turtle into a review comment."],
  "edit-label": ["Edit label", "Replaces the rdfs:label. The IRI never changes when a label changes.", "Rename 'Car' to 'Passenger car' without breaking references."],
  "save-label": ["Save label", "Writes the new rdfs:label to the active module. Undo reverses it.", "Save 'Passenger car' as the label."],
  "edit-definition": ["Edit definition", "Replaces the definition shown with your edit (IAO 'definition', IAO_0000115). Other definitions on the term, such as other languages, are kept.", "Define Vehicle as 'A material entity designed to transport people or goods.'"],
  "save-definition": ["Save definition", "Replaces the edited definition in the active module. Undo reverses it.", "Save a genus-differentia definition."],
  "add-equivalent": ["Equivalent class", "Asserts owl:equivalentClass to a named class: both have exactly the same members.", "Declare Automobile equivalent to Car."],
  "add-disjoint": ["Disjoint class", "Asserts owl:disjointWith: nothing can be a member of both classes.", "Make Continuant disjoint with Occurrent."],
  "add-restriction": ["Add restriction", "Adds rdfs:subClassOf an anonymous owl:Restriction (some, only, value, or qualified min, max, exactly).", "Electric Vehicle has part some Battery."],
  "confirm-restriction": ["Add restriction", "Writes the restriction to the active module as a subclass axiom. Undo reverses it.", "Save 'has part some Battery'."],
  "add-expression": ["Advanced expression", "Defines the class with owl:equivalentClass to a Manchester-syntax expression: necessary and sufficient conditions.", "Electric Vehicle equivalent to Vehicle and hasPart some Battery."],
  "confirm-expression": ["Save expression", "Parses the expression and writes it as owl:equivalentClass. Parse errors are shown and nothing is written.", "Save 'ex:Vehicle and ex:hasPart some ex:Battery'."],
  "add-super-property": ["Add parent property", "Asserts rdfs:subPropertyOf: every use of this property also implies the parent property.", "has front wheel is a sub-property of has part."],
  "add-inverse": ["Inverse property", "Asserts owl:inverseOf: each statement with one property implies the reverse statement with the other.", "has part is the inverse of part of."],
  "characteristics": ["Characteristics", "Sets functional, inverse functional, transitive, symmetric, asymmetric, reflexive or irreflexive typing on the property.", "Make part of transitive."],
  "save-characteristics": ["Save characteristics", "Adds or removes the property's characteristic rdf:type statements to match the ticked boxes.", "Save part of as transitive."],
  "add-individual-type": ["Add class assertion", "Asserts rdf:type: this individual is a member of the chosen class.", "Fleet car 1 is a Car."],
  "add-object-fact": ["Object fact", "Asserts an object property between this individual and another individual.", "Fleet car 1 has part Battery pack 1."],
  "add-datatype-fact": ["Datatype fact", "Adds a literal value through a datatype property, with an XSD datatype. Existing values are kept.", "Fleet car 1 has mass 1500 (xsd:decimal)."],
  "same-as": ["Same as", "Asserts owl:sameAs: both IRIs denote the same individual.", "Fleet car 1 is the same as VIN 123."],
  "different-from": ["Different from", "Asserts owl:differentFrom: the two IRIs denote different individuals. OWL does not assume this by default.", "Fleet car 1 is different from Fleet car 2."],
  "confirm-relation": ["Save", "Writes this one asserted statement to the active module. Undo reverses it.", "Save Car subClassOf Vehicle."],
  "confirm-property-chain": ["Add chain", "Writes owl:propertyChainAxiom: the listed properties in order imply this property.", "located in then part of implies located in."],
  "confirm-change-iri": ["Preview and rewrite", "Rewrites every local statement that uses the old IRI to the new IRI. Imports are not changed.", "Replace a temporary IRI with its final stable IRI."],
  "confirm-add-entity": ["Add entity", "Creates the entity in the active module, allocating an opaque IRI if none is entered.", "Add class Battery as TERM_000042."],
  "confirm-add-module": ["Add module", "Creates a new editable Turtle document with its own owl:Ontology header.", "Add an 'individuals' module."],
  "confirm-new-workspace": ["Create workspace", "Starts a new workspace. The current one is kept as the previous workspace, restorable from the Workspace menu.", "Create a workspace for a new domain."],
  "confirm-reset-workspace": ["Reset workspace", "Downloads the optional backup, keeps the current workspace as the previous workspace, then starts empty.", "Reset after experimenting with pasted Turtle."],
  "add-namespace": ["Add namespace", "Adds a prefix mapping for display and serialisation. Entity IRIs do not change.", "Map obo: to http://purl.obolibrary.org/obo/."],
  "save-namespace": ["Save namespace", "Saves the prefix mapping. Duplicate prefixes, duplicate IRIs and reserved prefixes are refused.", "Save bfo: for BFO terms."],
  "save-workspace-settings": ["Save settings", "Applies the workspace settings and autosaves.", "Save a lower graph neighbour limit."],
  "import-paste-module": ["Add as editable module", "Parses the pasted Turtle and adds it as a new editable module in one transaction.", "Paste a draft class list to edit it."],
  "import-paste-readonly": ["Add read-only import", "Parses the pasted Turtle and adds it as a read-only import that can be referenced but not edited.", "Paste an upstream ontology you only reference."],
  "import-url": ["Import from URL", "Downloads and parses a public ontology URL as a read-only import. A CORS failure leaves the workspace unchanged.", "Import a release-pinned Turtle file from GitHub."],
  "export-module": ["Active module Turtle", "Downloads the active module as deterministic Turtle.", "Export the main module for code review."],
  "export-combined": ["Combined Turtle", "Downloads every statement currently loaded in the workspace as one Turtle file.", "Export one file for a reasoner run outside the browser."],
  "export-branch": ["Export branch", "Downloads the selected entity with its asserted ancestry (subClassOf, subPropertyOf, equivalentClass) as Turtle.", "Export Car with Vehicle and Material Entity."],
  "export-selected-branch": ["Selected branch + ancestry", "Downloads the selected entity with its asserted ancestry as Turtle.", "Share one class and its parents."],
  "reopen": ["Reopen workspace ZIP", "Restores a workspace from an exported ZIP. The current workspace is kept as the previous workspace.", "Move a workspace to another browser."],
  "recover": ["Revert to session start", "Replaces the workspace with the copy taken when this tab opened. The current workspace is kept as the previous workspace.", "Revert after an experiment that went wrong."],
  "confirm-recover": ["Revert", "Applies the session-start copy. Restore previous workspace swaps back.", "Revert, then restore if you change your mind."],
  "confirm-waive": ["Record waiver", "Records a dated reason that lets export proceed past this blocking finding. The finding is not fixed.", "Waive a known upstream issue for this release."],
  "confirm-remove-prefix": ["Remove namespace", "Removes only the prefix alias. Terms display as full IRIs; Undo restores the mapping.", "Remove an unused ex2: mapping."],
};

let state = {
  project: null,
  stores: new Map(),
  aggregate: new Map(),
  indexes: emptyIndexes(),
  selected: null,
  mode: "TBox",
  layout: "list",
  layoutManual: false,
  sourceFilter: "all",
  selectedOntology: null,
  search: "",
  searchDefinitions: false,
  listLimit: 300,
  treeExpanded: new Set(),
  treeCollapsed: new Set(),
  workbenchTab: "overview",
  reviewQuestionId: null,
  graphExpanded: false,
  graph: null,
  mobileRegion: "browse",
  importSession: null,
  importDraft: { paste: "", url: "" },
  navigationReady: false,
  modalOpener: null,
  modalBaseline: "",
  previousWorkspace: null,
  undo: [],
  redo: [],
  dirty: false,
  saveTimer: null,
  worker: null,
  db: null,
  cloudUser: null,
  cloudRevision: null,
  cloudDirty: false,
  qc: null,
  commands: [],
};

function emptyIndexes() {
  return {
    entities: new Map(),
    incoming: new Map(),
    outgoing: new Map(),
    types: new Map(),
    labels: new Map(),
    localNames: new Map(),
    sources: new Map(),
    ontologySources: new Map(),
    schemes: new Map(),
    concepts: new Set(),
  };
}

/* ── Browser utilities ────────────────────────────────────────────────────── */

const byId = (id) => document.getElementById(id);
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[ch]));
const deepClone = (value) => value == null ? value : JSON.parse(JSON.stringify(value));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`);
const debounce = (fn, wait) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
};

// A modal <dialog> sits in the browser top layer, above any z-index, so floating overlays
// (tooltip, toasts) must live inside the open dialog to be visible; they return to <body> on close.
function overlayHost() {
  const modal = byId("modal");
  return modal?.open ? modal : document.body;
}

function adoptOverlay(element) {
  const host = overlayHost();
  if (host && element && element.parentElement !== host) host.appendChild(element);
}

// Network imports can take seconds; show progress in the open dialog and block double-submits meanwhile.
async function withBusy(message, task) {
  const modal = byId("modal");
  const buttons = [...modal.querySelectorAll(".modal-actions button[data-act], .modal-body button[data-act], .modal-body button[data-preset]")].filter((button) => !button.disabled);
  buttons.forEach((button) => { button.disabled = true; });
  modal.setAttribute("aria-busy", "true");
  byId("modal-error")?.remove();
  const status = document.createElement("div");
  status.id = "modal-busy";
  status.className = "callout busy";
  status.setAttribute("role", "status");
  status.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${esc(message)}</span>`;
  if (modal.open) byId("modal-body").prepend(status);
  try {
    return await task();
  } finally {
    buttons.forEach((button) => { button.disabled = false; });
    modal.removeAttribute("aria-busy");
    status.remove();
  }
}

function showToast(message, kind = "") {
  const toasts = byId("toasts");
  adoptOverlay(toasts);
  const box = document.createElement("div");
  box.className = `toast ${kind}`;
  if (kind === "error") box.setAttribute("role", "alert");
  const text = document.createElement("span");
  text.textContent = message;
  const close = document.createElement("button");
  close.type = "button";
  close.className = "toast-close";
  close.setAttribute("aria-label", "Dismiss notification");
  close.textContent = "×";
  close.addEventListener("click", () => box.remove());
  box.appendChild(text);
  box.appendChild(close);
  toasts.appendChild(box);
  if (kind === "error") return;
  let timer = setTimeout(() => box.remove(), 6000);
  const pause = () => clearTimeout(timer);
  const resume = () => { clearTimeout(timer); timer = setTimeout(() => box.remove(), 3000); };
  box.addEventListener("mouseenter", pause);
  box.addEventListener("mouseleave", resume);
  box.addEventListener("focusin", pause);
  box.addEventListener("focusout", resume);
}

function setBanner(message, kind = "info") {
  const strip = byId("status-strip");
  strip.innerHTML = message
    ? `<div class="banner ${kind}">${message}<button class="icon-button" data-act="dismiss-banner" aria-label="Dismiss">×</button></div>`
    : "";
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function openModal(title, body, actions = "") {
  const dialog = byId("modal");
  if (!dialog.open && typeof HTMLElement !== "undefined" && document.activeElement instanceof HTMLElement) state.modalOpener = document.activeElement;
  byId("modal-title").textContent = title;
  byId("modal-body").innerHTML = body;
  associateLabels(byId("modal-body"));
  // Inside the method="dialog" form an untyped button submits and closes the dialog; body buttons never should.
  byId("modal-body").querySelectorAll?.("button:not([type])").forEach((button) => { button.type = "button"; });
  byId("modal-actions").innerHTML = actions
    || '<button value="cancel">Close</button>';
  state.modalBaseline = modalFormSignature();
  if (typeof dialog.showModal === "function") {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute("open", "");
  }
  const focusTarget = dialog.querySelector("[autofocus], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), .modal-actions button.primary");
  setTimeout(() => focusTarget?.focus(), 0);
}

// Dialog forms are written as "<label>Name</label><input>" pairs; give every such control an accessible name.
function associateLabels(root) {
  if (!root?.querySelectorAll) return;
  root.querySelectorAll(".form-grid > label").forEach((label, index) => {
    if (label.htmlFor || label.querySelector("input,select,textarea")) return;
    const control = label.nextElementSibling;
    if (!control?.matches("input,select,textarea")) return;
    if (!control.id) control.id = `modal-field-${control.name || "control"}-${index}`;
    label.htmlFor = control.id;
  });
}

function closeModal() {
  const dialog = byId("modal");
  state.modalBaseline = modalFormSignature();
  if (typeof dialog.close === "function") dialog.close();
  else dialog.removeAttribute("open");
}

function modalControls() {
  const root = byId("modal-body");
  const controls = [];
  const visit = (node) => {
    for (const child of node?.children || []) {
      if (["INPUT", "SELECT", "TEXTAREA"].includes(child.tagName)) controls.push(child);
      visit(child);
    }
  };
  visit(root);
  return controls.filter((control) => control.name || control.getAttribute?.("name"));
}

function modalControlValue(control) {
  if (control.type === "checkbox" || control.type === "radio") return control.checked ? control.value : "";
  return control.value || "";
}

function modalFormSignature() {
  return JSON.stringify(modalControls().map((control) => [control.name, control.type, modalControlValue(control)]));
}

function modalIsDirty() {
  return modalControls().some((control) => control.dataset.ignoreDirty !== "true")
    && modalFormSignature() !== state.modalBaseline;
}

function requestCloseModal() {
  if (modalIsDirty() && !window.confirm("Discard the values entered in this dialog?")) return;
  state.modalBaseline = modalFormSignature();
  closeModal();
}

function formValue(name) {
  const form = byId("modal").querySelector(`[name="${name}"]`);
  return form ? form.value : "";
}

function labelForControl(control) {
  return control.labels?.[0]?.textContent?.trim()
    || byId("modal-body")?.querySelector(`label[for="${CSS.escape(control.id)}"]`)?.textContent?.trim()
    || control.getAttribute("aria-label")
    || control.name
    || "Field";
}

function controlErrorText(control) {
  if ((control.required || control.hasAttribute?.("required")) && !modalControlValue(control).trim()) return `${labelForControl(control)} is required.`;
  const pattern = control.getAttribute?.("pattern");
  if (pattern && modalControlValue(control) && !new RegExp(`^(?:${pattern})$`).test(modalControlValue(control))) {
    return control.validationMessage || `${labelForControl(control)} is invalid.`;
  }
  try {
    if (control.checkValidity && !control.checkValidity()) return control.validationMessage || `${labelForControl(control)} is invalid.`;
  } catch {
    return "This field has an invalid browser validation pattern.";
  }
  return "";
}

function showFormErrors(errors) {
  byId("modal-error")?.remove();
  for (const control of modalControls()) {
    control.removeAttribute("aria-invalid");
    const describedBy = (control.getAttribute("aria-describedby") || "").split(/\s+/).filter((id) => id && !id.endsWith("-error"));
    if (describedBy.length) control.setAttribute("aria-describedby", describedBy.join(" "));
    else control.removeAttribute("aria-describedby");
    const inline = byId(`${control.id}-error`);
    inline?.remove();
  }
  if (!errors.length) return true;
  const summary = document.createElement("div");
  summary.id = "modal-error";
  summary.className = "callout error error-summary";
  summary.tabIndex = -1;
  summary.setAttribute("role", "alert");
  summary.innerHTML = `<b>Correct ${errors.length} ${errors.length === 1 ? "field" : "fields"} to continue.</b><ul>${errors.map(({ control, message }, index) => {
    if (!control.id) control.id = `modal-invalid-${index}`;
    control.setAttribute("aria-invalid", "true");
    control.setAttribute("aria-describedby", [...new Set([
      ...(control.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean),
      `${control.id}-error`,
    ])].join(" "));
    const inline = document.createElement("span");
    inline.id = `${control.id}-error`;
    inline.className = "field-error";
    inline.textContent = message;
    control.insertAdjacentElement("afterend", inline);
    return `<li><a href="#${esc(control.id)}">${esc(message)}</a></li>`;
  }).join("")}</ul>`;
  byId("modal-body").prepend(summary);
  summary.focus();
  return false;
}

function validateModalForm(action = "") {
  const namesByAction = {
    "import-paste-module": ["paste"],
    "import-paste-readonly": ["paste"],
    "import-url": ["url"],
  };
  const names = namesByAction[action];
  const controls = modalControls().filter((control) => !names || names.includes(control.name));
  const errors = controls.map((control) => ({ control, message: controlErrorText(control) })).filter((item) => item.message);
  return showFormErrors(errors);
}

function checkedValues(name) {
  return Array.from(byId("modal").querySelectorAll(`[name="${name}"]:checked`)).map((item) => item.value);
}

function showHelp(key, x, y, context = {}) {
  const item = HELP[key] || ACTION_HELP[key] || [
    String(key || "Action").replace(/[-_]/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase()),
    "Executes this Ontology Studio command. Review any confirmation before applying a semantic change.",
    "The command acts on the active workspace or selected entity.",
  ];
  const tip = byId("tooltip");
  adoptOverlay(tip);
  const example = context.subject && key === "add-parent"
    ? `${curie(context.subject)} is a subclass of <candidate>.`
    : item[2];
  tip.innerHTML = `<strong>${esc(item[0])}</strong>${esc(item[1])}<br><span class="muted">Example: ${esc(example)}</span>`;
  tip.style.left = `${Math.min(x + 12, innerWidth - 350)}px`;
  tip.style.top = `${Math.min(y + 12, innerHeight - 150)}px`;
  tip.hidden = false;
}

function hideHelp() {
  byId("tooltip").hidden = true;
}

/* ── RDF utilities ───────────────────────────────────────────────────────── */

function n3Status() {
  return typeof N3 === "undefined"
    ? { ok: false, why: "The vendored N3.js Turtle parser failed to load. Reopen the app from a complete deployment." }
    : { ok: true, why: "Turtle parsing and deterministic writing are available through the vendored N3.js library." };
}

function termToJSON(term) {
  if (!term) return null;
  const out = { termType: term.termType, value: term.value };
  if (term.language) out.language = term.language;
  if (term.termType === "Literal" && term.datatype) out.datatype = term.datatype.value;
  return out;
}

function termFromJSON(value) {
  if (!value) return null;
  const { namedNode, blankNode, literal, defaultGraph } = N3.DataFactory;
  if (value.termType === "BlankNode") return blankNode(value.value);
  if (value.termType === "DefaultGraph") return defaultGraph();
  if (value.termType === "Literal") {
    if (value.language) return literal(value.value, value.language);
    const datatype = typeof value.datatype === "string" ? value.datatype : value.datatype?.value;
    return datatype && datatype !== XSD + "string"
      ? literal(value.value, namedNode(datatype))
      : literal(value.value);
  }
  return namedNode(value.value);
}

function quadToJSON(quad) {
  return {
    subject: termToJSON(quad.subject),
    predicate: termToJSON(quad.predicate),
    object: termToJSON(quad.object),
    graph: termToJSON(quad.graph),
  };
}

function quadFromJSON(value) {
  return N3.DataFactory.quad(
    termFromJSON(value.subject),
    termFromJSON(value.predicate),
    termFromJSON(value.object),
    termFromJSON(value.graph)
  );
}

function termKey(term) {
  if (!term) return "";
  if (term.termType === "Literal") {
    return `${term.termType}|${term.value}|${term.language || ""}|${term.datatype ? term.datatype.value : ""}`;
  }
  return `${term.termType}|${term.value}`;
}

function quadKey(quad) {
  return [quad.subject, quad.predicate, quad.object, quad.graph].map(termKey).join(" ");
}

function turtleToken(term, prefixes = state.project?.prefixes || {}) {
  if (!term) return "[]";
  if (term.termType === "BlankNode") return `_:${term.value}`;
  if (term.termType === "Literal") {
    const escaped = String(term.value).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n");
    let token = `"${escaped}"`;
    if (term.language) token += `@${term.language}`;
    else if (term.datatype && term.datatype.value !== XSD + "string") token += `^^${turtleIri(term.datatype.value, prefixes)}`;
    return token;
  }
  return turtleIri(term.value, prefixes);
}

function turtleIri(iri, prefixes = state.project?.prefixes || {}) {
  if (iri === RDF_TYPE) return "a";
  const matches = Object.entries(prefixes || {})
    .filter(([, base]) => String(iri).startsWith(base))
    .sort((a, b) => b[1].length - a[1].length);
  if (matches.length) return `${matches[0][0]}:${iri.slice(matches[0][1].length)}`;
  return `<${iri}>`;
}

function parseTurtle(text, baseIRI = "") {
  const n3 = n3Status();
  if (!n3.ok) return { ok: false, error: n3.why, refused: true };
  const prefixes = {};
  try {
    const quads = new N3.Parser(baseIRI ? { baseIRI } : {}).parse(String(text), null, (prefix, iri) => {
      prefixes[prefix] = iri.value || String(iri);
    });
    return { ok: true, quads, prefixes };
  } catch (error) {
    const context = error.context || {};
    return {
      ok: false,
      error: error.message || String(error),
      line: context.line || null,
      previous: context.previousToken?.value || "",
    };
  }
}

function isRdfXml(text) {
  return /^\s*(?:<\?xml[^>]*\?>\s*)?<(?:rdf:RDF|RDF)\b/i.test(String(text));
}

function parseRdfXml(text, baseIRI = "") {
  if (typeof DOMParser === "undefined") return { ok: false, error: "RDF/XML parsing requires a browser DOMParser." };
  try {
    const documentXml = new DOMParser().parseFromString(String(text), "application/xml");
    const parserError = documentXml.querySelector("parsererror");
    if (parserError) throw new Error(parserError.textContent || "Malformed RDF/XML.");
    const root = documentXml.documentElement;
    const { namedNode: n, blankNode, literal: l, quad: q } = N3.DataFactory;
    const prefixes = {};
    for (const attribute of Array.from(root.attributes || [])) {
      if (attribute.name === "xmlns") prefixes[""] = attribute.value;
      else if (attribute.name.startsWith("xmlns:")) prefixes[attribute.name.slice(6)] = attribute.value;
    }
    const base = root.getAttributeNS("http://www.w3.org/XML/1998/namespace", "base") || baseIRI;
    const quads = [];
    const bnodes = new Map();
    const rdfIri = RDF;
    const elementIri = (element) => `${element.namespaceURI || ""}${element.localName}`;
    const absolute = (iri) => {
      try { return new URL(iri, base || state.project?.baseIRI || "https://example.org/").href; }
      catch { return iri; }
    };
    const blank = (id) => {
      if (!bnodes.has(id)) bnodes.set(id, blankNode(`x${Date.now().toString(36)}${bnodes.size}`));
      return bnodes.get(id);
    };
    const subjectTerm = (element) => {
      const about = element.getAttributeNS(rdfIri, "about");
      const id = element.getAttributeNS(rdfIri, "ID");
      const nodeId = element.getAttributeNS(rdfIri, "nodeID");
      if (about) return n(absolute(about));
      if (id) return n(absolute(`#${id}`));
      if (nodeId) return blank(nodeId);
      return makeBlank();
    };
    const parseNode = (element) => {
      const subject = subjectTerm(element);
      if (elementIri(element) !== rdfIri + "Description") quads.push(q(subject, n(RDF_TYPE), n(elementIri(element))));
      for (const child of Array.from(element.children || [])) {
        const predicate = n(elementIri(child));
        const resource = child.getAttributeNS(rdfIri, "resource");
        const nodeId = child.getAttributeNS(rdfIri, "nodeID");
        const parseType = child.getAttributeNS(rdfIri, "parseType");
        if (resource) {
          quads.push(q(subject, predicate, n(absolute(resource))));
        } else if (nodeId) {
          quads.push(q(subject, predicate, blank(nodeId)));
          parseProperties(child, blank(nodeId));
        } else if (parseType === "Collection") {
          const terms = Array.from(child.children || []).map((item) => parseNode(item));
          quads.push(q(subject, predicate, writeRdfList(terms, quads)));
        } else if (child.children.length) {
          const inline = Array.from(child.children)[0];
          const object = parseNode(inline);
          quads.push(q(subject, predicate, object));
        } else {
          const lang = child.getAttributeNS("http://www.w3.org/XML/1998/namespace", "lang");
          const datatype = child.getAttributeNS(rdfIri, "datatype");
          const value = child.textContent || "";
          quads.push(q(subject, predicate, lang ? l(value, lang) : datatype ? l(value, n(absolute(datatype))) : l(value)));
        }
      }
      return subject;
    };
    const parseProperties = (element, subject) => {
      for (const child of Array.from(element.children || [])) {
        const predicate = n(elementIri(child));
        const resource = child.getAttributeNS(rdfIri, "resource");
        if (resource) quads.push(q(subject, predicate, n(absolute(resource))));
        else if (child.children.length) quads.push(q(subject, predicate, parseNode(child.children[0])));
        else quads.push(q(subject, predicate, l(child.textContent || "")));
      }
    };
    for (const child of Array.from(root.children || [])) {
      if (child.localName !== "Description" || child.getAttributeNS(rdfIri, "about")) parseNode(child);
      else parseNode(child);
    }
    return { ok: true, quads, prefixes };
  } catch (error) {
    return { ok: false, error: error.message || String(error) };
  }
}

function parseOntologyDocument(text, baseIRI = "") {
  return isRdfXml(text) ? parseRdfXml(text, baseIRI) : parseTurtle(text, baseIRI);
}

function sortedPrefixes(prefixes = {}) {
  return Object.fromEntries(Object.entries(prefixes).sort(([a], [b]) => a.localeCompare(b)));
}

async function serializeTurtle(quads, prefixes = {}, baseIRI = "") {
  if (!n3Status().ok) throw new Error(n3Status().why);
  const unique = new Map();
  quads.forEach((quad) => unique.set(quadKey(quad), quad));
  const sorted = [...unique.values()].sort((a, b) => quadKey(a).localeCompare(quadKey(b)));
  const writer = new N3.Writer({ prefixes: sortedPrefixes(prefixes), baseIRI: baseIRI || undefined });
  sorted.forEach((quad) => writer.addQuad(quad));
  return new Promise((resolve, reject) => writer.end((error, text) => error ? reject(error) : resolve(text)));
}

function normalizeWorkspaceId(text) {
  return String(text || "").trim();
}

function localName(iri) {
  const value = String(iri || "");
  const pos = Math.max(value.lastIndexOf("#"), value.lastIndexOf("/"), value.lastIndexOf(":"));
  return value.slice(pos + 1) || value;
}

function curie(iri) {
  const mappings = [...Object.entries(effectivePrefixes())]
    .sort((a, b) => b[1].length - a[1].length);
  const match = mappings.find(([, base]) => String(iri).startsWith(base));
  return match ? `${match[0]}:${String(iri).slice(match[1].length)}` : String(iri);
}

function displayIdentifier(iri) {
  const compact = curie(iri);
  return compact !== iri ? compact : `…/${localName(iri)}`;
}

function termLabel(term, fallback = true) {
  if (!term) return "";
  if (term.termType === "Literal") return term.value;
  const entity = state.indexes.entities.get(term.value);
  const labels = entity?.labels || state.indexes.labels.get(term.value) || [];
  return labels[0]?.value || (fallback ? localName(term.value) : "");
}

function preferredLabel(iri) {
  return termLabel(N3.DataFactory.namedNode(iri));
}

function makeBlank() {
  return N3.DataFactory.blankNode(`b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`);
}

function moduleById(id) {
  return state.project?.modules.find((module) => module.id === id) || state.project?.modules[0] || null;
}

function sourceById(id) {
  return [...(state.project?.modules || []), ...(state.project?.imports || [])]
    .find((source) => source.id === id) || null;
}

function activeModule() {
  return moduleById(state.project?.activeModule);
}

function objectOptions(allowedModes = null) {
  const entities = [...state.indexes.entities.values()];
  const rows = allowedModes
    ? entities.filter((entity) => allowedModes.includes(entityKind(entity)))
    : entities;
  return rows
    .sort((a, b) => preferredLabel(a.iri).localeCompare(preferredLabel(b.iri)))
    .map((entity) => `<option value="${esc(entity.iri)}">${esc(preferredLabel(entity.iri))} — ${esc(curie(entity.iri))}</option>`)
    .join("");
}

function entityKind(entity) {
  const types = entity?.types || [];
  if (types.includes(OWL + "Class")) return "class";
  if (types.includes(OWL + "ObjectProperty")) return "objectProperty";
  if (types.includes(OWL + "DatatypeProperty")) return "datatypeProperty";
  if (types.includes(OWL + "AnnotationProperty")) return "annotationProperty";
  if (types.includes(OWL + "NamedIndividual")) return "individual";
  if (types.includes(SKOS_CONCEPT)) return "concept";
  if (types.includes(SKOS_SCHEME)) return "conceptScheme";
  return "unknown";
}

function entityTypesInSource(entity, sourceId = state.selectedOntology) {
  if (!entity) return [];
  if (!sourceId) return [...(entity.types || [])];
  return [...(entity.typesBySource?.get(sourceId) || [])];
}

function entityKindInSource(entity, sourceId = state.selectedOntology) {
  const types = entityTypesInSource(entity, sourceId);
  const kind = entityKind({ ...entity, types });
  if (kind !== "unknown" || !isClassEntity(entity, sourceId)) return kind;
  return "class";
}

function entityEditableInScope(entity, sourceId = state.selectedOntology) {
  if (!entity) return false;
  if (state.project?.review?.workspace_mode === "review-only") return false;
  if (!sourceId) return entity.sources.has(state.project?.activeModule)
    && Boolean(sourceById(state.project.activeModule)?.editable);
  const source = state.indexes.ontologySources.get(sourceId);
  return Boolean(source?.editable && entity.sources.has(sourceId));
}

function rowBelongsToSource(row, sourceId) {
  return !sourceId || row.sourceId === sourceId || row.sourceIds?.includes(sourceId);
}

function isClassEntity(entity, sourceId = state.selectedOntology) {
  if (!entity) return false;
  if (entityTypesInSource(entity, sourceId).includes(OWL + "Class")) return true;
  return (state.indexes.outgoing.get(entity.iri) || []).some((row) =>
    row.predicate.value === RDFS_SUBCLASS && rowBelongsToSource(row, sourceId)
  );
}

function kindLetter(kind) {
  return {
    class: "C", objectProperty: "OP", datatypeProperty: "DP",
    annotationProperty: "AP", individual: "I", concept: "K", conceptScheme: "S",
    unknown: "?",
  }[kind] || "?";
}

function effectivePrefixes() {
  const prefixes = { ...DEFAULT_PREFIXES, ...(state.project?.prefixes || {}) };
  for (const source of [...(state.project?.modules || []), ...(state.project?.imports || [])]) {
    Object.assign(prefixes, source.prefixes || {});
  }
  return prefixes;
}

/* ── Workspace factory and parser pipeline ─────────────────────────────────── */

function createWorkspace({ title = "Untitled ontology", description = "", baseIRI = "https://example.org/ontology/" } = {}) {
  const id = uid();
  const moduleId = uid();
  const mainIri = baseIRI.endsWith("/") ? baseIRI : `${baseIRI}/`;
  const prefixes = { ...DEFAULT_PREFIXES, ex: mainIri };
  const text = `@prefix ex: <${mainIri}> .\n@prefix owl: <${OWL}> .\n@prefix rdf: <${RDF}> .\n@prefix rdfs: <${RDFS}> .\n@prefix xsd: <${XSD}> .\n\n` +
    `<${mainIri}ontology> a owl:Ontology ;\n  rdfs:label "${title.replace(/"/g, '\\"')}" ;\n  rdfs:comment "${description.replace(/"/g, '\\"')}" .\n\n` +
    `ex:TERM_000001 a owl:Class ;\n  rdfs:label "Example class"@en .\n`;
  return {
    schemaVersion: SCHEMA_VERSION,
    id,
    title,
    description,
    baseIRI: mainIri,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    activeModule: moduleId,
    modules: [{ id: moduleId, name: "main", text, prefixes, editable: true }],
    imports: [],
    prefixes,
    allocation: { next: 2, padding: 6, pattern: "TERM_{n}", patternExample: "TERM_000001", reserved: {} },
    views: {},
    waivers: [],
    preferences: { graphLimit: 24, autoCheck: true, highContrast: false },
  };
}

function serializableProject() {
  return deepClone(state.project);
}

function snapshotProject() {
  return JSON.stringify(serializableProject());
}

function setDirty() {
  state.dirty = true;
  state.cloudDirty = true;
  state.project.updatedAt = new Date().toISOString();
  byId("save-state").textContent = "Unsaved · autosaving…";
  renderCloudStatus();
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(() => persistProject().catch(reportError), 350);
}

function applyMutation(label, mutate) {
  if (state.project?.review?.workspace_mode === "review-only") {
    throw new Error("Ontology authoring is disabled in a review-only workspace.");
  }
  const before = snapshotProject();
  try {
    mutate();
  } catch (error) {
    state.project = JSON.parse(before);
    loadAllStores();
    throw error;
  }
  state.undo.push({ label, before });
  if (state.undo.length > 60) state.undo.shift();
  state.redo = [];
  state.qc = null;
  rebuildIndexes();
  setDirty();
  render();
}

function undo() {
  if (state.project?.review?.workspace_mode === "review-only") {
    showToast("Ontology editing and history actions are disabled in a review-only workspace.", "error");
    return;
  }
  const item = state.undo.pop();
  if (!item) return;
  state.redo.push({ label: item.label, before: snapshotProject() });
  state.project = JSON.parse(item.before);
  loadAllStores();
  state.selected = state.selected && state.indexes.entities.has(state.selected) ? state.selected : null;
  state.qc = null;
  setDirty();
  render();
  showToast(`Undid ${item.label}.`);
}

function redo() {
  if (state.project?.review?.workspace_mode === "review-only") {
    showToast("Ontology editing and history actions are disabled in a review-only workspace.", "error");
    return;
  }
  const item = state.redo.pop();
  if (!item) return;
  state.undo.push({ label: item.label, before: snapshotProject() });
  state.project = JSON.parse(item.before);
  loadAllStores();
  state.qc = null;
  setDirty();
  render();
  showToast(`Redid ${item.label}.`);
}

function parseRecord(record) {
  const parsed = parseOntologyDocument(record.text, state.project.baseIRI);
  if (!parsed.ok) throw new Error(`${record.name}: ${parsed.error}`);
  record.prefixes = { ...state.project.prefixes, ...parsed.prefixes };
  const store = new N3.Store(parsed.quads);
  return { record, store, quads: parsed.quads };
}

function ontologySourceMetadata(source, quads) {
  const ontologyRows = quads.filter((quad) =>
    quad.predicate.value === RDF_TYPE
    && quad.object.termType === "NamedNode"
    && quad.object.value === OWL + "Ontology"
    && quad.subject.termType === "NamedNode"
  );
  const ontologyIri = ontologyRows[0]?.subject.value || "";
  const labelQuad = quads.find((quad) =>
    (!ontologyIri || quad.subject.value === ontologyIri)
    && quad.predicate.value === RDFS_LABEL
    && quad.object.termType === "Literal"
  );
  const versionQuad = quads.find((quad) =>
    (!ontologyIri || quad.subject.value === ontologyIri)
    && quad.predicate.value === OWL + "versionIRI"
  );
  const metadata = {
    id: source.id,
    name: source.name,
    label: labelQuad?.object.value || source.name,
    iri: ontologyIri,
    versionIri: versionQuad?.object.value || "",
    imports: quads
      .filter((quad) => quad.predicate.value === OWL + "imports" && quad.object.termType === "NamedNode")
      .map((quad) => quad.object.value),
    editable: Boolean(source.editable),
    imported: !source.editable,
  };
  metadata.statementCount = quads.length;
  metadata.imports = [...new Set(metadata.imports)];
  return metadata;
}

function loadAllStores() {
  state.stores = new Map();
  for (const record of [...state.project.modules, ...state.project.imports]) {
    parseRecord(record);
    const parsed = parseOntologyDocument(record.text, state.project.baseIRI);
    state.stores.set(record.id, new N3.Store(parsed.quads));
  }
  rebuildIndexes();
}

function rebuildIndexes() {
  const indexes = emptyIndexes();
  const aggregate = new Map();
  const sourceAssertions = [];
  for (const source of [...(state.project?.modules || []), ...(state.project?.imports || [])]) {
    const parsed = parseOntologyDocument(source.text, state.project?.baseIRI || "");
    if (!parsed.ok) continue;
    state.stores.set(source.id, new N3.Store(parsed.quads));
    indexes.ontologySources.set(source.id, ontologySourceMetadata(source, parsed.quads));
    for (const quad of parsed.quads) {
      const key = quadKey(quad);
      aggregate.set(key, { quad, source });
      sourceAssertions.push({ key, quad, source });
      addMap(indexes.outgoing, quad.subject.value, { ...quadToJSON(quad), sourceId: source.id });
      addMap(indexes.incoming, quad.object.value, { ...quadToJSON(quad), sourceId: source.id });
    }
  }
  for (const map of [indexes.outgoing, indexes.incoming]) dedupeQuadRows(map);
  state.aggregate = aggregate;

  for (const item of sourceAssertions) {
    const { key } = item;
    const { quad, source } = item;
    const subject = quad.subject;
    if (subject.termType !== "NamedNode") continue;
    const entity = ensureEntity(indexes, subject.value);
    if (!entity.quadKeys.has(key)) {
      entity.quadKeys.add(key);
      entity.quads.push({ key, quad, source });
    }
    entity.sources.add(source.id);
    if (!source.editable) entity.imported = true;
    if (quad.predicate.value === RDF_TYPE && quad.object.termType === "NamedNode") {
      entity.types.add(quad.object.value);
      if (!entity.typesBySource.has(source.id)) entity.typesBySource.set(source.id, new Set());
      entity.typesBySource.get(source.id).add(quad.object.value);
    }
    if ([RDFS_LABEL, SKOS_PREF_LABEL, SKOS_ALT_LABEL].includes(quad.predicate.value) && quad.object.termType === "Literal") {
      const label = termToJSON(quad.object);
      const labelKey = termKey(quad.object);
      if (!entity.labelKeys.has(labelKey)) {
        entity.labelKeys.add(labelKey);
        entity.labels.push(label);
      }
      indexes.labels.set(subject.value, entity.labels);
    }
    if (quad.predicate.value === SKOS_NOTATION && quad.object.termType === "Literal") {
      entity.notations ||= [];
      if (!entity.notations.some((value) => termKey(value) === termKey(termToJSON(quad.object)))) {
        entity.notations.push(termToJSON(quad.object));
      }
    }
    if (quad.predicate.value === SKOS_IN_SCHEME && quad.object.termType === "NamedNode") {
      if (!indexes.schemes.has(quad.object.value)) indexes.schemes.set(quad.object.value, new Set());
      indexes.schemes.get(quad.object.value).add(quad.subject.value);
    }
    if (quad.predicate.value === RDF_TYPE && quad.object.value === SKOS_CONCEPT) indexes.concepts.add(subject.value);
  }
  for (const [iri, entity] of indexes.entities) {
    if (!entity.labels.length) entity.label = localName(iri);
    else {
      const preferred = entity.labels.find((value) =>
        value.language === "en" && entity.quads.some((item) =>
          item.quad.subject.value === iri
          && item.quad.predicate.value === SKOS_PREF_LABEL
          && item.quad.object.termType === "Literal"
          && item.quad.object.value === value.value
        )
      ) || entity.labels.find((value) => !value.language || value.language === "en");
      entity.label = (preferred || entity.labels[0]).value;
    }
    entity.types = [...entity.types];
    buildEntitySearchIndex(entity);
    indexes.localNames.set(localName(iri), entity);
    indexes.sources.set(iri, [...entity.sources]);
    if (TYPE_KIND.has(entity.types[0]) || entity.types.some((type) => ENTITY_TYPES.TBox.concat(ENTITY_TYPES.ABox, ENTITY_TYPES.RBox, ENTITY_TYPES.Vocabulary).includes(type))) {
      continue;
    }
  }
  state.indexes = indexes;
  state.selectedOntology = null;
  if (state.selected && !indexes.entities.has(state.selected)) state.selected = null;
  updateSourceFilter();
}

function addMap(map, key, value) {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(value);
}

function dedupeQuadRows(map) {
  for (const [subject, rows] of map) {
    const grouped = new Map();
    for (const row of rows) {
      const key = quadKey(quadFromJSON(row));
      if (!grouped.has(key)) grouped.set(key, { ...row, sourceIds: new Set() });
      grouped.get(key).sourceIds.add(row.sourceId);
    }
    map.set(subject, [...grouped.values()].map((row) => ({
      ...row,
      sourceIds: [...row.sourceIds],
      sourceId: row.sourceIds.values().next().value || "",
    })));
  }
}

function ensureEntity(indexes, iri) {
  if (!indexes.entities.has(iri)) {
    indexes.entities.set(iri, {
      iri, label: localName(iri), labels: [], types: new Set(), quads: [],
      sources: new Set(), typesBySource: new Map(), imported: false,
      quadKeys: new Set(), labelKeys: new Set(),
    });
  }
  return indexes.entities.get(iri);
}

function updateSourceFilter() {
  const select = byId("source-filter");
  if (select) select.value = state.sourceFilter;
}

function blankNodePolicy(quads) {
  const structuralPredicates = new Set([
    RDF + "first", RDF + "rest", RDF_TYPE,
    OWL + "onProperty", OWL + "someValuesFrom", OWL + "allValuesFrom",
    OWL + "hasValue", OWL + "onClass", OWL + "onDataRange",
    OWL + "minCardinality", OWL + "maxCardinality", OWL + "cardinality",
    OWL + "minQualifiedCardinality", OWL + "maxQualifiedCardinality",
    OWL + "qualifiedCardinality", OWL + "intersectionOf", OWL + "unionOf",
    OWL + "complementOf", OWL + "propertyChainAxiom", OWL + "members",
  ]);
  const bySubject = new Map();
  const byObject = new Map();
  const blankSubjects = new Set();
  for (const quad of quads) {
    if (quad.subject.termType === "BlankNode") {
      blankSubjects.add(quad.subject.value);
      addMap(bySubject, quad.subject.value, quad);
    }
    if (quad.object.termType === "BlankNode") addMap(byObject, quad.object.value, quad);
  }
  const unsupported = [];
  for (const id of blankSubjects) {
    const rows = bySubject.get(id) || [];
    const types = rows.filter((quad) => quad.predicate.value === RDF_TYPE).map((quad) => quad.object.value);
    const predicates = rows.map((quad) => quad.predicate.value);
    const recognizedList = predicates.includes(RDF + "first") && predicates.includes(RDF + "rest");
    const recognizedRestriction = types.includes(OWL + "Restriction")
      && predicates.includes(OWL + "onProperty")
      && predicates.some((predicate) => predicate !== RDF_TYPE && predicate !== OWL + "onProperty");
    const recognizedExpression = predicates.some((predicate) => [
      OWL + "intersectionOf", OWL + "unionOf", OWL + "complementOf",
      OWL + "propertyChainAxiom", OWL + "AllDifferent", OWL + "members",
    ].includes(predicate));
    const allStructural = predicates.every((predicate) => structuralPredicates.has(predicate));
    if (!recognizedList && !recognizedRestriction && !recognizedExpression && !allStructural) {
      unsupported.push({
        id, rows, incoming: byObject.get(id) || [],
        reason: types.includes(OWL + "NamedIndividual") ? "Anonymous ABox individual" : "Unsupported blank-node graph pattern",
      });
    }
  }
  return { ok: unsupported.length === 0, unsupported, blankCount: blankSubjects.size };
}

/* ── IndexedDB and recovery ───────────────────────────────────────────────── */

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("app")) db.createObjectStore("app");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function idbGet(key) {
  return new Promise((resolve, reject) => {
    const request = state.db.transaction("app", "readonly").objectStore("app").get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function idbSet(key, value) {
  return new Promise((resolve, reject) => {
    const tx = state.db.transaction("app", "readwrite");
    tx.objectStore("app").put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function persistProject() {
  if (!state.project || !state.db) return;
  await idbSet("workspace", serializableProject());
  await idbSet("search-index", [...state.indexes.entities.values()].map((entity) => ({
    iri: entity.iri,
    label: entity.label,
    labels: entity.labels,
    types: entity.types,
    sources: [...entity.sources],
    imported: entity.imported,
  })));
  await idbSet("recent", [state.project.id, ...((await idbGet("recent")) || []).filter((id) => id !== state.project.id)].slice(0, 8));
  state.dirty = false;
  byId("save-state").textContent = "Saved locally";
}

async function restoreProject() {
  const stored = await idbGet("workspace");
  if (stored && stored.schemaVersion === SCHEMA_VERSION) {
    state.project = stored;
    return true;
  }
  return false;
}

/* ── Worker pipeline ─────────────────────────────────────────────────────── */

function initWorker() {
  if (typeof Worker === "undefined") return;
  try {
    state.worker = new Worker("src/worker.js");
  } catch (error) {
    console.warn("Web Worker unavailable", error);
  }
}

function workerTask(type, payload) {
  if (!state.worker) {
    if (type === "parse") return Promise.resolve(parseTurtle(payload.text, payload.baseIRI));
    return Promise.resolve({ ok: false, error: "Worker unavailable" });
  }
  return new Promise((resolve, reject) => {
    const id = uid();
    const onMessage = (event) => {
      if (event.data.id !== id) return;
      state.worker.removeEventListener("message", onMessage);
      resolve(event.data.result);
    };
    const onError = (error) => {
      state.worker.removeEventListener("message", onMessage);
      state.worker.removeEventListener("error", onError);
      if (type === "parse") {
        state.worker = null;
        console.warn("Worker failed; parsing in the UI thread.", error);
        resolve(parseTurtle(payload.text, payload.baseIRI));
      } else reject(error);
    };
    state.worker.addEventListener("message", onMessage);
    state.worker.addEventListener("error", onError, { once: true });
    state.worker.postMessage({ id, type, payload });
  });
}

/* ── Search and selection ────────────────────────────────────────────────── */

function visibleEntities() {
  const modeTypes = ENTITY_TYPES[state.mode] || [];
  return [...state.indexes.entities.values()]
    .filter((entity) => state.mode === "TBox"
      ? isClassEntity(entity)
      : entityTypesInSource(entity).some((type) => modeTypes.includes(type)))
    .filter((entity) => !state.selectedOntology || entity.sources.has(state.selectedOntology))
    .filter((entity) => state.sourceFilter === "all"
      || state.sourceFilter === "local" && !entity.imported
      || state.sourceFilter === "import" && entity.imported)
    .map((entity) => ({ entity, score: entitySearchScore(entity) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.entity.label.localeCompare(b.entity.label))
    .map((item) => item.entity);
}

const ONTOLOGY_REFERENCE_PREDICATES = new Set([
  RDF_TYPE, RDFS_SUBCLASS, RDFS_SUBPROP, RDFS_DOMAIN, RDFS_RANGE,
  OWL + "equivalentClass", OWL + "disjointWith", OWL + "equivalentProperty",
  OWL + "inverseOf", OWL + "imports",
  SKOS_BROADER, SKOS_NARROWER, SKOS_RELATED, SKOS_IN_SCHEME,
]);
const BUILT_IN_VOCABULARIES = [RDF, RDFS, OWL, XSD, SKOS, IAO_DEF];

function entityMatchesSearch(entity, query = state.search) {
  return entitySearchScore(entity, query) > 0;
}

function normalizeSearchText(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function buildEntitySearchIndex(entity) {
  const definitions = entity.quads
    .filter(({ quad }) => [SKOS_DEF, IAO_DEF].includes(quad.predicate.value)
      && quad.object.termType === "Literal")
    .map(({ quad }) => quad.object.value);
  const labels = [...new Set([
    entity.label,
    ...(entity.labels || []).map((label) => label.value),
    ...(entity.notations || []).map((notation) => notation.value),
  ])];
  const identifiers = [...new Set([curie(entity.iri), localName(entity.iri)])];
  const primary = [...new Set(labels.map(normalizeSearchText).filter(Boolean))];
  const alternate = [...new Set(identifiers.map(normalizeSearchText).filter(Boolean))];
  const definition = [...new Set(definitions.map(normalizeSearchText).filter(Boolean))];
  entity.searchIndex = {
    primary,
    alternate,
    fullIri: entity.iri.toLowerCase(),
    definition,
    primaryWords: [...new Set(primary.flatMap((value) => value.split(" ")))],
    acronyms: primary.map((value) => value.split(" ").map((word) => word[0] || "").join("")),
  };
  return entity.searchIndex;
}

function boundedDamerauDistance(left, right, limit) {
  if (left === right) return 0;
  if (Math.abs(left.length - right.length) > limit) return limit + 1;
  const previousPrevious = [];
  const previous = [0];
  for (let column = 1; column <= right.length; column += 1) previous.push(column);
  for (let row = 1; row <= left.length; row += 1) {
    const current = [row];
    let rowMinimum = row;
    for (let column = 1; column <= right.length; column += 1) {
      let value = Math.min(
        current[column - 1] + 1,
        previous[column] + 1,
        previous[column - 1] + (left[row - 1] === right[column - 1] ? 0 : 1)
      );
      if (row > 1 && column > 1
        && left[row - 1] === right[column - 2]
        && left[row - 2] === right[column - 1]) {
        value = Math.min(value, previousPrevious[column - 2] + 1);
      }
      current.push(value);
      rowMinimum = Math.min(rowMinimum, value);
    }
    if (rowMinimum > limit && left.length >= right.length) return limit + 1;
    previousPrevious.splice(0, previousPrevious.length, ...previous);
    previous.splice(0, previous.length, ...current);
  }
  return previous[right.length];
}

function textSearchScore(text, needle) {
  if (!needle) return 1;
  if (!text) return 0;
  if (text === needle) return 5000;
  if (text.startsWith(needle)) return 4000;
  const compactNeedle = needle.replaceAll(" ", "");
  const compactText = text.replaceAll(" ", "");
  if (compactText.startsWith(compactNeedle)) return 3900;
  if (text.includes(needle)) return 3500 - Math.min(100, text.indexOf(needle));
  const needleWords = needle.split(" ").filter(Boolean);
  const textWords = text.split(" ").filter(Boolean);
  let score = 0;
  let matchedWords = 0;
  for (const queryWord of needleWords) {
    let best = 0;
    for (const candidateWord of textWords) {
      if (candidateWord === queryWord) best = Math.max(best, 180);
      else if (candidateWord.startsWith(queryWord)) best = Math.max(best, 160);
      else if (queryWord.length >= 3 && candidateWord.startsWith(queryWord.slice(0, Math.max(3, queryWord.length - 1)))) {
        best = Math.max(best, 120);
      } else if (queryWord.length >= 3) {
        const limit = queryWord.length >= 9 ? 2 : 1;
        const distance = boundedDamerauDistance(queryWord, candidateWord, limit);
        if (distance <= limit) best = Math.max(best, 100 - distance * 20);
      }
    }
    if (!best) return 0;
    score += best;
    matchedWords += 1;
  }
  return matchedWords === needleWords.length ? 400 + score : 0;
}

function entitySearchScore(entity, query = state.search) {
  const needle = normalizeSearchText(query);
  if (!needle) return 1;
  const cacheKey = `${needle}|${state.searchDefinitions ? 1 : 0}`;
  if (entity.searchScoreCache?.key === cacheKey) return entity.searchScoreCache.value;
  const index = entity.searchIndex || buildEntitySearchIndex(entity);
  let best = 0;
  for (const text of index.primary) {
    const score = textSearchScore(text, needle);
    if (score > 0) best = Math.max(best, score + 80);
  }
  for (const text of index.alternate) best = Math.max(best, textSearchScore(text, needle));
  const rawQuery = String(query || "").trim().toLowerCase();
  if ((rawQuery.includes(":") || rawQuery.includes("/")) && index.fullIri.includes(rawQuery)) {
    best = Math.max(best, 850);
  }
  const compactNeedle = needle.replaceAll(" ", "");
  for (const acronym of index.acronyms) {
    if (acronym === compactNeedle) best = Math.max(best, 2500);
    else if (acronym.startsWith(compactNeedle)) best = Math.max(best, 2200);
  }
  if (state.searchDefinitions) {
    for (const text of index.definition) {
      const score = textSearchScore(text, needle);
      if (score > 0) best = Math.max(best, score - 100);
    }
  }
  entity.searchScoreCache = { key: cacheKey, value: best };
  return best;
}

function reconcileSelectionSearch() {
  if (!state.search || !state.selected) return false;
  const entity = state.indexes.entities.get(state.selected);
  if (!entity || entitySearchScore(entity, state.search) > 0) return false;
  state.search = "";
  if (byId("search")) byId("search").value = "";
  return true;
}

function ontologySourceModels() {
  const models = [...(state.indexes.ontologySources?.values() || [])].map((source) => {
    const entities = [...state.indexes.entities.values()].filter((entity) => entity.sources.has(source.id));
    const counts = {
      classes: entities.filter((entity) => entityTypesInSource(entity, source.id).includes(OWL + "Class")).length,
      objectProperties: entities.filter((entity) => entityTypesInSource(entity, source.id).includes(OWL + "ObjectProperty")).length,
      datatypeProperties: entities.filter((entity) => entityTypesInSource(entity, source.id).includes(OWL + "DatatypeProperty")).length,
      annotationProperties: entities.filter((entity) => entityTypesInSource(entity, source.id).includes(OWL + "AnnotationProperty")).length,
      individuals: entities.filter((entity) => entityTypesInSource(entity, source.id).includes(OWL + "NamedIndividual")).length,
      concepts: entities.filter((entity) => entityTypesInSource(entity, source.id).includes(SKOS_CONCEPT)).length,
      conceptSchemes: entities.filter((entity) => entityTypesInSource(entity, source.id).includes(SKOS_SCHEME)).length,
    };
    const contentCount = Object.values(counts).reduce((sum, count) => sum + count, 0);
    const role = counts.concepts && counts.classes === 0
      ? { id: "value-vocabulary", label: "Value vocabulary" }
      : !contentCount && source.imports.length
        ? { id: "ontology-stub", label: "Ontology stub" }
        : !contentCount
          ? { id: "metadata-only", label: "Metadata only" }
          : { id: source.imported ? "imported-ontology" : "content-module", label: source.imported ? "Imported ontology" : "Content module" };
    return {
      ...source,
      entities,
      ...counts,
      contentCount,
      role,
      connections: 0,
      unresolved: [],
      matchedEntities: [],
    };
  });
  const byId = new Map(models.map((model) => [model.id, model]));
  const byIri = new Map(models.flatMap((model) =>
    [model.iri, model.versionIri, sourceById(model.id)?.url].filter(Boolean).map((iri) => [iri, model.id])
  ));
  const links = new Map();
  const addLink = (sourceId, targetId, relation, raw) => {
    if (!sourceId || !targetId || sourceId === targetId || !byId.has(sourceId) || !byId.has(targetId)) return;
    const key = `${sourceId}|${targetId}`;
    if (!links.has(key)) links.set(key, { sourceId, targetId, count: 0, relations: new Set(), evidence: new Map() });
    const link = links.get(key);
    link.count += 1;
    link.relations.add(relation);
    if (!link.evidence.has(raw.predicate.value)) {
      link.evidence.set(raw.predicate.value, { predicate: raw.predicate.value, relation, count: 0, assertions: [] });
    }
    const evidence = link.evidence.get(raw.predicate.value);
    evidence.count += 1;
    if (evidence.assertions.length < 12) {
      evidence.assertions.push({
        subject: raw.subject.value,
        predicate: raw.predicate.value,
        object: raw.object.value,
        sourceId,
      });
    }
  };
  const unresolved = [];
  for (const rows of state.indexes.outgoing.values()) {
    for (const raw of rows) {
      if (!ONTOLOGY_REFERENCE_PREDICATES.has(raw.predicate.value) || raw.object.termType !== "NamedNode") continue;
      if (raw.predicate.value === OWL + "imports") {
        const importedId = byIri.get(raw.object.value);
        if (importedId) {
          for (const sourceId of raw.sourceIds || [raw.sourceId]) addLink(sourceId, importedId, "imports", raw);
        } else {
          for (const sourceId of raw.sourceIds || [raw.sourceId]) {
            const item = { sourceId, targetIri: raw.object.value, reason: "OWL import is not loaded", kind: "unresolved-import" };
            unresolved.push(item);
            byId.get(sourceId)?.unresolved.push(item);
          }
        }
        continue;
      }
      for (const sourceId of raw.sourceIds || [raw.sourceId]) {
        const targetIds = state.indexes.sources.get(raw.object.value) || [];
        for (const targetId of targetIds) {
          addLink(sourceId, targetId, predicateName(raw.predicate.value), raw);
        }
        if (!targetIds.length
          && !state.indexes.entities.has(raw.object.value)
          && !BUILT_IN_VOCABULARIES.some((base) => raw.object.value.startsWith(base))) {
          const item = { sourceId, targetIri: raw.object.value, reason: "External dependency not loaded", kind: "external-reference" };
          unresolved.push(item);
          byId.get(sourceId)?.unresolved.push(item);
        }
      }
    }
  }
  for (const link of links.values()) {
    byId.get(link.sourceId).connections += 1;
    byId.get(link.targetId).connections += 1;
  }
  return {
    models,
    links: [...links.values()].map((link) => ({
      ...link,
      relations: [...link.relations].sort(),
      evidence: [...link.evidence.values()].sort((a, b) => a.relation.localeCompare(b.relation)),
    })),
    unresolved: [...new Map(unresolved.map((item) => [`${item.sourceId}|${item.targetIri}`, item])).values()],
  };
}

function visibleOntologies(query = state.search) {
  const needle = normalizeSearchText(query);
  const { models, links, unresolved } = ontologySourceModels();
  const visible = models.map((model) => {
    const matchedEntities = needle
      ? model.entities
        .map((entity) => ({ entity, score: entitySearchScore(entity, query) }))
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score || a.entity.label.localeCompare(b.entity.label))
        .map((item) => item.entity)
      : [];
    const ownMatch = !needle
      || Math.max(
        textSearchScore(normalizeSearchText(model.label), needle),
        textSearchScore(normalizeSearchText(model.name), needle),
        textSearchScore(normalizeSearchText(model.iri), needle),
        textSearchScore(normalizeSearchText(model.versionIri), needle)
      ) > 0;
    return {
      ...model,
      matchedEntities,
      matchesSearch: ownMatch || matchedEntities.length > 0,
    };
  }).filter((model) => model.matchesSearch)
    .sort((a, b) => b.classes - a.classes || a.label.localeCompare(b.label));
  const ids = new Set(visible.map((model) => model.id));
  return {
    models: visible,
    links: links.filter((link) => ids.has(link.sourceId) && ids.has(link.targetId)),
    unresolved: unresolved.filter((item) => ids.has(item.sourceId)),
  };
}

function vocabularyEntities(sourceId = state.selectedOntology, query = state.search) {
  const allEntities = [...state.indexes.entities.values()]
    .filter((entity) => !sourceId || entity.sources.has(sourceId))
    .filter((entity) => entityTypesInSource(entity, sourceId).some((type) => ENTITY_TYPES.Vocabulary.includes(type)));
  const entities = allEntities
    .filter((entity) => entityMatchesSearch(entity, query))
    .sort((a, b) => {
      const left = Number(a.types.includes(SKOS_SCHEME));
      const right = Number(b.types.includes(SKOS_SCHEME));
      return right - left || a.label.localeCompare(b.label);
    });
  const rows = entities.slice(0, state.listLimit);
  if (state.selected && !rows.some((entity) => entity.iri === state.selected)) {
    const selected = allEntities.find((entity) => entity.iri === state.selected);
    if (selected) rows.push(selected);
  }
  return {
    concepts: entities.filter((entity) => entity.types.includes(SKOS_CONCEPT)).length,
    schemes: entities.filter((entity) => entity.types.includes(SKOS_SCHEME)).length,
    rows,
    total: entities.length,
    truncated: Math.max(0, entities.length - rows.length),
  };
}

function ontologyDefaultMode(sourceModel) {
  if (sourceModel?.classes) return "TBox";
  if (sourceModel?.concepts || sourceModel?.conceptSchemes) return "Vocabulary";
  if (sourceModel?.individuals) return "ABox";
  if (sourceModel?.objectProperties || sourceModel?.datatypeProperties || sourceModel?.annotationProperties) return "RBox";
  return "TBox";
}

function selectOntology(sourceId) {
  const source = sourceById(sourceId);
  if (!source) {
    showToast("The ontology source is not present in the loaded workspace.", "error");
    return;
  }
  state.selectedOntology = null;
  state.selected = null;
  state.workbenchTab = "overview";
  state.treeExpanded.clear();
  state.treeCollapsed.clear();
  const sourceModel = ontologySourceModels().models.find((model) => model.id === sourceId);
  state.mode = ontologyDefaultMode(sourceModel);
  state.layoutManual = false;
  if (sourceModel && (sourceModel.classes > 64 || (sourceModel.concepts + sourceModel.conceptSchemes) > 24)) state.layout = "list";
  state.sourceFilter = "all";
  activateEditableSource(source);
  state.graph = null;
  state.graphExpanded = false;
  state.listLimit = 300;
  if (window.matchMedia?.("(max-width:760px)").matches) state.mobileRegion = "canvas";
  byId("details")?.classList.remove("closed");
  render();
  syncNavigationUrl();
}

function showOntologyOverview() {
  state.selectedOntology = null;
  state.selected = null;
  state.workbenchTab = "overview";
  state.treeExpanded.clear();
  state.treeCollapsed.clear();
  state.search = "";
  state.graph = null;
  state.listLimit = 300;
  state.layoutManual = false;
  state.mobileRegion = "browse";
  if (byId("search")) byId("search").value = "";
  render();
  syncNavigationUrl();
}

function navigationUrl() {
  if (!window.location) return "";
  const url = new URL(window.location.href || "http://localhost/");
  url.searchParams.delete("ontology");
  const values = {
    workspace: state.project?.id || "",
    entity: state.selected || "",
    view: state.mode,
    layout: state.layout,
    q: state.search,
    region: state.mobileRegion,
  };
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, String(value));
    else url.searchParams.delete(key);
  }
  return url.toString();
}

function navigationHistoryState() {
  return {
    ontologyStudio: true,
    navigatorScroll: byId("entity-list")?.scrollTop || 0,
    canvasScroll: byId("canvas")?.scrollTop || 0,
  };
}

function syncNavigationUrl(replace = false) {
  if (!state.navigationReady || !window.history || !window.location) return;
  const url = navigationUrl();
  if (!url) return;
  try {
    if (replace) {
      window.history.replaceState(navigationHistoryState(), "", url);
    } else {
      window.history.replaceState(navigationHistoryState(), "", window.location.href);
      window.history.pushState(navigationHistoryState(), "", url);
    }
  } catch (error) {
    console.warn("Could not update workspace navigation URL.", error);
  }
}

function applyNavigationUrl(historyState = null) {
  if (!state.project || !window.location) return;
  const params = new URL(window.location.href || "http://localhost/").searchParams;
  const workspaceId = params.get("workspace");
  if (workspaceId && workspaceId !== state.project.id) {
    setBanner("This link names a different local workspace. The current IndexedDB workspace is still open; open the matching workspace ZIP or cloud copy before using the link.", "warn");
  }
  const entityIri = params.get("entity");
  state.selectedOntology = null;
  state.selected = entityIri && state.indexes.entities.has(entityIri) ? entityIri : null;
  const requestedMode = params.get("view");
  if (["TBox", "ABox", "RBox", "Vocabulary"].includes(requestedMode)) state.mode = requestedMode;
  else if (state.selected) {
    const kind = entityKindInSource(state.indexes.entities.get(state.selected));
    state.mode = ["concept", "conceptScheme"].includes(kind)
      ? "Vocabulary"
      : kind === "individual" ? "ABox"
        : ["objectProperty", "datatypeProperty", "annotationProperty"].includes(kind) ? "RBox" : "TBox";
  }
  state.layout = "list";
  state.layoutManual = true;
  state.search = params.get("q") || "";
  reconcileSelectionSearch();
  expandSelectionPath();
  const requestedRegion = params.get("region");
  state.mobileRegion = requestedRegion === "details"
    ? "canvas"
    : ["browse", "canvas"].includes(requestedRegion)
      ? requestedRegion
      : state.selected ? "canvas" : "browse";
  if (byId("search")) byId("search").value = state.search;
  render();
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => {
    if (byId("entity-list")) byId("entity-list").scrollTop = historyState?.navigatorScroll || 0;
    if (byId("canvas")) byId("canvas").scrollTop = historyState?.canvasScroll || 0;
  });
}

function setMobileRegion(region) {
  if (region === "details") region = "canvas";
  if (!["browse", "canvas"].includes(region)) return;
  state.mobileRegion = region;
  renderMobileRegion();
  syncNavigationUrl(true);
}

function renderMobileRegion() {
  if (document.body?.dataset) document.body.dataset.mobileRegion = state.mobileRegion;
  document.querySelectorAll(".mobile-regions [data-mobile-region]").forEach((button) => {
    const active = button.dataset.mobileRegion === state.mobileRegion;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function ontologyHierarchy(sourceId = state.selectedOntology, query = state.search) {
  if (!sourceId) return { nodes: [], edges: [], classCount: 0, matchCount: 0, nodeTotal: 0, truncated: 0 };
  const localClasses = [...state.indexes.entities.values()]
    .filter((entity) => entityTypesInSource(entity, sourceId).includes(OWL + "Class") && entity.sources.has(sourceId));
  const localByIri = new Map(localClasses.map((entity) => [entity.iri, entity]));
  const matched = new Set(localClasses.filter((entity) => entityMatchesSearch(entity, query)).map((entity) => entity.iri));
  const included = new Set(query ? matched : localByIri.keys());
  if (query) {
    const queue = [...matched];
    while (queue.length) {
      const iri = queue.shift();
      for (const parent of outgoingValues(iri, RDFS_SUBCLASS)) {
        if (parent.termType !== "NamedNode" || !localByIri.has(parent.value) || included.has(parent.value)) continue;
        included.add(parent.value);
        queue.push(parent.value);
      }
    }
  }
  const entitiesByIri = new Map(localByIri);
  for (const iri of [...included]) {
    const entity = entitiesByIri.get(iri);
    if (!entity) continue;
    for (const related of outgoingValues(iri, RDFS_SUBCLASS).concat(incomingValues(iri, RDFS_SUBCLASS))) {
      if (related.termType !== "NamedNode") continue;
      const relatedEntity = state.indexes.entities.get(related.value);
      if (!relatedEntity?.types.includes(OWL + "Class") || relatedEntity.sources.has(sourceId)) continue;
      entitiesByIri.set(related.value, relatedEntity);
      included.add(related.value);
    }
  }
  const edges = [];
  for (const entity of entitiesByIri.values()) {
    if (!included.has(entity.iri)) continue;
    for (const parent of outgoingValues(entity.iri, RDFS_SUBCLASS)) {
      if (parent.termType === "NamedNode" && included.has(parent.value)) {
        edges.push({
          child: entity.iri,
          parent: parent.value,
          predicate: RDFS_SUBCLASS,
          relation: "subClassOf",
        });
      }
    }
  }
  const parentsByChild = new Map();
  for (const edge of edges) {
    if (!parentsByChild.has(edge.child)) parentsByChild.set(edge.child, []);
    parentsByChild.get(edge.child).push(edge.parent);
  }
  const depthCache = new Map();
  const depthOf = (iri, visiting = new Set()) => {
    if (depthCache.has(iri)) return depthCache.get(iri);
    if (visiting.has(iri)) return 0;
    const next = new Set(visiting).add(iri);
    const depth = Math.max(0, ...(parentsByChild.get(iri) || []).map((parent) => depthOf(parent, next) + 1));
    depthCache.set(iri, depth);
    return depth;
  };
  const nodes = [...included].map((iri) => {
    const entity = entitiesByIri.get(iri);
    const external = !entity.sources.has(sourceId);
    const externalRelations = outgoingValues(iri, RDFS_SUBCLASS)
      .concat(incomingValues(iri, RDFS_SUBCLASS))
      .filter((term) => term.termType === "NamedNode"
        && state.indexes.entities.get(term.value)?.sources
        && [...state.indexes.entities.get(term.value).sources].some((id) => id !== sourceId))
      .length;
    return {
      iri,
      label: entity.label,
      entity,
      depth: depthOf(iri),
      isMatch: matched.has(iri),
      external,
      externalRelations,
    };
  }).sort((a, b) => a.depth - b.depth || a.label.localeCompare(b.label));
  const limit = state.graphExpanded ? nodes.length : state.listLimit;
  const visible = nodes.slice(0, limit);
  if (state.selected && nodes.some((node) => node.iri === state.selected) && !visible.some((node) => node.iri === state.selected)) {
    visible.push(nodes.find((node) => node.iri === state.selected));
  }
  const visibleIds = new Set(visible.map((node) => node.iri));
  return {
    nodes: visible,
    edges: edges.filter((edge) => visibleIds.has(edge.child) && visibleIds.has(edge.parent)),
    classCount: localClasses.length,
    matchCount: matched.size,
    externalCount: visible.filter((node) => node.external).length,
    nodeTotal: nodes.length,
    truncated: Math.max(0, nodes.length - visible.length),
  };
}

function expandSelectionPath() {
  const entity = state.indexes.entities.get(state.selected);
  if (!entity) return;
  state.treeCollapsed.delete(treeKey(OWL + "Thing"));
  const kind = entityKindInSource(entity);
  if (kind === "individual") {
    for (const type of entityTypesInSource(entity).filter((value) => value !== OWL + "NamedIndividual")) {
      const key = treeKey(type);
      state.treeExpanded.add(key);
      state.treeCollapsed.delete(key);
    }
    return;
  }
  if (kind !== "class") return;
  const queue = [entity.iri];
  const seen = new Set();
  while (queue.length) {
    const child = queue.shift();
    if (seen.has(child)) continue;
    seen.add(child);
    for (const parent of outgoingValues(child, RDFS_SUBCLASS)) {
      if (parent.termType !== "NamedNode") continue;
      const key = treeKey(parent.value);
      state.treeExpanded.add(key);
      state.treeCollapsed.delete(key);
      queue.push(parent.value);
    }
  }
}

function selectEntity(iri) {
  const entity = state.indexes.entities.get(iri);
  if (!entity) {
    showToast("The entity is not present in the loaded workspace.", "error");
    return;
  }
  state.selectedOntology = null;
  const kind = entityKindInSource(entity);
  state.mode = ["concept", "conceptScheme"].includes(kind)
    ? "Vocabulary"
    : kind === "individual"
    ? "ABox"
    : ["objectProperty", "datatypeProperty", "annotationProperty"].includes(kind)
      ? "RBox"
      : "TBox";
  state.selected = iri;
  reconcileSelectionSearch();
  state.workbenchTab = "overview";
  state.graphExpanded = false;
  state.graph = null;
  expandSelectionPath();
  if (window.matchMedia?.("(max-width:760px)").matches) state.mobileRegion = "canvas";
  syncNavigationUrl();
  localStorage.setItem("ontology-studio:last-selection", iri);
  rememberRecent(iri);
  byId("details")?.classList.remove("closed");
  render();
}

function activateEditableSource(source) {
  if (!source?.editable || state.project.activeModule === source.id) return;
  state.project.activeModule = source.id;
  setDirty();
}

function directQuads(iri) {
  const out = [...(state.indexes.outgoing.get(iri) || [])];
  const incoming = [...(state.indexes.incoming.get(iri) || [])];
  return { out, incoming };
}

function outgoingValues(iri, predicate) {
  return (state.indexes.outgoing.get(iri) || [])
    .filter((row) => row.predicate.value === predicate)
    .map((row) => termFromJSON(row.object));
}

function incomingValues(iri, predicate) {
  return (state.indexes.incoming.get(iri) || [])
    .filter((row) => row.predicate.value === predicate)
    .map((row) => termFromJSON(row.subject));
}

function relationRowsFor(iri) {
  const rows = [];
  const add = (relation, subject, predicate, object, direction = "out", sourceId = "") => {
    if (subject?.termType === "BlankNode" || object?.termType === "BlankNode") return;
    rows.push({ relation, subject, predicate, object, direction, sourceId });
  };
  for (const raw of state.indexes.outgoing.get(iri) || []) {
    const quad = quadFromJSON(raw);
    add(predicateName(quad.predicate.value), quad.subject, quad.predicate, quad.object, "out", raw.sourceId);
  }
  for (const raw of state.indexes.incoming.get(iri) || []) {
    const quad = quadFromJSON(raw);
    if (quad.subject.value === iri) continue;
    add(predicateName(quad.predicate.value), quad.subject, quad.predicate, quad.object, "in", raw.sourceId);
  }
  return rows.sort((a, b) => a.relation.localeCompare(b.relation));
}

function predicateName(predicate) {
  const standardName = ({
    [RDF_TYPE]: "type",
    [RDFS_SUBCLASS]: "subClassOf",
    [RDFS_SUBPROP]: "subPropertyOf",
    [RDFS_LABEL]: "label",
    [RDFS_COMMENT]: "comment",
    [RDFS_DOMAIN]: "domain",
    [RDFS_RANGE]: "range",
    [OWL + "equivalentClass"]: "equivalentClass",
    [OWL + "disjointWith"]: "disjointWith",
    [OWL + "inverseOf"]: "inverseOf",
    [OWL + "equivalentProperty"]: "equivalentProperty",
    [OWL + "sameAs"]: "sameAs",
    [OWL + "differentFrom"]: "differentFrom",
    [OWL + "propertyChainAxiom"]: "propertyChainAxiom",
  })[predicate];
  if (standardName) return standardName;
  const declaredLabel = state.indexes.entities.get(predicate)?.label;
  return declaredLabel || curie(predicate);
}

function semanticRelations(iri) {
  const rows = relationRowsFor(iri).filter((row) => {
    if ([RDFS_LABEL, RDFS_COMMENT, IAO_DEF, SKOS_DEF, RDF_TYPE].includes(row.predicate.value)) return false;
    return row.subject.termType === "NamedNode" || row.object.termType === "NamedNode";
  });
  for (const raw of state.indexes.outgoing.get(iri) || []) {
    const quad = quadFromJSON(raw);
    if ([RDFS_SUBCLASS, OWL + "equivalentClass"].includes(quad.predicate.value) && quad.object.termType === "BlankNode") {
      const description = describeBlankExpression(quad.object.value);
      if (description) rows.push({
        relation: quad.predicate.value === RDFS_SUBCLASS ? "restriction" : "equivalent expression",
        subject: quad.subject,
        predicate: quad.predicate,
        object: { termType: "Literal", value: description, toString: () => description },
        direction: "out",
      });
    }
  }
  return rows;
}

function describeBlankExpression(blankId) {
  const rows = state.indexes.outgoing.get(blankId) || [];
  const values = Object.fromEntries(rows.map((row) => [row.predicate.value, termFromJSON(row.object)]));
  const types = rows.filter((row) => row.predicate.value === RDF_TYPE).map((row) => row.object.value);
  if (types.includes(OWL + "Restriction")) {
    const property = termLabel(values[OWL + "onProperty"]);
    const quantifier = [
      [OWL + "someValuesFrom", "some"],
      [OWL + "allValuesFrom", "only"],
      [OWL + "hasValue", "value"],
      [OWL + "minQualifiedCardinality", "min"],
      [OWL + "maxQualifiedCardinality", "max"],
      [OWL + "qualifiedCardinality", "exactly"],
      [OWL + "minCardinality", "min"],
      [OWL + "maxCardinality", "max"],
      [OWL + "cardinality", "exactly"],
    ].find(([predicate]) => values[predicate]);
    if (!quantifier) return "";
    const filler = values[quantifier[0]];
    const suffix = filler.termType === "Literal" ? filler.value : termLabel(filler);
    return `${property} ${quantifier[1]} ${suffix}`;
  }
  if (values[OWL + "intersectionOf"]) return `intersection(${renderRdfList(values[OWL + "intersectionOf"].value).join(", ")})`;
  if (values[OWL + "unionOf"]) return `union(${renderRdfList(values[OWL + "unionOf"].value).join(", ")})`;
  if (values[OWL + "complementOf"]) return `not ${termLabel(values[OWL + "complementOf"])}`;
  return "";
}

function renderRdfList(head) {
  const result = [];
  let cursor = head;
  const seen = new Set();
  while (cursor && cursor !== RDF + "nil" && !seen.has(cursor)) {
    seen.add(cursor);
    const rows = state.indexes.outgoing.get(cursor) || [];
    const first = rows.find((row) => row.predicate.value === RDF + "first");
    const rest = rows.find((row) => row.predicate.value === RDF + "rest");
    if (!first) break;
    result.push(termLabel(termFromJSON(first.object)));
    cursor = rest?.object.value;
  }
  return result;
}

/* ── RDF mutation ─────────────────────────────────────────────────────────── */

async function replaceModuleText(module, text) {
  const parsed = parseTurtle(text, state.project.baseIRI);
  if (!parsed.ok) throw new Error(parsed.error);
  const policy = blankNodePolicy(parsed.quads);
  if (!policy.ok) throw new Error(policy.unsupported[0].reason);
  module.text = text;
  module.prefixes = { ...state.project.prefixes, ...parsed.prefixes };
}

function getLocalQuads(module = activeModule()) {
  const parsed = parseTurtle(module.text, state.project.baseIRI);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.quads;
}

async function commitQuads(module, quads, label) {
  const text = await serializeTurtle(quads, module.prefixes, state.project.baseIRI);
  applyMutation(label, () => {
    module.text = text;
    module.prefixes = { ...state.project.prefixes, ...module.prefixes };
  });
}

function addQuadRows(quads, rows) {
  const { namedNode, literal, quad, blankNode } = N3.DataFactory;
  const q = (subject, predicate, object) => quad(
    typeof subject === "string" && subject.startsWith("_:") ? blankNode(subject.slice(2)) : namedNode(subject),
    namedNode(predicate),
    object.termType ? object : namedNode(object)
  );
  for (const [subject, predicate, object] of rows) {
    quads.push(q(subject, predicate, object));
  }
}

function removeMatchingQuads(quads, subject, predicate) {
  return quads.filter((quad) => !(quad.subject.value === subject && (!predicate || quad.predicate.value === predicate)));
}

function nextIri() {
  const allocation = state.project.allocation;
  while (true) {
    const value = String(allocation.next).padStart(allocation.padding, "0");
    allocation.next += 1;
    const local = allocation.pattern.replace("{n}", value);
    const iri = state.project.baseIRI + local;
    if (!state.indexes.entities.has(iri)) {
      allocation.reserved[iri] = new Date().toISOString();
      return iri;
    }
  }
}

async function addEntity({ kind, label, iri, definition = "" }) {
  if (!label.trim()) throw new Error("A human-readable label is required.");
  const type = ({
    class: OWL + "Class",
    individual: OWL + "NamedIndividual",
    objectProperty: OWL + "ObjectProperty",
    datatypeProperty: OWL + "DatatypeProperty",
    annotationProperty: OWL + "AnnotationProperty",
  })[kind];
  const value = iri || nextIri();
  if (!/^https?:\/\//.test(value)) throw new Error("Entity IRI must be absolute HTTP(S).");
  if (state.indexes.entities.has(value)) throw new Error("That IRI already exists in the workspace.");
  const module = activeModule();
  const quads = getLocalQuads(module);
  quads.push(N3.DataFactory.quad(
    N3.DataFactory.namedNode(value), N3.DataFactory.namedNode(RDF_TYPE), N3.DataFactory.namedNode(type)
  ));
  quads.push(N3.DataFactory.quad(
    N3.DataFactory.namedNode(value), N3.DataFactory.namedNode(RDFS_LABEL), N3.DataFactory.literal(label, "en")
  ));
  if (definition) {
    quads.push(N3.DataFactory.quad(
      N3.DataFactory.namedNode(value), N3.DataFactory.namedNode(IAO_DEF), N3.DataFactory.literal(definition, "en")
    ));
  }
  await commitQuads(module, quads, `add ${label}`);
  selectEntity(value);
}

async function addNamedRelation(subject, predicate, object, label) {
  const module = activeModule();
  const quads = getLocalQuads(module);
  const quad = N3.DataFactory.quad(
    N3.DataFactory.namedNode(subject),
    N3.DataFactory.namedNode(predicate),
    N3.DataFactory.namedNode(object)
  );
  if (quads.some((item) => quadKey(item) === quadKey(quad))) {
    showToast("That asserted relationship already exists.");
    return;
  }
  quads.push(quad);
  await commitQuads(module, quads, label);
}

async function removeRelation(subject, predicate, object) {
  const module = activeModule();
  const quads = getLocalQuads(module);
  const filtered = quads.filter((quad) => !(
    quad.subject.value === subject
    && quad.predicate.value === predicate
    && (!object || quad.object.value === object)
  ));
  await commitQuads(module, filtered, `remove ${predicateName(predicate)}`);
}

async function addRestriction(subject, property, operator, filler, cardinality = null) {
  const module = activeModule();
  const quads = getLocalQuads(module);
  const restriction = makeBlank();
  const fill = filler && /^https?:/.test(filler)
    ? N3.DataFactory.namedNode(filler)
    : N3.DataFactory.literal(filler || "");
  const { namedNode: n, literal: l, quad: q } = N3.DataFactory;
  const rows = [
    q(restriction, n(RDF_TYPE), n(OWL + "Restriction")),
    q(restriction, n(OWL + "onProperty"), n(property)),
  ];
  const predicate = ({
    some: OWL + "someValuesFrom",
    only: OWL + "allValuesFrom",
    value: OWL + "hasValue",
    min: OWL + "minQualifiedCardinality",
    max: OWL + "maxQualifiedCardinality",
    exactly: OWL + "qualifiedCardinality",
  })[operator];
  if (!predicate) throw new Error("Unsupported restriction operator.");
  rows.push(q(restriction, n(predicate), ["min", "max", "exactly"].includes(operator) ? l(String(cardinality), n(XSD + "nonNegativeInteger")) : fill));
  if (["min", "max", "exactly"].includes(operator)) rows.push(q(restriction, n(OWL + "onClass"), fill));
  quads.push(...rows);
  quads.push(q(n(subject), n(RDFS_SUBCLASS), restriction));
  await commitQuads(module, quads, `add ${operator} restriction`);
}

async function addPropertyChain(superProperty, propertyIris) {
  if (propertyIris.length < 2) throw new Error("A property chain requires at least two properties.");
  const module = activeModule();
  const quads = getLocalQuads(module);
  const { namedNode: n, quad: q } = N3.DataFactory;
  let head = n(RDF + "nil");
  for (let index = propertyIris.length - 1; index >= 0; index -= 1) {
    const node = makeBlank();
    quads.push(q(node, n(RDF + "first"), n(propertyIris[index])));
    quads.push(q(node, n(RDF + "rest"), head));
    head = node;
  }
  quads.push(q(n(superProperty), n(OWL + "propertyChainAxiom"), head));
  await commitQuads(module, quads, "add property chain");
}

async function setPropertyCharacteristic(property, characteristic, enabled) {
  const module = activeModule();
  let quads = getLocalQuads(module);
  quads = quads.filter((quad) => !(quad.subject.value === property
    && quad.predicate.value === RDF_TYPE
    && quad.object.value === characteristic));
  if (enabled) quads.push(N3.DataFactory.quad(
    N3.DataFactory.namedNode(property), N3.DataFactory.namedNode(RDF_TYPE), N3.DataFactory.namedNode(characteristic)
  ));
  await commitQuads(module, quads, `${enabled ? "add" : "remove"} ${localName(characteristic)}`);
}

async function setEntityAnnotation(subject, predicate, value, language = "en", replaces = "") {
  const module = activeModule();
  const quads = getLocalQuads(module);
  // Labels are single-valued here. Other annotations replace only the value being edited, so
  // sibling values (another language, a second definition) are never dropped silently.
  for (let index = quads.length - 1; index >= 0; index -= 1) {
    const quad = quads[index];
    if (quad.subject.value !== subject || quad.predicate.value !== predicate) continue;
    if (predicate === RDFS_LABEL || (replaces && quad.object.termType === "Literal" && quad.object.value === replaces)) quads.splice(index, 1);
  }
  quads.push(N3.DataFactory.quad(
    N3.DataFactory.namedNode(subject),
    N3.DataFactory.namedNode(predicate),
    N3.DataFactory.literal(value, language || undefined)
  ));
  await commitQuads(module, quads, `edit ${predicateName(predicate)}`);
}

async function setDatatypeFact(subject, property, value, datatype) {
  const module = activeModule();
  const quads = getLocalQuads(module);
  quads.push(N3.DataFactory.quad(
    N3.DataFactory.namedNode(subject),
    N3.DataFactory.namedNode(property),
    datatype && datatype !== XSD + "string"
      ? N3.DataFactory.literal(value, N3.DataFactory.namedNode(datatype))
      : N3.DataFactory.literal(value)
  ));
  await commitQuads(module, quads, "add datatype fact");
}

async function deprecateEntity(subject, replacement = "") {
  const module = activeModule();
  let quads = getLocalQuads(module);
  const deprecated = N3.DataFactory.literal(true);
  const exists = quads.some((quad) => quad.subject.value === subject && quad.predicate.value === OWL + "deprecated");
  if (!exists) quads.push(N3.DataFactory.quad(N3.DataFactory.namedNode(subject), N3.DataFactory.namedNode(OWL + "deprecated"), deprecated));
  if (replacement) quads.push(N3.DataFactory.quad(
    N3.DataFactory.namedNode(subject),
    N3.DataFactory.namedNode(IAO_DEF.replace("0000115", "0100001")),
    N3.DataFactory.namedNode(replacement)
  ));
  await commitQuads(module, quads, "deprecate entity");
}

async function rewriteEntityIri(oldIri, newIri) {
  if (!/^https?:\/\//.test(newIri)) throw new Error("Replacement IRI must be absolute HTTP(S).");
  if (state.indexes.entities.has(newIri)) throw new Error("The replacement IRI already exists.");
  const serializations = [];
  for (const module of state.project.modules) {
    const parsed = parseTurtle(module.text, state.project.baseIRI);
    let changed = false;
    const quads = parsed.quads.map((quad) => {
      const replace = (term) => {
        if (term.termType !== "NamedNode" || term.value !== oldIri) return term;
        changed = true;
        return N3.DataFactory.namedNode(newIri);
      };
      return N3.DataFactory.quad(
        replace(quad.subject), replace(quad.predicate), replace(quad.object), quad.graph
      );
    });
    if (changed) serializations.push({ module, text: await serializeTurtle(quads, module.prefixes, state.project.baseIRI) });
  }
  if (!serializations.length) throw new Error("No local references to that IRI were found.");
  applyMutation("rewrite IRI and references", () => {
    for (const item of serializations) item.module.text = item.text;
  });
}

/* ── Manchester expression parser ───────────────────────────────────────── */

function tokenizeManchester(input) {
  const tokens = [];
  const re = /\s*(?:(>=|<=|=|\d+)|\b(and|or|not|some|only|value|min|max|exactly)\b|([A-Za-z_][\w.-]*:[\w.-]+|[A-Za-z_][\w.-]*|<[^>]+>))/giy;
  let position = 0;
  while (position < input.length) {
    re.lastIndex = position;
    const match = re.exec(input);
    if (!match) throw new Error(`Could not parse Manchester expression near: ${input.slice(position)}`);
    tokens.push(match[1] || match[2] || match[3]);
    position = re.lastIndex;
  }
  return tokens;
}

function resolveTerm(token) {
  if (token.startsWith("<") && token.endsWith(">")) return token.slice(1, -1);
  if (token.includes(":")) {
    const [prefix, rest] = token.split(":", 2);
    const base = state.project.prefixes[prefix];
    if (!base) throw new Error(`Unknown prefix ${prefix}:`);
    return base + rest;
  }
  const byLabel = [...state.indexes.entities.values()].find((entity) =>
    entity.label.localeCompare(token, undefined, { sensitivity: "base" }) === 0
  );
  if (byLabel) return byLabel.iri;
  throw new Error(`Unknown class or property: ${token}`);
}

function parseManchester(input) {
  const tokens = tokenizeManchester(input.trim());
  let index = 0;
  function parsePrimary() {
    const token = tokens[index++];
    if (!token) throw new Error("Expression ended unexpectedly.");
    if (token === "not") return { op: "not", child: parsePrimary() };
    if (token === "(") throw new Error("Parenthesized expressions are not supported in this MVP parser.");
    const iri = resolveTerm(token);
    const operator = tokens[index];
    if (["some", "only", "value", "min", "max", "exactly"].includes(operator)) {
      index += 1;
      let cardinality = null;
      if (["min", "max", "exactly"].includes(operator)) cardinality = Number(tokens[index++]);
      return { op: operator, property: iri, filler: resolveTerm(tokens[index++]), cardinality };
    }
    return { op: "term", iri };
  }
  function parseAnd() {
    let left = parsePrimary();
    while (tokens[index] === "and") {
      index += 1;
      left = { op: "and", left, right: parsePrimary() };
    }
    return left;
  }
  function parseOr() {
    let left = parseAnd();
    while (tokens[index] === "or") {
      index += 1;
      left = { op: "or", left, right: parseAnd() };
    }
    return left;
  }
  const value = parseOr();
  if (index !== tokens.length) throw new Error(`Unexpected token ${tokens[index]}.`);
  return value;
}

function flattenExpression(node, op) {
  if (!node || node.op !== op) return [node];
  return [...flattenExpression(node.left, op), ...flattenExpression(node.right, op)];
}

function expressionToQuads(node, quads, cache = new Map()) {
  const key = JSON.stringify(node);
  if (cache.has(key)) return cache.get(key);
  const { namedNode: n, blankNode, literal: l, quad: q } = N3.DataFactory;
  if (node.op === "term") return n(node.iri);
  if (["and", "or"].includes(node.op)) {
    const value = makeBlank();
    const members = flattenExpression(node, node.op).map((item) => expressionToQuads(item, quads, cache));
    const head = writeRdfList(members, quads);
    quads.push(q(value, n(RDF_TYPE), n(OWL + "Class")));
    quads.push(q(value, n(node.op === "and" ? OWL + "intersectionOf" : OWL + "unionOf"), head));
    cache.set(key, value);
    return value;
  }
  if (node.op === "not") {
    const value = makeBlank();
    quads.push(q(value, n(RDF_TYPE), n(OWL + "Class")));
    quads.push(q(value, n(OWL + "complementOf"), expressionToQuads(node.child, quads, cache)));
    cache.set(key, value);
    return value;
  }
  const restriction = makeBlank();
  quads.push(q(restriction, n(RDF_TYPE), n(OWL + "Restriction")));
  quads.push(q(restriction, n(OWL + "onProperty"), n(node.property)));
  const map = {
    some: OWL + "someValuesFrom",
    only: OWL + "allValuesFrom",
    value: OWL + "hasValue",
    min: OWL + "minQualifiedCardinality",
    max: OWL + "maxQualifiedCardinality",
    exactly: OWL + "qualifiedCardinality",
  };
  if (["min", "max", "exactly"].includes(node.op)) {
    quads.push(q(restriction, n(map[node.op]), l(String(node.cardinality), n(XSD + "nonNegativeInteger"))));
    quads.push(q(restriction, n(OWL + "onClass"), n(node.filler)));
  } else {
    quads.push(q(restriction, n(map[node.op]), n(node.filler)));
  }
  cache.set(key, restriction);
  return restriction;
}

function writeRdfList(items, quads) {
  const { namedNode: n, quad: q } = N3.DataFactory;
  let head = n(RDF + "nil");
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const node = makeBlank();
    quads.push(q(node, n(RDF + "first"), items[index]));
    quads.push(q(node, n(RDF + "rest"), head));
    head = node;
  }
  return head;
}

async function addEquivalentExpression(subject, expression) {
  const node = parseManchester(expression);
  const module = activeModule();
  const quads = getLocalQuads(module);
  const object = expressionToQuads(node, quads);
  quads.push(N3.DataFactory.quad(
    N3.DataFactory.namedNode(subject),
    N3.DataFactory.namedNode(OWL + "equivalentClass"),
    object
  ));
  await commitQuads(module, quads, "add equivalent class expression");
}

/* ── Quality checks ──────────────────────────────────────────────────────── */

function finding(ruleId, severity, message, explanation, repair, iri = "", subject = "", sourceId = "") {
  return { id: `${ruleId}:${iri}:${subject}`, ruleId, severity, message, explanation, repair, iri, subject, sourceId };
}

function appendItems(target, items) {
  for (const item of items) target.push(item);
  return target;
}

function runQualityChecks() {
  const start = performance.now();
  const findings = [];
  const moduleRecords = [...state.project.modules, ...state.project.imports];
  const localQuads = [];
  const allQuads = [];
  const known = new Map();
  const labels = new Map();
  const declarations = new Map();
  const localDeclarations = new Map();
  const importedDeclarations = new Set();
  const ontologyIris = new Set();
  let blankCount = 0;
  for (const record of moduleRecords) {
    const parsed = parseOntologyDocument(record.text, state.project.baseIRI);
    if (!parsed.ok) {
      findings.push(finding("syntax-parse", "error", `Cannot parse ${record.name}`, parsed.error, "Repair the Turtle syntax.", "", "", record.id));
      continue;
    }
    appendItems(allQuads, parsed.quads);
    if (record.editable) appendItems(localQuads, parsed.quads);
    const policy = blankNodePolicy(parsed.quads);
    blankCount += policy.blankCount;
    for (const item of policy.unsupported) {
      findings.push(finding("blank-node-policy", "error", item.reason, "The authoring UI never exposes or edits this blank-node pattern.", "Import a supported OWL expression or replace the anonymous node with a named IRI.", "", item.id, record.id));
    }
    for (const quad of parsed.quads) {
      if (quad.subject.termType === "NamedNode") known.set(quad.subject.value, (known.get(quad.subject.value) || 0) + 1);
      if (quad.predicate.value === RDF_TYPE && quad.object.termType === "NamedNode") {
        if (!declarations.has(quad.subject.value)) declarations.set(quad.subject.value, new Set());
        declarations.get(quad.subject.value).add(quad.object.value);
        if (record.editable) addMap(localDeclarations, quad.subject.value, record.id);
        else importedDeclarations.add(quad.subject.value);
        if (quad.object.value === OWL + "Ontology") ontologyIris.add(quad.subject.value);
      }
      if (quad.predicate.value === RDFS_LABEL && quad.object.termType === "Literal") {
        const normalized = quad.object.value.trim().toLowerCase();
        if (!labels.has(normalized)) labels.set(normalized, []);
        labels.get(normalized).push(quad.subject.value);
      }
    }
  }
  for (const [prefix, iri] of Object.entries(state.project.prefixes)) {
    if (["rdf", "rdfs", "owl", "xsd"].includes(prefix) && iri !== DEFAULT_PREFIXES[prefix]) {
      findings.push(finding("prefix-reserved", "error", `Reserved prefix ${prefix}: is mapped incorrectly.`, "Core vocabulary prefixes must not be repurposed.", "Restore the canonical IRI.", iri));
    }
    const prefixValues = Object.entries(state.project.prefixes);
    for (const [prefix, iri] of prefixValues) {
      const duplicate = prefixValues.find(([candidate, value]) => candidate !== prefix && value === iri);
      if (duplicate) findings.push(finding("prefix-iri-collision", "error", `Namespaces ${prefix}: and ${duplicate[0]}: have the same IRI.`, "Ambiguous prefix mappings make exported Turtle harder to reason about.", "Keep one mapping for that namespace.", iri));
    }
  }
  for (const [label, iris] of labels) {
    const unique = [...new Set(iris)];
    if (unique.length > 1) {
      for (const iri of unique) findings.push(finding("duplicate-label", "warning", `Duplicate normalized label: ${label}`, "Labels are ambiguous for human search.", "Add a qualifier or alternate label.", iri));
    }
  }
  for (const quad of localQuads) {
    for (const term of [quad.subject, quad.predicate, quad.object]) {
      if (term.termType === "NamedNode" && !term.value.match(/^[A-Za-z][A-Za-z0-9+.-]*:/)) {
        findings.push(finding("relative-iri", "error", `Relative IRI: ${term.value}`, "An entity or predicate without an absolute IRI is not portable.", "Assign an absolute IRI or configure a base IRI.", term.value, quadKey(quad)));
      }
    }
  }
  const subclass = new Map();
  const subproperty = new Map();
  for (const quad of allQuads) {
    if (quad.predicate.value === RDFS_SUBCLASS) addMap(subclass, quad.subject.value, quad.object.value);
    if (quad.predicate.value === RDFS_SUBPROP) addMap(subproperty, quad.subject.value, quad.object.value);
  }
  detectCycles(subclass, "cyclic-subclass", "class hierarchy", findings);
  detectCycles(subproperty, "cyclic-subproperty", "property hierarchy", findings);
  detectDisjointAncestorCrossings(allQuads, findings);
  detectValueTypeMisuse(allQuads, declarations, findings);
  detectFunctionalReview(allQuads, findings);
  detectOnlyWithoutSome(allQuads, findings);
  detectUnknownTerms(localQuads, allQuads, known, findings);
  detectOrphans(localQuads, allQuads, findings);
  detectAnnotationDomains(allQuads, declarations, findings);
  detectIriOwnership(localDeclarations, importedDeclarations, findings);
  detectUnresolvedImports(allQuads, ontologyIris, findings);
  detectDeprecatedReferences(localQuads, allQuads, findings);
  detectAmbiguousPunning(declarations, findings);
  detectPropertyChainRanges(allQuads, findings);
  const waived = (item) => state.project.waivers.some((waiver) => waiver.findingId === item.id);
  findings.forEach((item) => { item.waived = waived(item); });
  const blocking = findings.filter((item) => item.severity === "error" && !item.waived);
  state.qc = {
    ranAt: new Date().toISOString(),
    durationMs: Math.round(performance.now() - start),
    reasoner: "none",
    counts: {
      modules: state.project.modules.length,
      imports: state.project.imports.length,
      quads: allQuads.length,
      namedSubjects: new Set(allQuads.filter((quad) => quad.subject.termType === "NamedNode").map((quad) => quad.subject.value)).size,
      blankNodes: blankCount,
      findings: findings.length,
      errors: blocking.length,
    },
    findings,
    ok: blocking.length === 0,
  };
  renderStatus();
  return state.qc;
}

function detectCycles(adjacency, ruleId, label, findings) {
  const visiting = new Set();
  const visited = new Set();
  function visit(node, path) {
    if (visiting.has(node)) {
      findings.push(finding(ruleId, "error", `Cycle in ${label}`, `Asserted ancestry revisits ${curie(node)}.`, "Remove one asserted parent or super-property.", node, [...path, node].join(" ")));
      return;
    }
    if (visited.has(node)) return;
    visiting.add(node);
    for (const next of adjacency.get(node) || []) visit(next, [...path, node]);
    visiting.delete(node);
    visited.add(node);
  }
  for (const node of adjacency.keys()) visit(node, []);
}

function detectDisjointAncestorCrossings(quads, findings) {
  const parents = new Map();
  const disjoint = new Set();
  for (const quad of quads) {
    if (quad.predicate.value === RDFS_SUBCLASS) addMap(parents, quad.subject.value, quad.object.value);
    if (quad.predicate.value === OWL + "disjointWith") disjoint.add([quad.subject.value, quad.object.value].sort().join("|"));
  }
  if (disjoint.size === 0) return;
  const ancestorCache = new Map();
  function ancestors(node, visiting = new Set()) {
    if (ancestorCache.has(node)) return ancestorCache.get(node);
    const seen = new Set();
    if (visiting.has(node)) return seen;
    visiting.add(node);
    for (const parent of parents.get(node) || []) {
      seen.add(parent);
      for (const ancestor of ancestors(parent, visiting)) {
        seen.add(ancestor);
      }
    }
    visiting.delete(node);
    const result = [...seen];
    ancestorCache.set(node, result);
    return result;
  }
  for (const node of parents.keys()) {
    const set = new Set(ancestors(node));
    for (const pair of disjoint) {
      const [left, right] = pair.split("|");
      if (set.has(left) && set.has(right)) {
        findings.push(finding("disjoint-ancestor-crossing", "error", "Class has asserted disjoint ancestors", `${curie(node)} inherits from ${curie(left)} and ${curie(right)}, which are asserted disjoint.`, "Review the class placement. Do not remove disjointness merely to silence the check.", node));
      }
    }
  }
}

function detectValueTypeMisuse(quads, declarations, findings) {
  for (const quad of quads) {
    const types = declarations.get(quad.predicate.value) || new Set();
    if (types.has(OWL + "ObjectProperty") && quad.object.termType === "Literal") {
      findings.push(finding("object-property-literal", "error", "Object property has a literal value", `${curie(quad.predicate.value)} is an object property.`, "Use an IRI object or a datatype property.", quad.subject.value, quadKey(quad)));
    }
    if (types.has(OWL + "DatatypeProperty") && quad.object.termType !== "Literal") {
      findings.push(finding("datatype-property-iri", "error", "Datatype property has an IRI value", `${curie(quad.predicate.value)} is a datatype property.`, "Use a literal value or an object property.", quad.subject.value, quadKey(quad)));
    }
  }
}

function detectFunctionalReview(quads, findings) {
  const warned = new Set();
  for (const quad of quads) {
    if (quad.predicate.value === RDF_TYPE && [OWL + "FunctionalProperty", OWL + "InverseFunctionalProperty"].includes(quad.object.value)) {
      if (!warned.has(quad.subject.value)) {
        warned.add(quad.subject.value);
        findings.push(finding("functional-identity-review", "warning", "Identity-affecting property characteristic", `${curie(quad.subject.value)} is functional or inverse-functional. Under OWL, multiple values may be inferred to be the same individual.`, "Confirm the intended identity effect before export.", quad.subject.value));
      }
    }
    if ([OWL + "cardinality", OWL + "minCardinality", OWL + "maxCardinality", OWL + "qualifiedCardinality", OWL + "minQualifiedCardinality", OWL + "maxQualifiedCardinality"].includes(quad.predicate.value)) {
      findings.push(finding("cardinality-identity-review", "warning", "Cardinality can imply identity", "OWL does not use a unique-name assumption; exact or inverse-functional constraints can identify distinct IRIs.", "Review identity assumptions or use a data-shape system outside this MVP.", quad.subject.value));
    }
  }
}

function detectOnlyWithoutSome(quads, findings) {
  const map = new Map();
  for (const quad of quads) {
    if (quad.subject.termType === "BlankNode") {
      if (!map.has(quad.subject.value)) map.set(quad.subject.value, []);
      map.get(quad.subject.value).push(quad);
    }
  }
  const restrictions = [...map.values()].map((rows) => ({
    property: rows.find((row) => row.predicate.value === OWL + "onProperty")?.object.value,
    only: rows.find((row) => row.predicate.value === OWL + "allValuesFrom"),
    some: rows.find((row) => row.predicate.value === OWL + "someValuesFrom"),
  })).filter((row) => row.property);
  for (const row of restrictions) {
    if (row.only && !restrictions.some((other) => other !== row && other.property === row.property && other.some)) {
      findings.push(finding("bare-only", "warning", "An `only` restriction has no matching `some`", "A universal restriction is vacuously true when no value exists.", "Add an existence restriction or record why absence is acceptable.", row.only.subject.value));
    }
  }
}

function detectUnknownTerms(localQuads, allQuads, known, findings) {
  const declared = new Set(allQuads.filter((quad) => quad.predicate.value === RDF_TYPE).map((quad) => quad.subject.value));
  const builtins = [OWL, RDF, RDFS, XSD];
  const reported = new Set();
  for (const quad of localQuads) {
    const referenced = [quad.subject, quad.predicate, quad.object].filter((term) => term.termType === "NamedNode").map((term) => term.value);
    for (const iri of referenced) {
      if (builtins.some((base) => iri.startsWith(base))) continue;
      if (iri.startsWith(state.project.baseIRI) && !declared.has(iri) && iri !== quad.subject.value) {
        findings.push(finding("unknown-local-term", "error", "Reference to an undeclared local term", `${curie(iri)} is used but not declared.`, "Create the term or correct the IRI.", iri, quadKey(quad)));
      }
      if (!known.has(iri) && !declared.has(iri) && !iri.startsWith(state.project.baseIRI) && !builtins.some((base) => iri.startsWith(base))) {
        const key = `unknown-foreign-term:${iri}`;
        if (!reported.has(key)) {
          reported.add(key);
          findings.push(finding("unknown-foreign-term", "error", "Reference to an unknown foreign term", `${curie(iri)} is used but not declared by a loaded import.`, "Import the vocabulary, correct the IRI, or declare the term locally only when it is truly in your namespace.", iri, quadKey(quad)));
        }
      }
    }
  }
}

function detectOrphans(localQuads, allQuads, findings) {
  const localDeclarations = new Set(localQuads.filter((quad) => quad.predicate.value === RDF_TYPE && quad.object.value !== OWL + "Ontology").map((quad) => quad.subject.value));
  const referenced = new Set();
  for (const quad of allQuads) {
    if (quad.predicate.value === RDF_TYPE) continue;
    if (quad.subject.termType === "NamedNode") referenced.add(quad.subject.value);
    if (quad.object.termType === "NamedNode") referenced.add(quad.object.value);
  }
  for (const iri of localDeclarations) {
    if (!referenced.has(iri)) findings.push(finding("orphan-local", "info", "Local entity has no asserted relationships", `${curie(iri)} is declared without a parent, fact or usage.`, "Connect it to the ontology or confirm it is intentionally standalone.", iri));
  }
}

function detectAnnotationDomains(quads, declarations, findings) {
  const annotation = new Set([...declarations].filter(([, types]) => types.has(OWL + "AnnotationProperty")).map(([iri]) => iri));
  for (const quad of quads) {
    if ([RDFS_DOMAIN, RDFS_RANGE].includes(quad.predicate.value) && annotation.has(quad.subject.value)) {
      findings.push(finding("annotation-domain-range", "warning", "Annotation property has a logical domain or range", "Domain and range are ignored for annotation semantics by reasoners.", "Move the domain/range to an object or datatype property, or remove it.", quad.subject.value));
    }
  }
}

function detectIriOwnership(localDeclarations, importedDeclarations, findings) {
  for (const [iri, sources] of localDeclarations) {
    const unique = [...new Set(sources)];
    if (unique.length > 1) findings.push(finding(
      "iri-declared-in-multiple-modules", "warning", "IRI declaration is split across local modules",
      "One identity is intentionally declared in multiple modules; this is allowed only when each module owns distinct facts.",
      "Confirm the split ownership or consolidate the declaration.", iri
    ));
    if (importedDeclarations.has(iri)) findings.push(finding(
      "reserved-foreign-iri", "error", "Local term redefines an imported IRI",
      "A local assertion redeclares an entity owned by a read-only import.",
      "Use another local IRI and reference the imported entity instead.", iri
    ));
  }
}

function detectUnresolvedImports(quads, ontologyIris, findings) {
  for (const quad of quads) {
    if (quad.predicate.value !== OWL + "imports") continue;
    const target = quad.object.value;
    const declaredImport = state.project.imports.find((item) => item.url === target);
    if (!ontologyIris.has(target) && !declaredImport) {
      findings.push(finding("unresolved-import", "warning", "OWL import is not loaded", `${curie(target)} is asserted but no cached import satisfies it.`, "Load the dependency as a read-only import or record why only the URL is retained.", target));
    }
  }
}

function detectDeprecatedReferences(localQuads, allQuads, findings) {
  const deprecated = new Set(allQuads
    .filter((quad) => quad.predicate.value === OWL + "deprecated"
      && quad.object.termType === "Literal"
      && ["true", "1"].includes(String(quad.object.value).toLowerCase()))
    .map((quad) => quad.subject.value));
  for (const quad of localQuads) {
    for (const term of [quad.subject, quad.predicate, quad.object]) {
      if (term.termType === "NamedNode" && deprecated.has(term.value)) findings.push(finding(
        "deprecated-reference", "warning", "New local statement references a deprecated entity",
        `${curie(term.value)} is marked deprecated.`, "Point the statement at the replacement entity or record a waiver.", term.value, quadKey(quad)
      ));
    }
  }
}

function detectAmbiguousPunning(declarations, findings) {
  for (const [iri, types] of declarations) {
    const classUse = types.has(OWL + "Class");
    const individualUse = types.has(OWL + "NamedIndividual");
    const propertyUse = [OWL + "ObjectProperty", OWL + "DatatypeProperty", OWL + "AnnotationProperty"].some((type) => types.has(type));
    if (classUse && (individualUse || propertyUse)) findings.push(finding(
      "ambiguous-punning", "warning", "IRI is punned across OWL entity categories",
      "The IRI carries a class identity and an individual or property identity in the same graph.",
      "Confirm the pun is deliberate and describe the vocabulary convention; otherwise use separate IRIs.", iri
    ));
  }
}

function detectPropertyChainRanges(quads, findings) {
  const domains = new Map();
  const ranges = new Map();
  const chains = [];
  for (const quad of quads) {
    if (quad.predicate.value === RDFS_DOMAIN) domains.set(quad.subject.value, quad.object.value);
    if (quad.predicate.value === RDFS_RANGE) ranges.set(quad.subject.value, quad.object.value);
    if (quad.predicate.value === OWL + "propertyChainAxiom") chains.push([quad.subject.value, quad.object.value]);
  }
  for (const [property, head] of chains) {
    const links = renderRdfList(head);
    for (let index = 0; index < links.length - 1; index += 1) {
      const left = [...state.indexes.entities.values()].find((entity) => entity.label === links[index])?.iri;
      const right = [...state.indexes.entities.values()].find((entity) => entity.label === links[index + 1])?.iri;
      if (left && right && ranges.get(left) && domains.get(right) && ranges.get(left) !== domains.get(right)) findings.push(finding(
        "property-chain-range-domain", "warning", "Property chain range and next domain differ",
        "The asserted chain may not compose cleanly under the declared domain and range.",
        "Review the participating properties or add the necessary class hierarchy.", property, `${left} ${right}`
      ));
    }
  }
}

function waiveFinding(item) {
  openModal("Waive finding", `
    <div class="callout warn"><b>${esc(item.ruleId)}</b> · ${esc(item.message)}<br>A waiver lets export proceed past this blocking finding. The finding itself is not fixed.</div>
    <div class="form-grid">
      <label>Reason</label><textarea name="reason" required>Reviewed for this export</textarea>
      <span class="field-help">Stored with today's date in this workspace's waivers.</span>
    </div>`,
    `<button value="cancel">Cancel</button><button type="button" class="primary" data-act="confirm-waive" data-finding="${esc(item.id)}">Record waiver</button>`);
}

function confirmWaiver(findingId) {
  const reason = formValue("reason").trim();
  if (!reason) throw new Error("Enter a reason before recording the waiver.");
  state.project.waivers.push({ findingId, reason, at: new Date().toISOString() });
  state.qc = null;
  setDirty();
  runQualityChecks();
  render();
  openQc();
}

/* ── Import transaction ───────────────────────────────────────────────────── */

const PRESETS = JSON.parse(byId("built-in-presets").textContent);

async function inspectImportSources(sources, kind = "import") {
  const rows = [];
  const knownIdentities = new Set(state.project.imports.map((record) => {
    const parsed = parseOntologyDocument(record.text, state.project.baseIRI);
    if (!parsed.ok) return `${record.name}|`;
    const identity = ontologyIdentity(parsed.quads);
    return `${identity.ontologyIri}|${identity.versionIri}`;
  }));
  for (const source of sources) {
    const row = { ...source, status: "parsed", message: "Parsed successfully", candidate: null, quads: [] };
    try {
      const parsed = isRdfXml(source.text)
        ? parseRdfXml(source.text, state.project.baseIRI)
        : await workerTask("parse", { text: source.text, baseIRI: state.project.baseIRI });
      if (!parsed.ok) {
        row.status = "malformed";
        row.message = parsed.error || "The ontology document could not be parsed.";
        rows.push(row);
        continue;
      }
      const quads = parsed.quads.map ? parsed.quads.map(quadFromJSON) : [];
      const policy = blankNodePolicy(quads);
      if (!policy.ok) {
        row.status = "unsupported";
        row.message = `${policy.unsupported[0].reason}. Structural blank nodes are not skipped or skolemized.`;
        rows.push(row);
        continue;
      }
      const identity = ontologyIdentity(quads);
      const identityKey = `${identity.ontologyIri}|${identity.versionIri}`;
      if (kind === "import" && identity.ontologyIri && knownIdentities.has(identityKey)) {
        row.status = "duplicate";
        row.message = "This ontology release is already loaded.";
        rows.push(row);
        continue;
      }
      if (identity.ontologyIri) knownIdentities.add(identityKey);
      row.quads = quads;
      row.candidate = { ...source, ...identity, prefixes: parsed.prefixes || {}, quads };
      rows.push(row);
    } catch (error) {
      row.status = "malformed";
      row.message = error?.message || String(error);
      rows.push(row);
    }
  }
  const knownImportTargets = new Set([
    ...[...(state.indexes.ontologySources?.values() || [])].flatMap((source) => [source.iri, source.versionIri]).filter(Boolean),
    ...state.project.imports.map((item) => item.url).filter(Boolean),
    ...rows.flatMap((row) => row.candidate ? [row.candidate.ontologyIri, row.candidate.versionIri, row.candidate.url].filter(Boolean) : []),
  ]);
  for (const row of rows) {
    if (!row.candidate) continue;
    const missing = [...new Set(row.quads
      .filter((quad) => quad.predicate.value === OWL + "imports" && quad.object.termType === "NamedNode")
      .map((quad) => quad.object.value))]
      .filter((iri) => !knownImportTargets.has(iri));
    if (missing.length) {
      row.status = "dependency-missing";
      row.message = `${missing.length} OWL import ${missing.length === 1 ? "is" : "are"} not in this workspace: ${missing.map(curie).join(", ")}.`;
      row.missingImports = missing;
    }
  }
  return {
    kind,
    rows,
    candidates: rows.filter((row) => row.status === "parsed" && row.candidate).map((row) => row.candidate),
    blocking: rows.filter((row) => ["malformed", "unsupported", "dependency-missing"].includes(row.status)),
    duplicates: rows.filter((row) => row.status === "duplicate"),
  };
}

async function commitImportCandidates(candidates, kind = "import") {
  if (!candidates.length) {
    showToast("There are no new ontology sources to import.");
    return true;
  }
  const before = snapshotProject();
  try {
    applyMutation(`import ${candidates.length} source(s)`, () => {
      for (const source of candidates) {
        if (kind === "module") {
          state.project.modules.push({
            id: uid(), name: source.name.replace(/\.(ttl|turtle)$/i, ""), text: source.text,
            prefixes: { ...state.project.prefixes, ...source.prefixes }, editable: true, source: source.url || "file",
          });
        } else {
          state.project.imports.push({
            id: uid(), name: source.name, text: source.text, url: source.url || "",
            prefixes: { ...state.project.prefixes, ...source.prefixes }, editable: false,
            presetId: source.presetId || "", release: source.release || "",
            importedAt: new Date().toISOString(),
          });
        }
      }
    });
    if (state.project.preferences.autoCheck) runQualityChecks();
    state.importSession = null;
    showToast(`Imported ${candidates.length} ${kind === "module" ? "module" : "read-only ontology"} atomically.`);
    return true;
  } catch (error) {
    state.project = JSON.parse(before);
    loadAllStores();
    render();
    throw error;
  }
}

async function importSources(sources, kind = "import", { allowPartial = false } = {}) {
  const review = await inspectImportSources(sources, kind);
  review.sources = sources;
  state.importSession = review;
  if (review.blocking.length && !allowPartial) {
    renderImportReview(review);
    return false;
  }
  if (review.duplicates.length) {
    showToast(`${review.duplicates.length} duplicate ${review.duplicates.length === 1 ? "source was" : "sources were"} not added.`);
  }
  return commitImportCandidates(review.candidates, kind);
}

function importStatusLabel(status) {
  return {
    parsed: "Parsed",
    duplicate: "Duplicate",
    "dependency-missing": "Dependency missing",
    unsupported: "Unsupported construct",
    malformed: "Malformed",
  }[status] || status;
}

function renderImportReview(review) {
  const failed = review.blocking.length;
  openModal(`Review ${review.rows.length} import ${review.rows.length === 1 ? "source" : "sources"}`, `
    <div class="callout ${failed ? "error" : "ok"}"><b>Nothing was committed.</b><br>
      ${failed} ${failed === 1 ? "file needs" : "files need"} attention. The current workspace is unchanged.
    </div>
    <div class="import-inventory" role="table" aria-label="Import file status">
      ${review.rows.map((row, index) => `<div class="import-row ${row.status}" role="row">
        <span class="import-status" role="cell">${esc(importStatusLabel(row.status))}</span>
        <div role="cell"><b>${esc(row.name)}</b><span>${esc(row.message)}</span>${row.missingImports?.length ? `<code>${row.missingImports.map((iri) => esc(curie(iri))).join(", ")}</code>` : ""}</div>
        <code role="cell">${Number(row.quads.length || 0)} statements</code>
        <span class="sr-only">File ${index + 1} of ${review.rows.length}</span>
      </div>`).join("")}
    </div>
    <div class="callout warn"><b>Explicit recovery required.</b>
      Removing failing files keeps their names in the import result below and imports only parsed sources. Existing files and pasted text remain held in this tab until you close the review.
    </div>`,
    `<button value="cancel">Close review</button>
     <button type="button" data-act="import-edit-selection" data-help="import-edit-selection">Return to inputs</button>
     <button type="button" data-act="import-remove-failing" data-help="import-remove-failing" class="primary" ${review.candidates.length ? "" : "disabled"}>Remove failing and retry</button>
     <button type="button" data-act="import-supported-only" data-help="import-supported-only" class="danger" ${review.candidates.length ? "" : "disabled"}>Import supported files only</button>`);
}

function ontologyIdentity(quads) {
  const ontology = quads.find((quad) => quad.predicate.value === RDF_TYPE && quad.object.value === OWL + "Ontology");
  const version = ontology && quads.find((quad) => quad.subject.value === ontology.subject.value && quad.predicate.value === OWL + "versionIRI");
  return { ontologyIri: ontology?.subject.value || "", versionIri: version?.object.value || "" };
}

async function readFileSources(fileList) {
  return Promise.all([...fileList].map(async (file) => ({ name: file.name, text: await file.text(), url: "" })));
}

async function importPreset(id) {
  const preset = PRESETS.find((item) => item.id === id);
  if (!preset) return;
  try {
    const committed = await withBusy(`Downloading and parsing ${preset.name} ${preset.release}… Large releases can take a while.`, async () => {
      const response = await fetch(preset.url, { headers: { Accept: "text/turtle,text/plain,*/*" } });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      const text = await response.text();
      return importSources([{ ...preset, name: `${preset.name}-${preset.release}.ttl`, text }]);
    });
    if (committed) closeModal();
  } catch (error) {
    openModal(`Import ${preset.name}`, `
      <div class="callout error">${esc(error.message)}</div>
      <p>The browser could not fetch this URL directly. GitHub Pages has no trusted proxy in this MVP.</p>
      <p>Download the pinned release, then import it as a local Turtle file. Your existing workspace is unchanged.</p>
      <ol><li><a href="${esc(preset.url)}" target="_blank" rel="noopener">Download ${esc(preset.name)}</a></li><li>Choose <b>Local files</b> in the Import dialog.</li></ol>
    `, '<button value="cancel">Close</button>');
  }
}

/* ── ZIP import/export (store method) ─────────────────────────────────────── */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function setU16(view, offset, value) {
  view.setUint16(offset, value, true);
}

function setU32(view, offset, value) {
  view.setUint32(offset, value, true);
}

async function createZip(entries) {
  const encoder = new TextEncoder();
  const local = [];
  const central = [];
  let offset = 0;
  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const data = entry.bytes instanceof Uint8Array ? entry.bytes : encoder.encode(entry.text || "");
    const crc = crc32(data);
    const header = new Uint8Array(30 + name.length);
    const view = new DataView(header.buffer);
    setU32(view, 0, 0x04034b50);
    setU16(view, 4, 20);
    setU16(view, 6, 0);
    setU16(view, 8, 0);
    setU16(view, 10, 0);
    setU16(view, 12, 0);
    setU32(view, 14, crc);
    setU32(view, 18, data.length);
    setU32(view, 22, data.length);
    setU16(view, 26, name.length);
    setU16(view, 28, 0);
    header.set(name, 30);
    local.push(header, data);
    const centralHeader = new Uint8Array(46 + name.length);
    const centralView = new DataView(centralHeader.buffer);
    setU32(centralView, 0, 0x02014b50);
    setU16(centralView, 4, 20);
    setU16(centralView, 6, 20);
    setU16(centralView, 8, 0);
    setU16(centralView, 10, 0);
    setU16(centralView, 12, 0);
    setU16(centralView, 14, 0);
    setU32(centralView, 16, crc);
    setU32(centralView, 20, data.length);
    setU32(centralView, 24, data.length);
    setU16(centralView, 28, name.length);
    setU16(centralView, 30, 0);
    setU16(centralView, 32, 0);
    setU16(centralView, 34, 0);
    setU16(centralView, 36, 0);
    setU32(centralView, 38, 0);
    setU32(centralView, 42, offset);
    centralHeader.set(name, 46);
    central.push(centralHeader);
    offset += header.length + data.length;
  }
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  setU32(endView, 0, 0x06054b50);
  setU16(endView, 4, 0);
  setU16(endView, 6, 0);
  setU16(endView, 8, entries.length);
  setU16(endView, 10, entries.length);
  const centralSize = central.reduce((sum, row) => sum + row.length, 0);
  setU32(endView, 12, centralSize);
  setU32(endView, 16, offset);
  setU16(endView, 20, 0);
  return new Blob([...local, ...central, end], { type: "application/zip" });
}

async function readZip(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const decoder = new TextDecoder();
  const entries = new Map();
  let pos = 0;
  while (pos + 30 <= bytes.length) {
    const signature = view.getUint32(pos, true);
    if (signature !== 0x04034b50) break;
    const flags = view.getUint16(pos + 6, true);
    const method = view.getUint16(pos + 8, true);
    const crc = view.getUint32(pos + 14, true);
    const compressed = view.getUint32(pos + 18, true);
    const nameLength = view.getUint16(pos + 26, true);
    const extraLength = view.getUint16(pos + 28, true);
    if (flags & 0x08) throw new Error("ZIP data descriptors are not supported; export with store method disabled.");
    if (method !== 0) throw new Error("Compressed project ZIP entries are not supported by this minimal reader.");
    const name = decoder.decode(bytes.slice(pos + 30, pos + 30 + nameLength));
    if (window.OntologyReviewSchema) window.OntologyReviewSchema.normalizeMemberPath(name);
    if (entries.has(name)) throw new Error(`ZIP contains a duplicate member: ${name}`);
    const start = pos + 30 + nameLength + extraLength;
    const data = bytes.slice(start, start + compressed);
    if (crc32(data) !== crc) throw new Error(`ZIP entry ${name} failed its CRC check.`);
    entries.set(name, data);
    pos = start + compressed;
  }
  while (pos + 46 <= bytes.length && view.getUint32(pos, true) === 0x02014b50) {
    const versionMadeBy = view.getUint16(pos + 4, true);
    const nameLength = view.getUint16(pos + 28, true);
    const extraLength = view.getUint16(pos + 30, true);
    const commentLength = view.getUint16(pos + 32, true);
    const attributes = view.getUint32(pos + 38, true);
    const mode = attributes >>> 16;
    const name = decoder.decode(bytes.slice(pos + 46, pos + 46 + nameLength));
    if (versionMadeBy >>> 8 === 3 && (mode & 0o170000) === 0o120000) {
      throw new Error(`ZIP symlink is forbidden: ${name}`);
    }
    pos += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

async function inspectReviewPackage(file) {
  if (!window.OntologyReviewSchema || !window.OntologyReview) {
    throw new Error("The review contract modules are unavailable.");
  }
  const entries = await readZip(file);
  const verified = await window.OntologyReviewSchema.verifyPackage(entries);
  const lock = JSON.parse(new TextDecoder().decode(entries.get("dependencies/dependencies.lock.json")));
  const sourcePaths = [...new Set([
    ...verified.manifest.ontology_files,
    ...(Array.isArray(lock.dependencies) ? lock.dependencies.map((dependency) => dependency.local_path) : []),
    ...[...entries.keys()].filter((path) =>
      path.startsWith("dependencies/vendor/")
      && [".ttl", ".owl", ".rdf"].some((extension) => path.endsWith(extension))
    ),
  ])];
  const parsedSources = [];
  const sourceHashes = {};
  for (const path of sourcePaths) {
    const bytes = entries.get(path);
    if (!bytes) throw new Error(`Package is missing ontology source ${path}.`);
    const text = new TextDecoder().decode(bytes);
    const parsed = parseOntologyDocument(text, "");
    if (!parsed.ok) throw new Error(`${path}: ${parsed.error}`);
    const quads = parsed.quads;
    parsedSources.push({
      path,
      text,
      quads,
      prefixes: parsed.prefixes || {},
    });
    sourceHashes[path] = await window.OntologyReviewSchema.sha256Hex(bytes);
  }
  const packageCheck = await window.OntologyReview.inspectPackage(entries, parsedSources, verified);
  return { entries, verified, parsedSources, sourceHashes, packageCheck };
}

async function importReviewPackage(file) {
  const checked = await inspectReviewPackage(file);
  const { verified, parsedSources, sourceHashes, packageCheck } = checked;
  const next = createWorkspace({
    title: `Review · ${verified.manifest.package_id}`,
    description: "Contract-reviewed ontology package. Ontology authoring is disabled.",
    baseIRI: "https://ontology-studio.invalid/review/",
  });
  next.modules[0].name = "review-workspace";
  next.modules[0].editable = false;
  next.modules[0].text = `@prefix owl: <${OWL}> .\n@prefix rdfs: <${RDFS}> .\n<urn:ontology-studio:${slug(verified.manifest.package_id)}> a owl:Ontology ; rdfs:label "Ontology Studio review workspace" .\n`;
  next.imports = parsedSources.map((source) => {
    const identity = source.quads.find((quad) =>
      quad.predicate.value === RDF_TYPE && quad.object.value === `${OWL}Ontology`
    )?.subject.value || "";
    return {
      id: uid(),
      name: source.path.split("/").pop(),
      packagePath: source.path,
      text: source.text,
      url: identity,
      prefixes: source.prefixes,
      editable: false,
      importedAt: new Date().toISOString(),
    };
  });
  next.review = {
    workspace_mode: "review-only",
    package_id: verified.manifest.package_id,
    package_sha256: verified.manifest.package_sha256,
    source_fingerprint: verified.review.source_fingerprint,
    cch_snapshot_version: verified.manifest.cch_snapshot_version,
    cch_snapshot_manifest_sha256: verified.manifest.cch_snapshot_manifest_sha256,
    ontology_files: verified.manifest.ontology_files,
    review_envelope_sha256: verified.manifest.review_envelope_sha256,
    evidence_index_sha256: verified.manifest.evidence_index_sha256,
    included_populations: verified.manifest.included_populations,
    excluded_populations: verified.manifest.excluded_populations,
    expected_individual_counts_by_role: verified.manifest.expected_individual_counts_by_role,
    competency_question_ids: verified.manifest.competency_question_ids,
    validation_files: verified.manifest.validation_files,
    questions: verified.review.questions,
    packets: {
      term: verified.review.term_packets,
      competency: verified.review.competency_packets,
      specialist: verified.review.specialist_packets,
      batch: verified.review.batch_routes,
    },
    evidence_ids: verified.evidenceIds,
    source_hashes: sourceHashes,
    responses: {},
    events: [],
    imported_at: new Date().toISOString(),
    imported_file: file.name,
    package_check: packageCheck,
    allow_ontology_edit: false,
    allow_response_edit: true,
    allow_proposal_export: false,
  };
  for (const question of verified.review.questions) {
    next.review.responses[question.question_id] = {
      question_id: question.question_id,
      selected_option: "",
      answer: "",
      rationale: "",
      review_reference: "",
      decision_owner: question.decision_owner_role,
      status: "open",
    };
  }
  await replaceProject(next, `imported review package ${verified.manifest.package_id}`);
  state.mode = "Review";
  state.reviewQuestionId = verified.review.questions[0]?.question_id || null;
  render();
  showToast(`Review package ${verified.manifest.package_id} imported atomically.`);
}

async function assertReviewBundleCurrent() {
  const review = state.project?.review;
  if (!review) return;
  const expectedSources = Object.keys(review.source_hashes || {});
  const packageImports = state.project.imports.filter((item) => item.packagePath);
  if (packageImports.length !== expectedSources.length) {
    throw new Error("The review package import closure changed; response submission is blocked.");
  }
  for (const [path, expected] of Object.entries(review.source_hashes || {})) {
    const source = state.project.imports.find((item) => item.packagePath === path);
    if (!source) throw new Error(`Review package member is missing: ${path}`);
    const actual = await window.OntologyReviewSchema.sha256Hex(new TextEncoder().encode(source.text));
    if (actual !== expected) throw new Error(`The review bundle changed; response submission is blocked for ${path}.`);
  }
}

async function exportWorkspaceZip() {
  const qc = runQualityChecks();
  if (!qc.ok) {
    showToast("Export blocked by error-severity findings. Review or waive them first.", "error");
    openQc();
    return;
  }
  downloadBlob(await createZip(workspaceZipEntries(qc)), `${slug(state.project.title)}-ontology-studio.zip`);
  showToast("Workspace ZIP created.");
}

// A backup is not a release: it is written even when checks are blocking, and carries that QC report.
async function backupWorkspaceZip() {
  const qc = runQualityChecks();
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  downloadBlob(await createZip(workspaceZipEntries(qc)), `${slug(state.project.title)}-backup-${stamp}.zip`);
}

function workspaceZipEntries(qc) {
  const manifest = serializableProject();
  const modules = {};
  for (const module of state.project.modules) modules[module.name] = `modules/${module.name}.ttl`;
  manifest.modules = manifest.modules.map((module) => ({
    ...module,
    text: undefined,
    path: modules[module.name],
  }));
  manifest.imports = manifest.imports.map((item) => ({
    ...item,
    text: undefined,
    path: `imports/snapshots/${item.name}`,
  }));
  const entries = [{ name: "ontology-project.json", text: JSON.stringify(manifest, null, 2) }];
  for (const module of state.project.modules) entries.push({ name: `modules/${module.name}.ttl`, text: module.text });
  entries.push({ name: "checks/latest.json", text: JSON.stringify(qc, null, 2) });
  entries.push({ name: "imports/index.json", text: JSON.stringify(state.project.imports.map((item) => ({ ...item, text: undefined })), null, 2) });
  for (const item of state.project.imports) entries.push({ name: `imports/snapshots/${item.name}`, text: item.text });
  return entries;
}

// Every whole-workspace replacement keeps the outgoing workspace as a restorable "previous workspace",
// which autosave never overwrites, so New, Reset, Reopen and Recover are each one step reversible.
async function replaceProject(next, reason, cloudRevision = null, cloudDirty = cloudRevision === null) {
  const outgoing = state.project ? serializableProject() : null;
  const previous = state.project;
  try {
    state.project = next;
    loadAllStores();
  } catch (error) {
    state.project = previous;
    loadAllStores();
    throw error;
  }
  if (outgoing && state.db) {
    const savedAt = new Date().toISOString();
    await idbSet("previous-workspace", { project: outgoing, savedAt, reason });
    state.previousWorkspace = { title: outgoing.title, savedAt, reason };
  }
  state.undo = [];
  state.redo = [];
  state.cloudRevision = cloudRevision;
  state.cloudDirty = cloudDirty;
  if (state.db) {
    await idbSet("cloud-state", cloudRevision === null
      ? null
      : {
          workspaceId: state.project.id,
          revision: cloudRevision,
          projectUpdatedAt: cloudDirty ? null : state.project.updatedAt,
        });
  }
  state.selected = null;
  state.selectedOntology = null;
  state.treeExpanded.clear();
  state.treeCollapsed.clear();
  state.qc = null;
  state.graph = null;
  state.search = "";
  state.mobileRegion = "browse";
  byId("search").value = "";
  localStorage.removeItem("ontology-studio:last-selection");
  setDirty();
  render();
  syncNavigationUrl();
}

async function restorePreviousWorkspace() {
  const stored = await idbGet("previous-workspace");
  if (!stored?.project) throw new Error("No previous workspace is stored in this browser.");
  if (stored.project.schemaVersion !== SCHEMA_VERSION) throw new Error(`Unsupported workspace schema ${stored.project.schemaVersion}.`);
  await replaceProject(stored.project, "restored previous workspace");
  showToast(`Restored "${stored.project.title}". The workspace it replaced is now the previous workspace.`);
}

function openResetWorkspace() {
  const project = state.project;
  const entityCount = [...state.indexes.entities.values()].filter((entity) => !entity.imported).length;
  openModal("Reset workspace", `
    <div class="stack">
      <div class="callout warn"><b>This starts again from an empty workspace.</b><br>
        "${esc(project.title)}" has ${project.modules.length} module(s), ${project.imports.length} import(s) and ${entityCount} local entities.</div>
      <p>Before resetting, Ontology Studio keeps this workspace as the <b>previous workspace</b> in this browser.
        You can bring it back from the Workspace menu with <b>Restore previous workspace</b>, until the next reset or New.</p>
      <label class="switch-row"><span>Download a backup ZIP first (recommended; written even if checks are blocking)</span><input type="checkbox" name="backup" checked></label>
      <p class="muted">The new workspace keeps the base IRI <code>${esc(project.baseIRI)}</code>. Undo history is cleared.</p>
    </div>`,
    '<button value="cancel">Cancel</button><button type="button" class="primary danger-fill" data-act="confirm-reset-workspace">Reset workspace</button>');
}

async function reopenWorkspaceZip(file) {
  const entries = await readZip(file);
  const manifestEntry = entries.get("ontology-project.json");
  if (!manifestEntry) throw new Error("This ZIP has no ontology-project.json manifest.");
  const manifest = JSON.parse(new TextDecoder().decode(manifestEntry));
  if (manifest.schemaVersion !== SCHEMA_VERSION) throw new Error(`Unsupported workspace schema ${manifest.schemaVersion}.`);
  for (const module of manifest.modules) {
    const data = entries.get(module.path);
    if (!data) throw new Error(`Workspace is missing ${module.path}.`);
    module.text = new TextDecoder().decode(data);
  }
  for (const item of manifest.imports) {
    const data = entries.get(item.path);
    if (!data) throw new Error(`Workspace is missing ${item.path}.`);
    item.text = new TextDecoder().decode(data);
  }
  await replaceProject(manifest, "reopened a workspace ZIP");
  runQualityChecks();
  showToast("Workspace restored; search indexes were rebuilt. The replaced workspace is kept as the previous workspace.");
}

function slug(value) {
  return String(value || "ontology").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "ontology";
}

/* ── Turtle and branch export ─────────────────────────────────────────────── */

async function exportModule(module) {
  const parsed = parseTurtle(module.text, state.project.baseIRI);
  const text = await serializeTurtle(parsed.quads, module.prefixes, state.project.baseIRI);
  downloadBlob(new Blob([text], { type: "text/turtle" }), `${slug(module.name)}.ttl`);
}

async function exportCombined() {
  const quads = [...state.aggregate.values()].map((item) => item.quad);
  const text = await serializeTurtle(quads, state.project.prefixes, state.project.baseIRI);
  downloadBlob(new Blob([text], { type: "text/turtle" }), `${slug(state.project.title)}-combined.ttl`);
}

async function exportEntityBranch(iri) {
  const pending = [iri];
  const seen = new Set();
  const selected = [];
  while (pending.length) {
    const current = pending.shift();
    if (seen.has(current)) continue;
    seen.add(current);
    for (const raw of state.indexes.outgoing.get(current) || []) {
      const quad = quadFromJSON(raw);
      selected.push(quad);
      if (quad.object.termType === "NamedNode" && [RDFS_SUBCLASS, RDFS_SUBPROP, OWL + "equivalentClass"].includes(quad.predicate.value)) {
        pending.push(quad.object.value);
      }
    }
  }
  const text = await serializeTurtle(selected, state.project.prefixes, state.project.baseIRI);
  downloadBlob(new Blob([text], { type: "text/turtle" }), `${slug(preferredLabel(iri))}-branch.ttl`);
}

async function exportSelectedTurtle() {
  if (!state.selected) return;
  const rows = state.indexes.outgoing.get(state.selected) || [];
  const text = await serializeTurtle(rows.map(quadFromJSON), state.project.prefixes, state.project.baseIRI);
  await navigator.clipboard.writeText(text);
  showToast("Selected-entity Turtle copied.");
}

/* ── Render functions ────────────────────────────────────────────────────── */

function renderStatus() {
  if (!state.project) return;
  const moduleSelect = byId("module-select");
  if (moduleSelect) {
    moduleSelect.innerHTML = state.project.modules
      .map((module) => `<option value="${esc(module.id)}">${esc(module.name)}${module.editable ? "" : " (read-only)"}</option>`)
      .join("");
    moduleSelect.value = state.project.activeModule;
  }
  byId("build-note").textContent = state.project.title;
  byId("workspace-menu").title = state.project.title;
  byId("save-state").textContent = state.dirty ? "Unsaved · autosaving…" : "Saved locally";
  byId("save-state").setAttribute("data-state", state.dirty ? "pending" : "ok");
  renderCloudStatus();
  byId("selection-state").textContent = state.selected
    ? displayIdentifier(state.selected)
    : state.project.title;
  const qc = state.qc;
  byId("qc-state").textContent = qc
    ? `${qc.counts.errors ? `${qc.counts.errors} blocking` : "Checks clear"} · ${qc.counts.findings} findings · No reasoner was run`
    : "Checks not run";
  byId("qc-state").setAttribute("data-state", !qc ? "idle" : qc.counts.errors ? "error" : qc.counts.findings ? "pending" : "ok");
  const modeTabs = document.querySelector(".mode-tabs");
  if (modeTabs) modeTabs.hidden = false;
  const vocabularyButton = document.querySelector('[data-view="Vocabulary"]');
  if (vocabularyButton) {
    vocabularyButton.hidden = ![...state.indexes.entities.values()].some((entity) =>
      entity.types.includes(SKOS_CONCEPT) || entity.types.includes(SKOS_SCHEME)
    );
  }
  const reviewButton = document.querySelector('[data-view="Review"]');
  if (reviewButton) reviewButton.hidden = !state.project.review;
  document.querySelectorAll("[data-view]").forEach((button) => {
    button.classList.toggle("active", button.dataset.view === state.mode);
    button.setAttribute("aria-pressed", String(button.dataset.view === state.mode));
  });
  const undo = document.querySelector('[data-act="undo"]');
  const redo = document.querySelector('[data-act="redo"]');
  const reviewOnly = state.project.review?.workspace_mode === "review-only";
  if (undo) undo.disabled = reviewOnly || state.undo.length === 0;
  if (redo) redo.disabled = reviewOnly || state.redo.length === 0;
  const focus = document.querySelector('[data-act="focus-selection"]');
  if (focus) focus.hidden = !state.selected || state.layout !== "graph";
}

function renderCloudStatus() {
  const target = byId("cloud-state");
  if (!target) return;
  if (!state.cloudUser) {
    target.textContent = "Cloud locked";
    target.setAttribute("data-state", "idle");
    return;
  }
  if (state.cloudRevision === null) {
    target.textContent = "Not saved to cloud";
    target.setAttribute("data-state", "idle");
    return;
  }
  target.textContent = state.cloudDirty
    ? `Cloud checkpoint behind · revision ${state.cloudRevision}`
    : `Cloud saved · revision ${state.cloudRevision}`;
  target.setAttribute("data-state", state.cloudDirty ? "pending" : "ok");
}

function scopedModeEntities(mode = state.mode, sourceId = state.selectedOntology) {
  const types = ENTITY_TYPES[mode] || [];
  return [...state.indexes.entities.values()]
    .filter((entity) => sourceId ? entity.sources.has(sourceId) : true)
    .filter((entity) => mode === "TBox"
      ? isClassEntity(entity, sourceId)
      : entityTypesInSource(entity, sourceId).some((type) => types.includes(type)));
}

function treeKey(iri) {
  return `workspace|${state.mode}|${iri}`;
}

function treePathContainsExpanded(iri, parentByChild) {
  const key = treeKey(iri);
  if (state.treeExpanded.has(key)) return true;
  const parents = parentByChild.get(iri) || [];
  return parents.some((parent) => treePathContainsExpanded(parent, parentByChild));
}

function classTreeRows(sourceId = state.selectedOntology) {
  const entities = scopedModeEntities("TBox", sourceId);
  const byIri = new Map(entities.map((entity) => [entity.iri, entity]));
  const children = new Map();
  const parents = new Map();
  for (const entity of entities) {
    for (const parent of outgoingValues(entity.iri, RDFS_SUBCLASS)) {
      if (parent.termType !== "NamedNode" || !byIri.has(parent.value)) continue;
      addMap(children, parent.value, entity.iri);
      addMap(parents, entity.iri, parent.value);
    }
  }
  const roots = entities
    .filter((entity) => !(parents.get(entity.iri) || []).length)
    .sort((a, b) => a.label.localeCompare(b.label));
  const query = normalizeSearchText(state.search);
  const matching = query
    ? new Set(entities.filter((entity) => entitySearchScore(entity) > 0).map((entity) => entity.iri))
    : null;
  const included = new Set(matching || []);
  if (matching) {
    for (const iri of matching) {
      let queue = [...(parents.get(iri) || [])];
      while (queue.length) {
        const parent = queue.shift();
        if (included.has(parent)) continue;
        included.add(parent);
        queue.push(...(parents.get(parent) || []));
      }
    }
  }
  const rows = [];
  const visited = new Set();
  const visit = (iri, depth) => {
    if (visited.has(iri)) return;
    visited.add(iri);
    const entity = byIri.get(iri);
    if (!entity || (matching && !included.has(iri))) return;
    const descendants = (children.get(iri) || []).filter((child) => !matching || included.has(child));
    const expanded = Boolean(query)
      || state.treeExpanded.has(treeKey(iri)) && !state.treeCollapsed.has(treeKey(iri));
    rows.push({
      iri,
      entity,
      label: entity.label,
      kind: "class",
      depth,
      childCount: descendants.length,
      memberCount: classMemberEntities(iri).length,
      expanded,
      match: Boolean(query && matching?.has(iri)),
    });
    if (expanded) {
      for (const child of descendants.sort((a, b) => byIri.get(a).label.localeCompare(byIri.get(b).label))) {
        visit(child, depth + 1);
      }
    }
  };
  const visibleRoots = roots.filter((root) => !matching || included.has(root.iri));
  const thingKey = treeKey(OWL + "Thing");
  const thingExpanded = Boolean(query) || !state.treeCollapsed.has(thingKey);
  rows.push({
    iri: "",
    toggleKey: OWL + "Thing",
    label: "owl:Thing",
    kind: "class",
    depth: 0,
    childCount: visibleRoots.length,
    expanded: thingExpanded,
    group: true,
    syntheticRoot: true,
    match: false,
  });
  if (thingExpanded) {
    for (const root of visibleRoots) visit(root.iri, 1);
  }
  if (thingExpanded) {
    for (const entity of entities.sort((a, b) => a.label.localeCompare(b.label))) {
      if (!visited.has(entity.iri) && (!matching || included.has(entity.iri))) visit(entity.iri, 1);
    }
  }
  return { rows, total: matching ? matching.size : entities.length };
}

function classMemberEntities(classIri) {
  state.indexes.classMemberCache ||= new Map();
  if (state.indexes.classMemberCache.has(classIri)) {
    return state.indexes.classMemberCache.get(classIri);
  }
  const classIris = new Set([classIri]);
  const queue = [classIri];
  while (queue.length) {
    const current = queue.shift();
    for (const child of incomingValues(current, RDFS_SUBCLASS)) {
      if (child.termType !== "NamedNode" || classIris.has(child.value)) continue;
      classIris.add(child.value);
      queue.push(child.value);
    }
  }
  const members = new Map();
  for (const iri of classIris) {
    for (const member of incomingValues(iri, RDF_TYPE)) {
      if (member.termType !== "NamedNode") continue;
      const entity = state.indexes.entities.get(member.value);
      if (!entity || !entity.types.includes(OWL + "NamedIndividual")) continue;
      members.set(entity.iri, entity);
    }
  }
  const rows = [...members.values()].sort((a, b) => a.label.localeCompare(b.label));
  state.indexes.classMemberCache.set(classIri, rows);
  return rows;
}

function individualTreeRows(sourceId = state.selectedOntology) {
  const entities = scopedModeEntities("ABox", sourceId);
  const query = normalizeSearchText(state.search);
  const groups = new Map();
  for (const entity of entities) {
    const types = entityTypesInSource(entity, sourceId)
      .filter((type) => type !== OWL + "NamedIndividual");
    const groupIris = types.length ? types : ["urn:ontology-studio:untyped-individuals"];
    for (const groupIri of groupIris) {
      if (!groups.has(groupIri)) {
        const groupEntity = state.indexes.entities.get(groupIri);
        groups.set(groupIri, {
          iri: groupIri,
          entity: groupEntity || null,
          label: groupEntity?.label || (groupIri.startsWith("urn:ontology-studio:") ? "Unclassified individuals" : localName(groupIri)),
          children: [],
        });
      }
      groups.get(groupIri).children.push(entity);
    }
  }
  const sortedGroups = [...groups.values()].sort((a, b) => a.label.localeCompare(b.label));
  const rows = [];
  for (const group of sortedGroups) {
    const groupMatch = query && group.entity ? entitySearchScore(group.entity) > 0 : false;
    const children = group.children
      .filter((entity) => !query || groupMatch || entitySearchScore(entity) > 0)
      .sort((a, b) => entitySearchScore(b) - entitySearchScore(a) || a.label.localeCompare(b.label));
    if (query && !groupMatch && !children.length) continue;
    const expanded = Boolean(query) || state.treeExpanded.has(treeKey(group.iri))
      || children.some((entity) => entity.iri === state.selected);
    rows.push({
      iri: group.entity?.iri || "",
      toggleKey: group.iri,
      entity: group.entity,
      label: group.label,
      kind: "class",
      depth: 0,
      childCount: children.length,
      expanded,
      group: true,
      match: groupMatch,
    });
    if (expanded) {
      for (const entity of children) {
        rows.push({
          iri: entity.iri,
          entity,
          label: entity.label,
          kind: "individual",
          depth: 1,
          childCount: 0,
          expanded: false,
          match: Boolean(query && entitySearchScore(entity) > 0),
        });
      }
    }
  }
  return { rows, total: entities.length };
}

function propertyTreeRows(sourceId = state.selectedOntology) {
  const entities = scopedModeEntities("RBox", sourceId);
  const groups = [
    [OWL + "ObjectProperty", "Object properties", "objectProperty"],
    [OWL + "DatatypeProperty", "Datatype properties", "datatypeProperty"],
    [OWL + "AnnotationProperty", "Annotation properties", "annotationProperty"],
  ];
  const query = normalizeSearchText(state.search);
  const rows = [];
  for (const [type, label, kind] of groups) {
    const children = entities
      .filter((entity) => entityTypesInSource(entity, sourceId).includes(type))
      .filter((entity) => !query || entitySearchScore(entity) > 0)
      .sort((a, b) => entitySearchScore(b) - entitySearchScore(a) || a.label.localeCompare(b.label));
    if (!children.length) continue;
    const expanded = Boolean(query) || state.treeExpanded.has(treeKey(type))
      || children.some((entity) => entity.iri === state.selected);
    rows.push({ iri: "", toggleKey: type, label, kind, depth: 0, childCount: children.length, expanded, group: true, match: false });
    if (expanded) {
      for (const entity of children) {
        rows.push({
          iri: entity.iri,
          entity,
          label: entity.label,
          kind,
          depth: 1,
          childCount: 0,
          expanded: false,
          match: Boolean(query && entitySearchScore(entity) > 0),
        });
      }
    }
  }
  return { rows, total: entities.length };
}

function navigatorTreeRows() {
  if (state.mode === "TBox") return classTreeRows();
  if (state.mode === "ABox") return individualTreeRows();
  if (state.mode === "RBox") return propertyTreeRows();
  return {
    rows: visibleEntities().map((entity) => ({
      iri: entity.iri,
      entity,
      label: entity.label,
      kind: entityKindInSource(entity),
      depth: 0,
      childCount: 0,
      expanded: false,
      match: Boolean(normalizeSearchText(state.search)),
    })),
    total: visibleEntities().length,
  };
}

function toggleTreeRow(key) {
  const stored = treeKey(key);
  const wasExpanded = byId("entity-list")
    ?.querySelector?.(`[data-tree-toggle="${CSS.escape(key)}"]`)
    ?.getAttribute("aria-expanded") === "true";
  if (wasExpanded) {
    state.treeExpanded.delete(stored);
    state.treeCollapsed.add(stored);
  } else {
    state.treeExpanded.add(stored);
    state.treeCollapsed.delete(stored);
  }
  renderNavigator();
  const restoreFocus = () => {
    byId("entity-list")?.querySelector?.(`[data-tree-toggle="${CSS.escape(key)}"]`)?.focus();
  };
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(restoreFocus);
  else restoreFocus();
}

function boundedTreeRows(rows, limit = state.listLimit) {
  const shown = rows.slice(0, limit);
  const selected = state.selected && rows.find((row) => row.iri === state.selected);
  if (selected && !shown.some((row) => row.iri === state.selected)) shown.push(selected);
  return shown;
}

function renderNavigatorTree(list) {
  const tree = navigatorTreeRows();
  const shown = boundedTreeRows(tree.rows);
  list.innerHTML = shown.length ? shown.map((row) => {
    const selectable = Boolean(row.iri);
    const editable = row.entity ? entityEditableInScope(row.entity) : false;
    return `<div class="entity-tree-row ${state.selected === row.iri ? "selected" : ""} ${row.match ? "match" : ""} ${row.group ? "group" : ""}"
        role="option" aria-selected="${state.selected === row.iri}" ${selectable ? `data-select="${esc(row.iri)}"` : ""}
        tabindex="0" style="--depth:${Math.min(row.depth, 12)}">
      <button class="tree-toggle ${row.childCount ? "" : "leaf"}" type="button"
        ${row.childCount ? `data-tree-toggle="${esc(row.toggleKey || row.entity?.iri || row.iri || row.kind)}" aria-expanded="${row.expanded}"` : `aria-hidden="true" tabindex="-1"`}
        aria-label="${row.expanded ? "Collapse" : "Expand"} ${esc(row.label)}">${row.childCount ? row.expanded ? "▾" : "▸" : " "}</button>
      <span class="entity-kind ${editable ? "" : "imported"}" data-kind="${esc(row.kind)}" aria-hidden="true">${kindLetter(row.kind)}</span>
      <span class="entity-tree-copy"><span class="entity-label">${esc(row.label)}</span><span class="entity-meta">${row.entity ? esc(displayIdentifier(row.entity.iri)) : row.group ? row.syntheticRoot ? "unified workspace" : "group" : ""}${Number.isFinite(row.memberCount) ? ` · ${row.memberCount} ${row.memberCount === 1 ? "individual" : "individuals"}` : ""}</span></span>
      ${row.childCount ? `<span class="tree-count" aria-label="${row.childCount} entries">${row.childCount}</span>` : ""}
    </div>`;
  }).join("") + (tree.rows.length > shown.length
    ? `<div class="callout"><b>${shown.length} of ${tree.rows.length}</b> tree rows displayed.<br><button class="small" data-act="load-more-entities">Load next group</button></div>`
    : "")
    : `<div class="empty-state"><h2>${state.search ? "No match" : "No entities"}</h2><p>${state.search ? `Nothing matches “${esc(state.search)}”. Try fewer words or check the spelling.` : `This ontology has no ${esc(state.mode)} entities.`}</p></div>`;
}

function renderNavigator() {
  const list = byId("entity-list");
  const search = byId("search");
  const reviewMode = state.mode === "Review" && state.project.review;
  if (reviewMode) {
    const questions = state.project.review.questions.filter((question) =>
      !state.search || `${question.question_id} ${question.question}`.toLowerCase().includes(state.search.toLowerCase())
    );
    search.placeholder = "Question, priority or ID";
    search.setAttribute("aria-label", "Search review questions");
    const addButton = document.querySelector('.navigator-row [data-act="add-entity"]');
    if (addButton) addButton.hidden = true;
    byId("quick-access").hidden = true;
    list.setAttribute("aria-label", "Review questions");
    list.innerHTML = questions.map((question) => {
      const response = state.project.review.responses[question.question_id];
      return `<button class="ontology-row ${state.reviewQuestionId === question.question_id ? "selected" : ""}"
          type="button" data-review-question="${esc(question.question_id)}">
        <span class="entity-kind" data-kind="review">Q</span>
        <span class="entity-tree-copy"><span class="entity-label">${esc(question.question)}</span>
        <span class="entity-meta">${esc(question.priority)} · ${esc(question.question_id)} · ${esc(response?.status || "open")}</span></span>
      </button>`;
    }).join("") || `<div class="empty-state"><h2>No review match</h2><p>Try another question or ID.</p></div>`;
    return;
  }
  if (search) {
    search.placeholder = state.mode === "Vocabulary"
      ? "Concept, notation, CURIE or IRI"
      : "Entity, CURIE or IRI";
    search.setAttribute("aria-label", "Search all loaded entities");
  }
  const sourceFilter = byId("source-filter");
  if (sourceFilter) sourceFilter.hidden = true;
  const searchDefinitions = byId("search-definitions");
  if (searchDefinitions) searchDefinitions.checked = state.searchDefinitions;
  const addEntityButton = document.querySelector('.navigator-row [data-act="add-entity"]');
  if (addEntityButton) addEntityButton.hidden = Boolean(state.project.review);
  byId("entity-list").setAttribute("aria-label", "Workspace entities");
  renderQuickAccess();
  renderNavigatorTree(list);
}

function workbenchRelationMarkup(entity) {
  const rows = semanticRelations(entity.iri);
  const objectRows = rows.filter((row) => (row.direction === "in" ? row.subject : row.object).termType === "NamedNode");
  const literalRows = rows.filter((row) => (row.direction === "in" ? row.subject : row.object).termType === "Literal");
  const renderRow = (row) => {
    const target = row.direction === "in" ? row.subject : row.object;
    const value = target.termType === "NamedNode"
      ? `<button class="entity-button" data-select="${esc(target.value)}">${esc(termLabel(target))}</button>`
      : `<code>${esc(target.value)}</code>`;
    return `<div class="workbench-relation-row"><span>${esc(row.relation)}</span>${value}<b>${row.direction === "in" ? "incoming" : "outgoing"}</b></div>`;
  };
  return `<section class="workbench-page"><header><h2>Asserted relationships</h2><p>${rows.length} direct statements. These are asserted relationships; no reasoner was run.</p></header>
    <h3>Entities</h3><div class="workbench-relation-list">${objectRows.slice(0, state.listLimit).map(renderRow).join("") || `<p class="muted">No named entity relationships.</p>`}</div>
    <h3>Literal values</h3><div class="workbench-relation-list">${literalRows.slice(0, state.listLimit).map(renderRow).join("") || `<p class="muted">No literal values.</p>`}</div>
    ${rows.length > state.listLimit ? `<div class="callout">${state.listLimit} of ${rows.length} relationships shown.<button class="small" data-act="load-more-entities">Load next group</button></div>` : ""}
  </section>`;
}

function workbenchClassificationMarkup(entity, kind) {
  if (kind === "individual") {
    const types = outgoingValues(entity.iri, RDF_TYPE)
      .filter((term) => term.termType === "NamedNode" && term.value !== OWL + "NamedIndividual");
    return `<section class="workbench-page"><header><h2>Classification</h2><p>Asserted classes for this named individual.</p></header>
      <div class="workbench-entity-grid">${types.map((term) => `<button class="workbench-entity-card" data-select="${esc(term.value)}"><span class="entity-kind" data-kind="class">${kindLetter("class")}</span><b>${esc(termLabel(term))}</b><code>${esc(displayIdentifier(term.value))}</code></button>`).join("") || `<p class="muted">No class assertion beyond owl:NamedIndividual.</p>`}</div>
    </section>`;
  }
  if (kind === "class") {
    const members = classMemberEntities(entity.iri);
    return `<section class="workbench-page"><header><h2>Individuals</h2><p>${members.length} named individuals are asserted as this class or one of its subclasses in the loaded workspace.</p></header>
      <div class="workbench-entity-grid">${members.slice(0, state.listLimit).map((item) => `<button class="workbench-entity-card" data-select="${esc(item.iri)}"><span class="entity-kind" data-kind="individual">${kindLetter("individual")}</span><b>${esc(item.label)}</b><code>${esc(displayIdentifier(item.iri))}</code></button>`).join("") || `<p class="muted">No named individuals are asserted as this class or one of its subclasses.</p>`}</div>
      ${members.length > state.listLimit ? `<div class="callout"><b>${state.listLimit} of ${members.length}</b> individuals displayed.<br><button class="small" data-act="load-more-entities">Load next group</button></div>` : ""}
    </section>`;
  }
  const domains = outgoingValues(entity.iri, RDFS_DOMAIN);
  const ranges = outgoingValues(entity.iri, RDFS_RANGE);
  const usages = incomingValues(entity.iri, OWL + "onProperty");
  return `<section class="workbench-page"><header><h2>Property usage</h2><p>Domain, range and restriction usage asserted in the loaded workspace.</p></header>
    <dl class="detail-facts"><dt>Domain</dt><dd>${domains.map((term) => `<button class="entity-button" data-select="${esc(term.value)}">${esc(termLabel(term))}</button>`).join("") || `<span class="muted">Not asserted</span>`}</dd>
    <dt>Range</dt><dd>${ranges.map((term) => `<button class="entity-button" data-select="${esc(term.value)}">${esc(termLabel(term))}</button>`).join("") || `<span class="muted">Not asserted</span>`}</dd>
    <dt>Restrictions</dt><dd>${usages.length}</dd></dl>
  </section>`;
}

function questionsForEntity(iri) {
  return (state.project.review?.questions || []).filter((question) => question.affected_iris.includes(iri));
}

function reviewResponseFields(question) {
  const response = state.project.review.responses[question.question_id] || {
    selected_option: "", answer: "", rationale: "", review_reference: "",
    decision_owner: question.decision_owner_role, status: "open",
  };
  return `<div class="review-response form-grid" data-question-id="${esc(question.question_id)}">
    <label for="review-option-${esc(question.question_id)}">Selected option</label>
    <select id="review-option-${esc(question.question_id)}" name="selected-option" required>
      <option value="">Choose an option</option>
      ${question.options.map((option) => `<option value="${esc(option)}" ${response.selected_option === option ? "selected" : ""}>${esc(option)}</option>`).join("")}
    </select>
    <label for="review-answer-${esc(question.question_id)}">Answer or decision</label>
    <textarea id="review-answer-${esc(question.question_id)}" name="answer" required>${esc(response.answer)}</textarea>
    <label for="review-rationale-${esc(question.question_id)}">Rationale</label>
    <textarea id="review-rationale-${esc(question.question_id)}" name="rationale" required>${esc(response.rationale)}</textarea>
    <label for="review-reference-${esc(question.question_id)}">Review reference</label>
    <input id="review-reference-${esc(question.question_id)}" name="review-reference" value="${esc(response.review_reference)}" required>
    <label for="review-owner-${esc(question.question_id)}">Decision owner identity</label>
    <input id="review-owner-${esc(question.question_id)}" name="decision-owner" value="${esc(response.decision_owner)}" required>
    <label for="review-status-${esc(question.question_id)}">Response status</label>
    <select id="review-status-${esc(question.question_id)}" name="response-status">
      ${["answered", "needs-evidence", "deferred"].map((status) => `<option value="${status}" ${response.status === status ? "selected" : ""}>${esc(status)}</option>`).join("")}
    </select>
    <div></div>
    <button type="button" class="primary" data-act="save-review-response" data-question="${esc(question.question_id)}">Save authenticated response</button>
  </div>`;
}

function reviewQuestionMarkup(question) {
  const response = state.project.review.responses[question.question_id];
  const evidence = question.evidence_ids.map((id) => `<code>${esc(id)}</code>`).join(" ");
  const affected = question.affected_iris.map((iri) => state.indexes.entities.has(iri)
    ? `<button class="chip" data-select="${esc(iri)}">${esc(preferredLabel(iri))}</button>`
    : `<span class="chip external-dependency">${esc(displayIdentifier(iri))} · external evidence</span>`
  ).join("");
  const competency = question.competency_question_ids.map((id) => `<code>${esc(id)}</code>`).join(" ");
  return `<article class="review-question-card">
    <header><span class="chip">${esc(question.priority)}</span><span class="chip">${esc(response?.status || "open")}</span><h2>${esc(question.question)}</h2><code>${esc(question.question_id)}</code></header>
    <section><h3>Context</h3><p>${esc(question.current_evidence)}</p><h3>Why this decision is needed</h3><p>${esc(question.why_needed)}</p></section>
    <section><h3>Options</h3><ol>${question.options.map((option) => `<li>${esc(option)}</li>`).join("")}</ol></section>
    <section><h3>Consequences</h3><p>${esc(question.consequences)}</p><h3>Recommendation</h3><p>${esc(question.recommendation)}</p></section>
    <section><h3>Decision owner</h3><p>${esc(question.decision_owner_role)}</p><h3>Affected terms</h3><div class="chip-row">${affected || `<span class="muted">None named</span>`}</div><h3>Competency questions</h3><p>${competency || "None named"}</p><h3>Evidence</h3><p>${evidence || "None named"}</p></section>
    <section><h3>Owner response</h3>${reviewResponseFields(question)}</section>
  </article>`;
}

function renderReviewOverview() {
  const questions = state.project.review.questions;
  const selected = questions.find((question) => question.question_id === state.reviewQuestionId) || questions[0];
  byId("canvas-title").textContent = `Review · ${state.project.review.package_id}`;
  byId("canvas-summary").textContent = `${questions.length} questions · package ${state.project.review.package_sha256} · review-only`;
  byId("canvas").innerHTML = selected
    ? `<div class="review-workspace">${reviewQuestionMarkup(selected)}</div>`
    : `<div class="empty-state"><h2>No review questions</h2><p>The package has no owner questions.</p></div>`;
}

function renderEntityReviewMarkup(entity) {
  const questions = questionsForEntity(entity.iri);
  if (!questions.length) {
    return `<section class="workbench-page"><header><h2>Review</h2></header><p class="muted">No review questions affect this entity.</p></section>`;
  }
  return `<section class="workbench-page review-entity-page"><header><h2>Review questions</h2><p>${questions.length} package question${questions.length === 1 ? "" : "s"} affect this entity.</p></header>${questions.map((question) => reviewQuestionMarkup(question)).join("")}</section>`;
}

function renderWorkbench() {
  const entity = state.indexes.entities.get(state.selected);
  if (!entity) return;
  const kind = entityKindInSource(entity);
  const tabs = [
    ["overview", "Overview"],
    ["relationships", "Relationships"],
    [kind === "class" ? "individuals" : kind === "individual" ? "classification" : "usage", kind === "class" ? "Individuals" : kind === "individual" ? "Classification" : "Usage"],
    ["turtle", "Turtle"],
  ];
  if (questionsForEntity(entity.iri).length) tabs.splice(3, 0, ["review", "Review"]);
  if (!tabs.some(([id]) => id === state.workbenchTab)) state.workbenchTab = "overview";
  let page = "";
  if (state.workbenchTab === "overview") {
    page = `<div class="details-workbench">${byId("details")?.innerHTML || ""}</div>`;
  } else if (state.workbenchTab === "relationships") {
    page = workbenchRelationMarkup(entity);
  } else if (state.workbenchTab === "review") {
    page = renderEntityReviewMarkup(entity);
  } else if (state.workbenchTab === "turtle") {
    page = `<section class="workbench-page"><header><h2>Asserted Turtle</h2><p>Outgoing statements for the selected entity.</p></header><pre class="raw-turtle">${esc(renderEntityTurtlePreview(entity.iri))}</pre></section>`;
  } else {
    page = workbenchClassificationMarkup(entity, kind);
  }
  byId("canvas-title").innerHTML = renderBreadcrumb(entity.iri);
  const relations = semanticRelations(entity.iri);
  byId("canvas-summary").textContent = `${kind} · ${relations.length} direct asserted relationships · ${entityEditableInScope(entity) ? "editable in active module" : "read-only in active module"}`;
  byId("canvas").innerHTML = `<div class="entity-workbench">
    <nav class="workbench-tabs" aria-label="Selected entity sections">${tabs.map(([id, label]) =>
      `<button class="${state.workbenchTab === id ? "active" : ""}" data-workbench-tab="${id}" aria-pressed="${state.workbenchTab === id}">${label}</button>`
    ).join("")}</nav>
    <div class="workbench-body">${page}</div>
  </div>`;
}

function renderWorkspaceEmpty() {
  const count = scopedModeEntities(state.mode, null).length;
  const noun = state.mode === "TBox" ? "class" : state.mode === "ABox" ? "individual" : state.mode === "RBox" ? "property" : "concept";
  byId("canvas-title").textContent = state.project.title;
  byId("canvas-summary").textContent = `${count} ${noun}${count === 1 ? "" : "s"} across all loaded modules and imports`;
  byId("canvas").innerHTML = `<div class="empty-state workbench-empty"><h2>Choose ${noun === "individual" ? "an" : "a"} ${noun}</h2><p>Start at owl:Thing and expand the workspace-wide hierarchy. Search covers every loaded module and import.</p></div>`;
}

function renderCanvas() {
  state.layout = "list";
  state.graph = null;
  if (state.mode === "Review" && state.project.review) {
    renderReviewOverview();
    return;
  }
  if (state.mode === "Vocabulary" && !state.selected) {
    const vocabulary = vocabularyEntities();
    byId("canvas-title").textContent = `${state.project.title} vocabulary`;
    byId("canvas-summary").textContent = `${vocabulary.concepts} concepts · ${vocabulary.schemes} schemes`;
    renderVocabularyList(vocabulary);
    return;
  }
  if (!state.selected) {
    renderWorkspaceEmpty();
    return;
  }
  renderWorkbench();
}

function ancestorPath(iri) {
  const kind = entityKindInSource(state.indexes.entities.get(iri));
  const step = kind === "class" ? RDFS_SUBCLASS : kind === "individual" ? null : RDFS_SUBPROP;
  const path = [];
  const seen = new Set([iri]);
  let current = iri;
  if (kind === "individual") {
    const type = outgoingValues(iri, RDF_TYPE).find((term) => term.termType === "NamedNode" && state.indexes.entities.has(term.value));
    if (!type) return path;
    path.unshift({ iri: type.value, others: 0 });
    seen.add(type.value);
    current = type.value;
  }
  const predicate = step || RDFS_SUBCLASS;
  while (path.length < 12) {
    const parents = outgoingValues(current, predicate).filter((term) => term.termType === "NamedNode" && !seen.has(term.value));
    if (!parents.length) break;
    path.unshift({ iri: parents[0].value, others: parents.length - 1 });
    seen.add(parents[0].value);
    current = parents[0].value;
  }
  return path;
}

function renderBreadcrumb(iri) {
  const crumbs = ancestorPath(iri).map(({ iri: ancestor, others }) => `<li><button class="crumb" data-select="${esc(ancestor)}" title="${esc(ancestor)}">${esc(preferredLabel(ancestor))}</button>${others ? `<span class="crumb-more" title="${others} more asserted parent(s); see Parents in the details panel">+${others}</span>` : ""}</li>`);
  return `<nav class="breadcrumb" aria-label="Hierarchy path"><ol>${crumbs.join("")}<li aria-current="page"><strong>${esc(preferredLabel(iri))}</strong></li></ol></nav>`;
}

function recentKey() {
  return `ontology-studio:recent:${state.project?.id || "none"}`;
}

function recentEntities() {
  try { return JSON.parse(localStorage.getItem(recentKey()) || "[]"); } catch { return []; }
}

function rememberRecent(iri) {
  const next = [iri, ...recentEntities().filter((item) => item !== iri)].slice(0, 8);
  localStorage.setItem(recentKey(), JSON.stringify(next));
}

function renderQuickAccess() {
  const box = byId("quick-access");
  if (!box || !state.project) return;
  const pinned = Object.keys(state.project.views || {}).filter((iri) => state.indexes.entities.has(iri));
  const recent = recentEntities().filter((iri) => state.indexes.entities.has(iri) && !pinned.includes(iri)).slice(0, 6);
  const visiblePinned = pinned;
  const chips = (items) => items.map((iri) => `<button class="chip quick-chip ${iri === state.selected ? "current" : ""}" data-select="${esc(iri)}" title="${esc(curie(iri))}">${esc(preferredLabel(iri))}</button>`).join("");
  box.hidden = !visiblePinned.length && !recent.length;
  box.innerHTML = `${visiblePinned.length ? `<details class="quick-section" open><summary>Pinned <span>${visiblePinned.length}</span></summary><div class="chip-row">${chips(visiblePinned)}</div></details>` : ""}${recent.length ? `<details class="quick-section" open><summary>Recent <span>${recent.length}</span></summary><div class="chip-row">${chips(recent)}</div></details>` : ""}`;
}

const ONTOLOGY_NODE_WIDTH = 220;

function buildOntologyOverviewModel(models, links) {
  const nodes = new Map();
  const edges = [];
  const workspace = {
    key: "workspace",
    label: state.project.title,
    w: 210,
    h: 92,
    x: 0,
    y: 0,
    kind: "workspace",
    lines: wrapLabel(state.project.title, 23, 3),
    pinned: false,
  };
  nodes.set(workspace.key, workspace);
  const count = Math.max(models.length, 1);
  const radiusX = Math.max(310, 180 + count * 48);
  const radiusY = Math.max(250, 150 + count * 32);
  models.forEach((model, index) => {
    const angle = count === 1 ? Math.PI / 2 : -Math.PI / 2 + index * Math.PI * 2 / count;
    const hub = {
      key: model.id,
      ontologyId: model.id,
      model,
      label: model.label,
      lines: wrapLabel(model.label, 25, 3),
      w: ONTOLOGY_NODE_WIDTH,
      h: 92 + (model.matchedEntities.length ? 20 : 0),
      x: Math.cos(angle) * radiusX,
      y: Math.sin(angle) * radiusY,
      kind: "ontology",
      pinned: false,
    };
    nodes.set(hub.key, hub);
    edges.push({ kind: "workspace", source: workspace.key, target: hub.key });
    const metrics = [
      ["classes", model.classes, "classes"],
      ["properties", model.objectProperties + model.datatypeProperties + model.annotationProperties, "properties"],
      ["individuals", model.individuals, "individuals"],
      ...(model.concepts ? [["concepts", model.concepts, "concepts"]] : []),
    ];
    metrics.forEach(([kind, value, label], metricIndex) => {
      const spoke = {
        key: `${model.id}:metric:${kind}`,
        label,
        value,
        model,
        w: 72,
        h: 45,
        x: hub.x + (metricIndex - (metrics.length - 1) / 2) * 84,
        y: hub.y + 102,
        kind: "metric",
        metric: kind,
        lines: [label],
        pinned: false,
      };
      nodes.set(spoke.key, spoke);
      edges.push({ kind: "spoke", source: hub.key, target: spoke.key });
    });
  });
  for (const link of links) edges.push({ ...link, kind: "ontology" });
  return { selected: "ontology-overview", nodes, edges, view: null, kind: "overview" };
}

function ontologyOverviewLinksMarkup(model) {
  return model.edges.map((edge) => {
    const from = model.nodes.get(edge.source || edge.sourceId);
    const to = model.nodes.get(edge.target || edge.targetId);
    if (!from || !to) return "";
    const sourceKey = edge.source || edge.sourceId;
    const targetKey = edge.target || edge.targetId;
    const [startX, startY] = clipToBox(to.x, to.y, from);
    const [endX, endY] = clipToBox(from.x, from.y, to);
    const className = edge.kind === "ontology" ? "ontology-connection" : edge.kind === "spoke" ? "ontology-spoke-edge" : "ontology-workspace-edge";
    const label = edge.kind === "ontology" ? edge.relations.join(" + ") : "";
    const labelWidth = label.length * 6.2 + 14;
    const labelX = (startX + endX) / 2;
    const labelY = (startY + endY) / 2;
    return `<g class="graph-link" data-source="${esc(sourceKey)}" data-target="${esc(targetKey)}" ${edge.kind === "ontology" ? `data-link-source="${esc(sourceKey)}" data-link-target="${esc(targetKey)}" data-help="ontology-link-evidence" tabindex="0" role="button"` : ""}>
      <path class="graph-edge ${className}" d="M ${startX} ${startY} L ${endX} ${endY}" ${edge.kind === "ontology" ? 'marker-end="url(#arrow)"' : ""}></path>
      ${label ? `<rect class="graph-edge-pill ontology-edge-pill" x="${labelX - labelWidth / 2}" y="${labelY - 10}" width="${labelWidth}" height="20" rx="10"></rect><text class="graph-edge-label" x="${labelX}" y="${labelY + 4}" text-anchor="middle">${label}</text>` : ""}
    </g>`;
  }).join("");
}

function ontologyOverviewNodeMarkup(node) {
  if (node.kind === "workspace") {
    return `<g class="ontology-workspace graph-node" data-node="${esc(node.key)}" transform="translate(${node.x - node.w / 2},${node.y - node.h / 2})" tabindex="0" role="img" aria-label="Workspace ${esc(node.label)}">
      <rect width="${node.w}" height="${node.h}" rx="18"></rect>
      <text class="ontology-eyebrow" x="18" y="24">WORKSPACE</text>
      <text class="graph-node-label" x="18" y="51">${node.lines.map((line, index) => `<tspan x="18" dy="${index ? 17 : 0}">${esc(line)}</tspan>`).join("")}</text>
      <text class="ontology-node-meta" x="18" y="${node.h - 15}">${state.project.modules.length} modules · ${state.project.imports.length} imports</text>
    </g>`;
  }
  if (node.kind === "metric") {
    return `<g class="ontology-spoke" data-node="${esc(node.key)}" transform="translate(${node.x - node.w / 2},${node.y - node.h / 2})">
      <rect width="${node.w}" height="${node.h}" rx="22"></rect>
      <text class="ontology-spoke-value" x="${node.w / 2}" y="20" text-anchor="middle">${node.value}</text>
      <text class="ontology-spoke-label" x="${node.w / 2}" y="35" text-anchor="middle">${esc(node.label)}</text>
    </g>`;
  }
  const matchText = node.model.matchedEntities.length
    ? `${node.model.matchedEntities.length} match${node.model.matchedEntities.length === 1 ? "" : "es"}`
    : `${node.model.connections} ${node.model.connections === 1 ? "connection" : "connections"}`;
  return `<g class="graph-node ontology-hub" data-ontology="${esc(node.ontologyId)}" data-node="${esc(node.key)}" data-help="select-ontology" transform="translate(${node.x - node.w / 2},${node.y - node.h / 2})" tabindex="0" role="button" aria-label="${esc(`Open ${node.label}`)}">
      <title>${esc(`${node.label}\n${node.model.iri || node.model.name}`)}</title>
      <rect width="${node.w}" height="${node.h}" rx="18"></rect>
      <text class="ontology-eyebrow" x="16" y="23">${esc(node.model.role.label.toUpperCase())}</text>
      <text class="graph-node-label" x="16" y="48">${node.lines.map((line, index) => `<tspan x="16" dy="${index ? 16 : 0}">${esc(line)}</tspan>`).join("")}</text>
      <text class="ontology-node-meta" x="16" y="${node.h - 16}">${esc(matchText)} · Open hierarchy →</text>
    </g>`;
}

function renderOntologyOverview(models, links, unresolved = []) {
  const canvas = byId("canvas");
  const model = buildOntologyOverviewModel(models, links);
  const viewport = canvasGraphViewport(canvas);
  model.view = fitGraphView(model, viewport.width, viewport.height, viewport.fullWidth, viewport.fullHeight);
  state.graph = model;
  canvas.innerHTML = `<svg class="graph ontology-map" viewBox="${model.view.x} ${model.view.y} ${model.view.w} ${model.view.h}" role="group" tabindex="0" aria-label="Ontology map. The workspace connects to ontology sources; grouped connection labels summarize the asserted evidence.">
    <defs><marker id="arrow" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L10,5 L0,10 Z"></path></marker><pattern id="graph-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r="1.2"></circle></pattern></defs>
    <rect class="graph-backdrop" x="-50000" y="-50000" width="100000" height="100000" fill="url(#graph-dots)"></rect>
    <g class="graph-links">${ontologyOverviewLinksMarkup(model)}</g>
    <g class="ontology-nodes">${[...model.nodes.values()].map(ontologyOverviewNodeMarkup).join("")}</g>
  </svg><div class="graph-hint" aria-hidden="true">Select an ontology hub · Drag to pan · Scroll to zoom · Search can find a term inside any ontology</div>`;
}

function renderOntologyOverviewList(models, links, unresolved = []) {
  state.graph = null;
  const linksById = new Map();
  for (const link of links) {
    if (!linksById.has(link.sourceId)) linksById.set(link.sourceId, []);
    if (!linksById.has(link.targetId)) linksById.set(link.targetId, []);
    linksById.get(link.sourceId).push(link);
    linksById.get(link.targetId).push(link);
  }
  byId("canvas").innerHTML = `<div class="ontology-card-grid">${models.map((model) => `<article class="ontology-card">
    <div class="ontology-card-header"><div class="badge ${model.imported ? "" : "local"}">${esc(model.role.label)}</div>${model.unresolved.length ? `<span class="badge warning">${model.unresolved.length} unresolved</span>` : ""}</div>
    <h2>${esc(model.label)}</h2>
    <p class="ontology-card-iri">${esc(model.iri || model.name)}</p>
    <div class="ontology-card-counts"><span><b>${model.classes}</b> classes</span><span><b>${model.objectProperties + model.datatypeProperties + model.annotationProperties}</b> properties</span><span><b>${model.individuals}</b> individuals</span><span><b>${model.concepts}</b> concepts</span></div>
    ${model.matchedEntities.length ? `<p class="ontology-card-match">Contains ${model.matchedEntities.length} matching ${model.matchedEntities.length === 1 ? "entity" : "entities"}</p>` : ""}
    <button class="primary" data-ontology="${esc(model.id)}">${model.role.id === "value-vocabulary" ? "Browse vocabulary" : "Open source"}</button>
    ${(linksById.get(model.id) || []).length ? `<details class="source-evidence"><summary>${(linksById.get(model.id) || []).length} meaningful connections</summary>${renderOntologyLinkEvidence(linksById.get(model.id) || [])}</details>` : ""}
    ${model.unresolved.length ? `<details class="source-evidence warning"><summary>${model.unresolved.length} unresolved ${model.unresolved.length === 1 ? "dependency" : "dependencies"}</summary>${model.unresolved.map((item) => `<div class="evidence-row"><code>${esc(curie(item.targetIri))}</code><span>${esc(item.reason)}</span><button class="small" data-act="import">Import or locate</button></div>`).join("")}</details>` : ""}
  </article>`).join("")}</div>`;
}

function renderOntologyLinkEvidence(links) {
  return [...new Map(links.map((link) => [`${link.sourceId}|${link.targetId}`, link])).values()]
    .map((link) => {
      const source = state.indexes.ontologySources.get(link.sourceId);
      const target = state.indexes.ontologySources.get(link.targetId);
      return `<div class="evidence-row"><b>${esc(source?.label || link.sourceId)} → ${esc(target?.label || link.targetId)}</b>${link.evidence.map((item) =>
        `<span>${esc(item.relation)} · ${item.count} asserted ${item.count === 1 ? "statement" : "statements"}</span>`
      ).join("")}<button class="small" data-link-source="${esc(link.sourceId)}" data-link-target="${esc(link.targetId)}" data-help="ontology-link-evidence">Inspect evidence</button></div>`;
    }).join("");
}

function openOntologyLinkEvidence(sourceId, targetId) {
  const link = ontologySourceModels().links.find((item) => item.sourceId === sourceId && item.targetId === targetId);
  if (!link) return;
  const source = state.indexes.ontologySources.get(sourceId);
  const target = state.indexes.ontologySources.get(targetId);
  openModal("Connection evidence", `
    <div class="callout"><b>${esc(source?.label || sourceId)} → ${esc(target?.label || targetId)}</b><br>
      Repeated assertions are grouped by predicate. These are asserted relationships, not inferences.</div>
    ${link.evidence.map((item) => `<section class="detail-section"><h3>${esc(curie(item.predicate))} · ${item.count}</h3>
      <div class="evidence-assertions">${item.assertions.map((row) => `<code>${esc(curie(row.subject))} ${esc(curie(row.predicate))} ${esc(curie(row.object))} .</code>`).join("")}</div>
      ${item.count > item.assertions.length ? `<p class="muted">${item.count - item.assertions.length} additional assertions omitted from this preview.</p>` : ""}
    </section>`).join("")}`,
    '<button value="cancel">Close</button>');
}

function buildOntologyHierarchyGraph(hierarchy) {
  const nodes = new Map();
  const groups = new Map();
  for (const item of hierarchy.nodes) {
    const lines = wrapLabel(item.label, 23, 3);
    const node = {
      key: item.iri,
      iri: item.iri,
      label: item.label,
      lines,
      w: 190,
      h: 50 + lines.length * 16,
      x: 0,
      y: 0,
      selected: state.selected === item.iri,
      searchMatch: item.isMatch,
      external: item.external,
      externalRelations: item.externalRelations,
    };
    nodes.set(node.key, node);
    if (!groups.has(item.depth)) groups.set(item.depth, []);
    groups.get(item.depth).push(node);
  }
  let y = 0;
  for (const [depth, group] of [...groups].sort((a, b) => a[0] - b[0])) {
    const perRow = 7;
    const rowCount = Math.ceil(group.length / perRow) || 1;
    for (let row = 0; row < rowCount; row += 1) {
      const items = group.slice(row * perRow, (row + 1) * perRow);
      const width = items.reduce((sum, node) => sum + node.w, 0) + Math.max(0, items.length - 1) * 34;
      let x = -width / 2;
      for (const node of items) {
        node.x = x + node.w / 2;
        node.y = y;
        x += node.w + 34;
      }
      y += 112;
    }
    y += 76;
  }
  const edges = hierarchy.edges.map((edge) => ({
    source: edge.child,
    target: edge.parent,
    row: { relation: edge.relation, predicate: { value: edge.predicate } },
  }));
  return { selected: state.selectedOntology, nodes, edges, view: null, kind: "hierarchy" };
}

function renderOntologyHierarchyGraph(hierarchy) {
  const canvas = byId("canvas");
  if (!hierarchy.nodes.length) {
    state.graph = null;
    canvas.innerHTML = `<div class="empty-state"><h2>${state.search ? "No class match" : "No classes yet"}</h2><p>${state.search ? "Try a shorter label, CURIE or IRI." : "This ontology source contains no named classes."}</p></div>`;
    return;
  }
  const model = buildOntologyHierarchyGraph(hierarchy);
  const viewport = canvasGraphViewport(canvas);
  model.view = fitGraphView(model, viewport.width, viewport.height, viewport.fullWidth, viewport.fullHeight);
  state.graph = model;
  canvas.innerHTML = `<svg class="graph ontology-hierarchy" viewBox="${model.view.x} ${model.view.y} ${model.view.w} ${model.view.h}" role="group" tabindex="0" aria-label="Class hierarchy for ${esc(state.indexes.ontologySources.get(state.selectedOntology)?.label || "selected ontology")}">
    <defs><marker id="arrow" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L10,5 L0,10 Z"></path></marker><pattern id="graph-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r="1.2"></circle></pattern></defs>
    <rect class="graph-backdrop" x="-50000" y="-50000" width="100000" height="100000" fill="url(#graph-dots)"></rect>
    <g class="graph-links">${graphLinksMarkup(model)}</g>
    <g class="graph-nodes">${[...model.nodes.values()].map(graphNodeMarkup).join("")}</g>
  </svg><div class="graph-hint" aria-hidden="true">Parents above · Select a class for details · Search adds only matching classes and their ancestors</div>`;
}

function renderOntologyHierarchyList(hierarchy) {
  state.graph = null;
  byId("canvas").innerHTML = `<div class="hierarchy-list">${hierarchy.nodes.length ? hierarchy.nodes.map((node) => `<button class="hierarchy-row ${node.iri === state.selected ? "selected" : ""} ${node.isMatch && state.search ? "match" : ""}" data-select="${esc(node.iri)}" style="--depth:${Math.min(node.depth, 12)}">
    <span class="hierarchy-branch" aria-hidden="true"></span>
    <span class="hierarchy-label"><b>${esc(node.label)}</b><code>${esc(curie(node.iri))}</code></span>
    ${node.external ? `<span class="badge external-badge">External source</span>` : ""}
  </button>`).join("") : `<div class="empty-state"><h2>No classes</h2><p>This source does not contain a named OWL class.</p></div>`}</div>`;
}

function renderVocabularyList(vocabulary) {
  state.graph = null;
  byId("canvas").innerHTML = `<div class="vocabulary-list" role="listbox" aria-label="Vocabulary concepts and schemes">
    ${vocabulary.rows.length ? vocabulary.rows.map((entity) => {
      const kind = entityKindInSource(entity);
      const schemes = outgoingValues(entity.iri, SKOS_IN_SCHEME)
        .filter((term) => term.termType === "NamedNode")
        .map((term) => preferredLabel(term.value));
      const notations = (entity.notations || []).map((item) => item.value).join(", ");
      return `<button class="vocabulary-row ${state.selected === entity.iri ? "selected" : ""}" data-select="${esc(entity.iri)}" role="option" aria-selected="${state.selected === entity.iri}">
        <span class="entity-kind ${entityEditableInScope(entity) ? "" : "imported"}" data-kind="${kind}">${kindLetter(kind)}</span>
        <span class="vocabulary-copy">
          <b>${esc(entity.label)}</b>
          <code>${esc(curie(entity.iri))}</code>
          <span>${esc(schemes.length ? `In ${schemes.join(", ")}` : kind === "conceptScheme" ? "Concept scheme" : "No scheme asserted")}</span>
        </span>
        ${notations ? `<code class="vocabulary-notation">${esc(notations)}</code>` : `<span class="badge">${kind === "conceptScheme" ? "scheme" : "concept"}</span>`}
      </button>`;
    }).join("") : `<div class="empty-state"><h2>No vocabulary match</h2><p>${state.search ? "Try another preferred label, alternate label, notation, CURIE or IRI." : "This source contains no SKOS concepts or concept schemes."}</p></div>`}
    ${vocabulary.truncated ? `<div class="load-more-row"><b>${vocabulary.rows.length} of ${vocabulary.total}</b> vocabulary entries shown.<button class="small" data-act="load-more-entities">Load next group</button></div>` : ""}
  </div>`;
}

function renderRelationList(rows) {
  const endpoint = (row) => row.direction === "in" ? row.subject : row.object;
  const semanticRows = rows.filter((row) => endpoint(row).termType === "NamedNode");
  const metadataRows = rows.filter((row) => endpoint(row).termType === "Literal");
  const semanticGroups = new Map();
  for (const row of semanticRows) {
    if (!semanticGroups.has(row.relation)) semanticGroups.set(row.relation, []);
    semanticGroups.get(row.relation).push(row);
  }
  byId("canvas").innerHTML = `<div class="relation-list">${
    semanticGroups.size ? `<section class="relation-section"><div class="relation-section-title"><h2>Relationships</h2><span>${semanticRows.length}</span></div>${[...semanticGroups].map(([name, items]) => `<section class="relation-group"><h3 title="${esc(items[0].predicate.value)}">${esc(name)}</h3>${items.map((row) => {
      const other = endpoint(row);
      const label = preferredLabel(other.value);
      return `<div class="relation-row">
        <span>${!state.indexes.entities.has(other.value)
          ? `<button class="entity-button" data-act="import">${esc(label)}</button><span class="external-dependency">External dependency not loaded</span>`
          : `<button class="entity-button" data-select="${esc(other.value)}">${esc(label)}</button>`}</span>
        <span class="badge">${row.direction === "in" ? "incoming" : "outgoing"}</span>
      </div>`;
    }).join("")}</section>`).join("")}</section>` : ""
  }${
    metadataRows.length ? `<section class="relation-section"><div class="relation-section-title"><h2>Source metadata</h2><span>${metadataRows.length}</span></div><div class="relation-metadata">${metadataRows.map((row) => {
      const value = endpoint(row).value;
      return `<div class="relation-metadata-row"><span title="${esc(row.predicate.value)}">${esc(row.relation)}</span><code>${esc(value)}</code></div>`;
    }).join("")}</div></section>` : ""
  }${
    !semanticRows.length && !metadataRows.length ? `<div class="empty-state"><h2>No relationships</h2><p>This entity has no direct asserted relationships in the loaded sources.</p></div>` : ""
  }</div>`;
}

const GRAPH_NODE_WIDTH = 200;
const GRAPH_HIERARCHY = new Set(["subClassOf", "subPropertyOf", "type"]);

function wrapLabel(text, maxChars = 24, maxLines = 3) {
  const words = String(text ?? "").split(/\s+/).filter(Boolean)
    .flatMap((word) => word.length > maxChars ? word.match(new RegExp(`.{1,${maxChars}}`, "g")) : [word]);
  const lines = [];
  for (const word of words) {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} ${word}`.length <= maxChars) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, maxChars - 1)}…`;
  }
  return lines.length ? lines : [""];
}

// A compact identifier for a node; the elision is explicit and the full IRI stays in the tooltip and details.
function graphMeta(iri) {
  if (!iri) return "class expression";
  return truncate(displayIdentifier(iri), 26);
}

function graphNodeMeta(node) {
  const status = node.unresolved
    ? " · external dependency not loaded"
    : node.external
      ? " · external context"
      : node.externalRelations
        ? ` · ${node.externalRelations} cross-source`
        : "";
  return truncate(`${graphMeta(node.iri)}${status}`, 26);
}

function layoutStoreKey() {
  return `ontology-studio:layout:${state.project?.id || "none"}`;
}

function savedLayouts() {
  try { return JSON.parse(localStorage.getItem(layoutStoreKey()) || "{}"); } catch { return {}; }
}

const saveGraphLayout = debounce(() => {
  if (!state.graph) return;
  const positions = Object.fromEntries([...state.graph.nodes.values()]
    .filter((node) => node.pinned && node.iri)
    .map((node) => [node.key, [Math.round(node.x), Math.round(node.y)]]));
  const layouts = savedLayouts();
  delete layouts[state.graph.selected];
  if (Object.keys(positions).length) layouts[state.graph.selected] = positions;
  const keys = Object.keys(layouts);
  for (const stale of keys.slice(0, Math.max(0, keys.length - 100))) delete layouts[stale];
  localStorage.setItem(layoutStoreKey(), JSON.stringify(layouts));
}, 250);

function forgetGraphLayout(iri) {
  const layouts = savedLayouts();
  delete layouts[iri];
  localStorage.setItem(layoutStoreKey(), JSON.stringify(layouts));
}

function individualCardFacts(types, rows) {
  const outgoing = rows.filter((row) => row.direction === "out");
  const facts = {
    types: types
      .filter((term) => term.termType === "NamedNode" && term.value !== OWL + "NamedIndividual")
      .map((term) => termLabel(term)),
    objectProperties: outgoing
      .filter((row) => individualCardFactKind(row) === "objectProperties")
      .map((row) => ({ label: row.relation, value: termLabel(row.object), iri: row.object.value })),
    datatypeProperties: outgoing
      .filter((row) => individualCardFactKind(row) === "datatypeProperties")
      .map((row) => ({ label: row.relation, value: row.object.value, iri: "" })),
  };
  facts.sections = [
    ["OBJECT PROPERTIES", facts.objectProperties],
    ["DATA PROPERTIES", facts.datatypeProperties],
  ].filter(([, items]) => items.length);
  facts.showTypeLine = facts.types.length > 0;
  return facts;
}

function individualCardFactKind(row) {
  const kind = entityKind(state.indexes.entities.get(row.predicate.value));
  if (kind === "objectProperty" && row.object.termType === "NamedNode") return "objectProperties";
  if (kind === "datatypeProperty" && row.object.termType === "Literal") return "datatypeProperties";
  return "";
}

function entityCardFacts(kind, types, rows) {
  if (kind === "individual") return individualCardFacts(types, rows);
  const relationships = rows
    .filter((row) => (row.direction === "out" ? row.object : row.subject).termType === "NamedNode")
    .map((row) => {
      const target = row.direction === "out" ? row.object : row.subject;
      return { label: row.relation, value: termLabel(target), iri: target.value, direction: row.direction };
    });
  const values = rows
    .filter((row) => (row.direction === "out" ? row.object : row.subject).termType === "Literal")
    .map((row) => {
      const target = row.direction === "out" ? row.object : row.subject;
      return { label: row.relation, value: target.value, iri: "", direction: row.direction };
    });
  return {
    types: [],
    showTypeLine: true,
    relationships,
    values,
    sections: [
      ["RELATIONSHIPS", relationships],
      ["VALUES", values],
    ].filter(([, items]) => items.length),
  };
}

function cardEmbedsRow(kind, row) {
  if (kind !== "individual") return ["NamedNode", "Literal"].includes((row.direction === "out" ? row.object : row.subject).termType);
  return row.direction === "out" && Boolean(individualCardFactKind(row));
}

function graphCardHeight(facts) {
  const rowPitch = facts.sections.some(([, items]) => items.length > 12) ? 16 : 19;
  const groupHeight = (items) => items.length ? 20 + Math.min(items.length, 18) * rowPitch : 0;
  const omitted = facts.sections.some(([, items]) => items.length > 18);
  return 76
    + (facts.showTypeLine ? 20 : 0)
    + facts.sections.reduce((sum, [, items]) => sum + groupHeight(items), 0)
    + (omitted ? 18 : 0);
}

function buildGraphModel(rows) {
  const previous = state.graph?.selected === state.selected ? state.graph : null;
  const nodes = new Map();
  const addNode = (key, iri, label, extra = {}) => {
    const lines = wrapLabel(label, 24, iri ? 3 : 4);
    nodes.set(key, { key, iri, label, lines, w: GRAPH_NODE_WIDTH, h: 46 + lines.length * 17, x: 0, y: 0, ...extra });
  };
  const selectedEntity = state.indexes.entities.get(state.selected);
  const selectedKind = selectedEntity ? entityKindInSource(selectedEntity) : "unknown";
  const facts = selectedEntity
    ? entityCardFacts(selectedKind, outgoingValues(state.selected, RDF_TYPE), rows)
    : null;
  addNode(state.selected, state.selected, preferredLabel(state.selected), facts ? {
    selected: true,
    facts,
    w: 360,
    h: graphCardHeight(facts),
  } : { selected: true });
  const groups = { up: [], down: [], left: [], right: [] };
  const edges = [];
  rows
    .filter((row) => !(
      facts
      && cardEmbedsRow(selectedKind, row)
    ) && (row.object.termType !== "Literal" || row.relation.includes("expression") || row.relation === "restriction"))
    .forEach((row, index) => {
      const other = row.direction === "in" ? row.subject : row.object;
      const named = other.termType === "NamedNode";
      const key = named ? other.value : `literal:${index}:${other.value}`;
      if (!nodes.has(key)) {
        const entity = named ? state.indexes.entities.get(other.value) : null;
        addNode(key, named ? other.value : null, named ? entity?.label || preferredLabel(other.value) : other.value, {
          unresolved: Boolean(named && !entity),
        });
        const hierarchy = GRAPH_HIERARCHY.has(row.relation);
        groups[hierarchy ? (row.direction === "out" ? "up" : "down") : (row.direction === "out" ? "right" : "left")].push(nodes.get(key));
      }
      edges.push({ row, source: row.direction === "in" ? key : state.selected, target: row.direction === "in" ? state.selected : key });
    });
  layoutGraph(nodes.get(state.selected), groups);
  const stored = previous ? null : savedLayouts()[state.selected];
  for (const node of nodes.values()) {
    const moved = previous?.nodes.get(node.key);
    if (moved?.pinned) Object.assign(node, { x: moved.x, y: moved.y, pinned: true });
    else if (stored?.[node.key]) Object.assign(node, { x: stored[node.key][0], y: stored[node.key][1], pinned: true });
  }
  return { selected: state.selected, nodes, edges, view: previous?.view || null };
}

function layoutGraph(center, groups) {
  const gapX = 28;
  const gapY = 22;
  const stackColumn = (items, side) => {
    const perColumn = 6;
    let tallest = 0;
    for (let start = 0; start < items.length; start += perColumn) {
      const column = items.slice(start, start + perColumn);
      const total = column.reduce((sum, node) => sum + node.h, 0) + gapY * (column.length - 1);
      tallest = Math.max(tallest, total);
      let y = -total / 2;
      const x = side * (GRAPH_NODE_WIDTH + 130 + (start / perColumn) * (GRAPH_NODE_WIDTH + 48));
      for (const node of column) {
        node.x = x;
        node.y = y + node.h / 2;
        y += node.h + gapY;
      }
    }
    return tallest;
  };
  const sideHalf = Math.max(center.h, stackColumn(groups.left, -1), stackColumn(groups.right, 1)) / 2;
  const stackRows = (items, direction) => {
    const perRow = 5;
    let offset = sideHalf + 84;
    for (let start = 0; start < items.length; start += perRow) {
      const row = items.slice(start, start + perRow);
      const rowHeight = Math.max(...row.map((node) => node.h));
      const width = row.length * GRAPH_NODE_WIDTH + (row.length - 1) * gapX;
      row.forEach((node, index) => {
        node.x = -width / 2 + GRAPH_NODE_WIDTH / 2 + index * (GRAPH_NODE_WIDTH + gapX);
        node.y = direction * (offset + rowHeight / 2);
      });
      offset += rowHeight + 70;
    }
  };
  stackRows(groups.up, -1);
  stackRows(groups.down, 1);
}

function clipToBox(fromX, fromY, node) {
  const dx = fromX - node.x;
  const dy = fromY - node.y;
  const scale = Math.min(dx ? (node.w / 2 + 4) / Math.abs(dx) : Infinity, dy ? (node.h / 2 + 4) / Math.abs(dy) : Infinity, 1);
  return [node.x + dx * scale, node.y + dy * scale];
}

function graphLinksMarkup(model) {
  return model.edges.map(({ row, source, target }) => {
    const from = model.nodes.get(source);
    const to = model.nodes.get(target);
    const [startX, startY] = clipToBox(to.x, to.y, from);
    const [endX, endY] = clipToBox(from.x, from.y, to);
    const label = row.relation;
    const neighbour = source === model.selected ? to : from;
    const t = neighbour === to ? 0.6 : 0.4;
    const labelX = startX + (endX - startX) * t;
    const labelY = startY + (endY - startY) * t;
    const labelWidth = label.length * 6.4 + 14;
    return `<g class="graph-link">
      <path class="graph-edge" d="M ${startX} ${startY} L ${endX} ${endY}" marker-end="url(#arrow)"></path>
      <path class="graph-edge-hit" d="M ${startX} ${startY} L ${endX} ${endY}" data-edge="${esc(row.predicate.value)}" tabindex="0" aria-label="${esc(`${from.label} ${label} ${to.label}`)}"></path>
      <rect class="graph-edge-pill" x="${labelX - labelWidth / 2}" y="${labelY - 10}" width="${labelWidth}" height="20" rx="10"></rect>
      <text class="graph-edge-label" x="${labelX}" y="${labelY + 4}" text-anchor="middle">${esc(label)}</text>
    </g>`;
  }).join("");
}

function graphNodeMarkup(node) {
  const entity = node.iri ? state.indexes.entities.get(node.iri) : null;
  const kind = entity ? (node.external ? entityKind(entity) : entityKindInSource(entity)) : node.iri ? "unknown" : "expression";
  const title = node.iri ? `${node.label}\n${node.iri}` : node.label;
  const editable = entityEditableInScope(entity);
  const kindLabel = ({
    class: "CLASS",
    objectProperty: "OBJECT PROPERTY",
    datatypeProperty: "DATATYPE PROPERTY",
    annotationProperty: "ANNOTATION PROPERTY",
    individual: "INDIVIDUAL",
  })[kind] || "ENTITY";
  const record = node.facts ? `<g class="graph-record">
      <text class="graph-card-eyebrow" x="14" y="18">${kindLabel} · ${editable ? "EDITABLE LOCAL" : "READ-ONLY IMPORT"}</text>
      <text class="graph-node-label" x="14" y="40">${esc(truncate(node.label, 45))}</text>
      ${node.facts.showTypeLine ? `<text class="graph-card-type" x="14" y="60"><tspan class="graph-card-type-prefix">TYPE</tspan><tspan dx="9">${esc(truncate(node.facts.types.length ? node.facts.types.join(", ") : kindLabel.toLowerCase(), 46))}</tspan></text>` : ""}
      ${graphCardSectionsMarkup(node)}
      <text class="graph-node-meta" x="14" y="${node.h - 12}">${esc(graphMeta(node.iri))}</text>
    </g>` : `<text class="graph-node-label" x="14" y="24">${node.lines.map((line, index) => `<tspan x="14" dy="${index ? 17 : 0}">${esc(line)}</tspan>`).join("")}</text>
      <text class="graph-node-meta" x="14" y="${node.h - 14}">${esc(graphNodeMeta(node))}</text>`;
  return `<g class="graph-node ${node.facts ? "record-card" : ""} ${node.selected ? "selected" : ""} ${node.searchMatch ? "search-match" : ""} ${node.external ? "external-context" : ""} ${node.unresolved ? "unresolved-context" : editable ? "" : "imported"}" data-kind="${kind}" data-node="${esc(node.key)}" data-select="${esc(node.unresolved ? "" : node.iri || "")}" ${node.unresolved ? `data-unresolved="${esc(node.iri)}"` : ""} data-help="relation-node" tabindex="0" role="button" aria-label="${esc(`${node.label}, ${kind}${node.unresolved ? ", external dependency not loaded" : node.external ? ", related external ontology" : editable ? "" : ", imported"}`)}" transform="translate(${node.x - node.w / 2},${node.y - node.h / 2})">
      <title>${esc(title)}</title>
      <rect width="${node.w}" height="${node.h}" rx="10"></rect>
      ${record}
    </g>`;
}

function graphCardSectionsMarkup(node) {
  const sections = node.facts.sections;
  const rowPitch = sections.some(([, items]) => items.length > 12) ? 16 : 19;
  let y = node.facts.showTypeLine ? 80 : 62;
  return sections.map(([heading, items]) => {
    const section = `<text class="graph-card-section" x="14" y="${y}">${heading}</text>${items.slice(0, 18).map((item, index) => {
      const rowY = y + 18 + index * rowPitch;
      const unresolved = Boolean(item.iri && !state.indexes.entities.has(item.iri));
      const selectable = item.iri
        ? unresolved
          ? ` data-card-import="true" data-select="" data-act="import" tabindex="0" role="button" aria-label="${esc(`${item.label} ${item.value}, external dependency not loaded. Import it.`)}"`
          : ` data-card-select="${esc(item.iri)}" data-select="${esc(item.iri)}" tabindex="0" role="button" aria-label="${esc(`${item.label} ${item.value}`)}"`
        : "";
      return `<g class="graph-card-fact${unresolved ? " unresolved" : ""}"${selectable}>
        <rect class="graph-card-fact-hit" x="8" y="${rowY - 14}" width="344" height="18" rx="4"></rect>
        <text class="graph-card-row" x="14" y="${rowY}"><tspan class="graph-card-relation">${esc(truncate(item.label, 22))}</tspan><tspan dx="7">${item.direction === "in" ? "←" : "→"} ${esc(truncate(item.value, unresolved ? 16 : 25))}${unresolved ? " · not loaded" : ""}</tspan></text>
      </g>`;
    }).join("")}`;
    y += 20 + Math.min(items.length, 18) * rowPitch;
    return section;
  }).join("") + (sections.some(([, items]) => items.length > 18)
    ? `<text class="graph-card-more" x="14" y="${node.h - 30}">Additional facts available in List view</text>`
    : "");
}

function fitGraphView(model, width, height, renderWidth = width, renderHeight = height) {
  const nodes = [...model.nodes.values()];
  if (!nodes.length) return { x: -width / 2, y: -renderHeight / 2, w: renderWidth, h: renderHeight };
  const padding = nodes.some((node) => node.facts) ? 24 : 48;
  const minX = Math.min(...nodes.map((node) => node.x - node.w / 2)) - padding;
  const maxX = Math.max(...nodes.map((node) => node.x + node.w / 2)) + padding;
  const minY = Math.min(...nodes.map((node) => node.y - node.h / 2)) - padding;
  const maxY = Math.max(...nodes.map((node) => node.y + node.h / 2)) + padding;
  const scale = Math.max((maxX - minX) / Math.max(width, 1), (maxY - minY) / Math.max(height, 1), 1);
  const w = renderWidth * scale;
  const h = renderHeight * scale;
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  return {
    x: centerX - (width / renderWidth) * w / 2,
    y: centerY - h / 2,
    w,
    h,
  };
}

function canvasGraphViewport(canvas) {
  const fullWidth = canvas.clientWidth || 680;
  const fullHeight = canvas.clientHeight || 520;
  let width = fullWidth;
  const height = fullHeight;
  const details = byId("details");
  if (window.matchMedia?.("(max-width:1100px)").matches
    && details
    && !details.classList.contains("closed")
    && getComputedStyle(details).display !== "none") {
    width = Math.max(280, width - details.getBoundingClientRect().width - 16);
  }
  return { width, height, fullWidth, fullHeight };
}

function graphLayoutReadable(model, width, height) {
  const nodes = [...model.nodes.values()].filter((node) => node.kind !== "metric");
  if (!nodes.length) return true;
  const view = fitGraphView(model, width, height);
  const minimumNodeWidth = Math.min(...nodes.map((node) => node.w));
  return minimumNodeWidth * width / view.w >= 150;
}

function defaultListLayout(context, data = {}) {
  const viewportWidth = typeof innerWidth === "number" ? innerWidth : 1024;
  const narrow = viewportWidth <= 760;
  const unreadableGraph = Boolean(data.graph && !graphLayoutReadable(
    data.graph,
    data.width || viewportWidth,
    data.height || 560
  ));
  if (context === "overview") {
    return narrow
      || (data.models?.length || 0) > 8
      || (data.links?.length || 0) > 18
      || (data.unresolved?.length || 0) > 6
      || unreadableGraph;
  }
  if (context === "hierarchy") return narrow || (data.classCount || 0) > 64 || unreadableGraph;
  if (context === "relationships") return narrow || unreadableGraph;
  if (context === "vocabulary") return narrow || (data.total || 0) > 24;
  return narrow;
}

function focusGraphSelection() {
  const node = state.graph?.nodes.get(state.selected);
  if (!node || !state.graph.view) return false;
  const canvas = byId("canvas");
  const viewport = canvasGraphViewport(canvas);
  state.graph.view = {
    x: node.x - viewport.width / 2,
    y: node.y - viewport.fullHeight / 2,
    w: viewport.fullWidth,
    h: viewport.fullHeight,
  };
  applyGraphView();
  return true;
}

function applyGraphView() {
  const svg = byId("canvas").querySelector("svg");
  const view = state.graph?.view;
  if (svg && view) svg.setAttribute("viewBox", `${view.x} ${view.y} ${view.w} ${view.h}`);
}

function zoomGraph(factor, originX, originY) {
  const view = state.graph?.view;
  if (!view) return;
  const w = Math.min(Math.max(view.w * factor, 240), 12000);
  const ratio = w / view.w;
  const ox = originX ?? view.x + view.w / 2;
  const oy = originY ?? view.y + view.h / 2;
  state.graph.view = { x: ox - (ox - view.x) * ratio, y: oy - (oy - view.y) * ratio, w, h: view.h * ratio };
  applyGraphView();
}

function panGraph(dx, dy) {
  const view = state.graph?.view;
  if (!view) return;
  state.graph.view = { ...view, x: view.x + dx, y: view.y + dy };
  applyGraphView();
}

function moveGraphNode(key, x, y) {
  const node = state.graph?.nodes.get(key);
  if (!node) return;
  Object.assign(node, { x, y, pinned: true });
  saveGraphLayout();
  const canvas = byId("canvas");
  canvas.querySelector(`[data-node="${CSS.escape(key)}"]`)?.setAttribute("transform", `translate(${x - node.w / 2},${y - node.h / 2})`);
  const links = canvas.querySelector(".graph-links");
  if (links) {
    links.innerHTML = state.graph.kind === "overview"
      ? ontologyOverviewLinksMarkup(state.graph)
      : graphLinksMarkup(state.graph);
  }
}

function renderGraph(rows) {
  const canvas = byId("canvas");
  const viewport = canvasGraphViewport(canvas);
  const model = buildGraphModel(rows);
  model.view = model.view || fitGraphView(model, viewport.width, viewport.height, viewport.fullWidth, viewport.fullHeight);
  state.graph = model;
  canvas.innerHTML = `<svg class="graph" viewBox="${model.view.x} ${model.view.y} ${model.view.w} ${model.view.h}" role="group" tabindex="0" aria-label="Asserted relationships around ${esc(preferredLabel(state.selected))}. Drag or use arrow keys to pan, scroll or press plus and minus to zoom, drag a node or move it with arrow keys to rearrange.">
    <defs>
      <marker id="arrow" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L10,5 L0,10 Z"></path></marker>
      <pattern id="graph-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r="1.2"></circle></pattern>
    </defs>
    <rect class="graph-backdrop" x="-50000" y="-50000" width="100000" height="100000" fill="url(#graph-dots)"></rect>
    <g class="graph-links">${graphLinksMarkup(model)}</g>
    <g class="graph-nodes">${[...model.nodes.values()].map(graphNodeMarkup).join("")}</g>
  </svg>
  <div class="graph-hint" aria-hidden="true">Drag to pan · Scroll to zoom · Drag nodes to rearrange · Dashed border = imported</div>`;
}

function revealSelection() {
  if (!state.selected) return;
  byId("details")?.classList.remove("closed");
  expandSelectionPath();
  state.graph = null;
  if (state.layout === "graph") renderCanvas();
  let row = byId("entity-list").querySelector(`[data-select="${CSS.escape(state.selected)}"]`);
  if (!row && (state.search || state.sourceFilter !== "all")) {
    state.search = "";
    byId("search").value = "";
    state.sourceFilter = "all";
    if (byId("source-filter")) byId("source-filter").value = "all";
  }
  renderNavigator();
  row = byId("entity-list").querySelector(`[data-select="${CSS.escape(state.selected)}"]`);
  if (row) {
    row.scrollIntoView({ block: "center" });
    row.focus();
  } else showToast(`${preferredLabel(state.selected)} is not in the ${state.mode} list; switch view to find it.`);
}

const THEMES = ["system", "light", "dark"];

function applyTheme(theme) {
  const root = document.documentElement;
  if (!root) return;
  if (theme === "light" || theme === "dark") root.dataset.theme = theme;
  else delete root.dataset.theme;
  const button = byId("theme-button");
  if (button) {
    button.setAttribute("aria-label", `Theme: ${theme}`);
    button.title = `Theme: ${theme} (click to change)`;
  }
}

function cycleTheme() {
  const current = localStorage.getItem("ontology-studio:theme") || "system";
  const next = THEMES[(THEMES.indexOf(current) + 1) % THEMES.length];
  localStorage.setItem("ontology-studio:theme", next);
  applyTheme(next);
  showToast(`Theme: ${next}${next === "system" ? " (follows your operating system)" : ""}.`);
}

const PANEL_LIMITS = { nav: [200, 480], details: [300, 640] };

function setPanelWidth(which, width) {
  const [min, max] = PANEL_LIMITS[which];
  const value = Math.round(Math.min(max, Math.max(min, width)));
  document.documentElement.style.setProperty(which === "nav" ? "--nav-w" : "--details-w", `${value}px`);
  const handle = document.querySelector(`[data-resize="${which}"]`);
  handle?.setAttribute("aria-valuenow", String(value));
  handle?.setAttribute("aria-valuemin", String(min));
  handle?.setAttribute("aria-valuemax", String(max));
  const widths = (() => { try { return JSON.parse(localStorage.getItem("ontology-studio:panel-widths") || "{}"); } catch { return {}; } })();
  widths[which] = value;
  localStorage.setItem("ontology-studio:panel-widths", JSON.stringify(widths));
  return value;
}

function panelWidth(which) {
  const element = which === "nav" ? document.querySelector(".navigator") : byId("details");
  return element.getBoundingClientRect().width;
}

function refitCanvasAfterPanelResize() {
  if (state.layoutManual) return;
  state.graph = null;
  renderCanvas();
}

function bindPanelResizing() {
  document.querySelectorAll("[data-resize]").forEach((handle) => {
    const which = handle.dataset.resize;
    handle.setAttribute("aria-valuenow", String(Math.round(panelWidth(which))));
    handle.setAttribute("aria-valuemin", String(PANEL_LIMITS[which][0]));
    handle.setAttribute("aria-valuemax", String(PANEL_LIMITS[which][1]));
    handle.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      const startX = event.clientX;
      const startWidth = panelWidth(which);
      handle.classList.add("active");
      const onMove = (move) => setPanelWidth(which, startWidth + (which === "nav" ? 1 : -1) * (move.clientX - startX));
      const onUp = () => {
        handle.classList.remove("active");
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        refitCanvasAfterPanelResize();
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    });
    handle.addEventListener("keydown", (event) => {
      const delta = { ArrowLeft: -16, ArrowRight: 16 }[event.key];
      if (!delta) return;
      event.preventDefault();
      setPanelWidth(which, panelWidth(which) + (which === "nav" ? delta : -delta) * (event.shiftKey ? 4 : 1));
      refitCanvasAfterPanelResize();
    });
    handle.addEventListener("dblclick", () => {
      document.documentElement.style.removeProperty(which === "nav" ? "--nav-w" : "--details-w");
      const widths = (() => { try { return JSON.parse(localStorage.getItem("ontology-studio:panel-widths") || "{}"); } catch { return {}; } })();
      delete widths[which];
      localStorage.setItem("ontology-studio:panel-widths", JSON.stringify(widths));
      refitCanvasAfterPanelResize();
    });
  });
}

function bindGraphInteractions() {
  const canvas = byId("canvas");
  const toWorld = (svg, clientX, clientY) => {
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    return point.matrixTransform(svg.getScreenCTM().inverse());
  };
  canvas.addEventListener("pointerdown", (event) => {
    const svg = event.target.closest("svg.graph");
    if (!svg || event.button !== 0 || !state.graph) return;
    hideHelp();
    const nodeEl = event.target.closest(".graph-node");
    const factElement = event.target.closest("[data-card-select],[data-card-import]");
    const factTarget = factElement?.dataset.cardSelect || "";
    const factNeedsImport = Boolean(factElement?.dataset.cardImport);
    const start = toWorld(svg, event.clientX, event.clientY);
    const node = nodeEl && state.graph.kind !== "hierarchy"
      ? state.graph.nodes.get(nodeEl.dataset.node)
      : null;
    const origin = node ? { x: node.x, y: node.y } : { ...state.graph.view };
    const startClient = { x: event.clientX, y: event.clientY };
    let moved = false;
    svg.classList.add(node ? "dragging-node" : "panning");
    const onMove = (move) => {
      if (!moved && Math.hypot(move.clientX - startClient.x, move.clientY - startClient.y) < 4) return;
      moved = true;
      if (node) {
        const point = toWorld(svg, move.clientX, move.clientY);
        moveGraphNode(node.key, origin.x + point.x - start.x, origin.y + point.y - start.y);
      } else {
        const scale = state.graph.view.w / svg.getBoundingClientRect().width;
        state.graph.view = { ...origin, x: origin.x - (move.clientX - startClient.x) * scale, y: origin.y - (move.clientY - startClient.y) * scale };
        applyGraphView();
      }
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      svg.classList.remove("dragging-node", "panning");
      if (!moved) {
        if (factNeedsImport) openImport();
        else if (factTarget) selectEntity(factTarget);
        else if (nodeEl?.dataset.ontology) selectOntology(nodeEl.dataset.ontology);
        else if (nodeEl?.dataset.unresolved) openImport();
        else if (nodeEl?.dataset.select) selectEntity(nodeEl.dataset.select);
        return;
      }
      // A drag must not also select the node it started on.
      const swallow = (click) => { click.stopPropagation(); click.preventDefault(); };
      window.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  });
  canvas.addEventListener("wheel", (event) => {
    const svg = event.target.closest("svg.graph");
    if (!svg || !state.graph) return;
    event.preventDefault();
    const point = toWorld(svg, event.clientX, event.clientY);
    zoomGraph(Math.exp(event.deltaY * 0.0015), point.x, point.y);
  }, { passive: false });
  canvas.addEventListener("keydown", (event) => {
    const fact = event.target.closest("[data-card-select],[data-card-import]");
    if (fact && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      if (fact.dataset.cardImport) openImport();
      else selectEntity(fact.dataset.cardSelect);
      return;
    }
    const listRows = [...canvas.querySelectorAll(".vocabulary-row,.hierarchy-row")];
    const listIndex = listRows.indexOf(document.activeElement);
    if (listIndex >= 0 && ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      const next = { ArrowDown: listIndex + 1, ArrowUp: listIndex - 1, Home: 0, End: listRows.length - 1 }[event.key];
      listRows[Math.max(0, Math.min(listRows.length - 1, next))].focus();
      return;
    }
    if (!state.graph || !event.target.closest("svg.graph")) return;
    const link = event.target.closest("[data-link-source][data-link-target]");
    if (link && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      openOntologyLinkEvidence(link.dataset.linkSource, link.dataset.linkTarget);
      return;
    }
    const nodeEl = event.target.closest(".graph-node");
    if (nodeEl && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      if (nodeEl.dataset.ontology) selectOntology(nodeEl.dataset.ontology);
      else if (nodeEl.dataset.unresolved) openImport();
      else if (nodeEl.dataset.select) selectEntity(nodeEl.dataset.select);
      return;
    }
    if (event.key === "+" || event.key === "=") { event.preventDefault(); zoomGraph(0.8); return; }
    if (event.key === "-") { event.preventDefault(); zoomGraph(1.25); return; }
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!step) return;
    event.preventDefault();
    const distance = (event.shiftKey ? 60 : 20) * state.graph.view.w / 800;
    const node = nodeEl && state.graph.kind !== "hierarchy"
      ? state.graph.nodes.get(nodeEl.dataset.node)
      : null;
    if (node) moveGraphNode(node.key, node.x + step[0] * distance, node.y + step[1] * distance);
    else panGraph(step[0] * distance, step[1] * distance);
  });
}

function truncate(value, length) {
  const text = String(value ?? "");
  return text.length > length ? `${text.slice(0, length - 1)}…` : text;
}

function renderDetails() {
  const details = byId("details");
  if (!state.selected) {
    details.innerHTML = `<div class="empty-state"><h2>${esc(state.project.title)}</h2><p>Select a class, individual or property from the workspace-wide hierarchy.</p></div>`;
    return;
  }
  const entity = state.indexes.entities.get(state.selected);
  const kind = entityKindInSource(entity);
  const sourceNames = [...entity.sources].map((id) =>
    state.indexes.ontologySources.get(id)?.label || sourceById(id)?.name || id
  );
  const definitions = outgoingValues(entity.iri, IAO_DEF).concat(outgoingValues(entity.iri, SKOS_DEF)).map((term) => term.value);
  const comments = outgoingValues(entity.iri, RDFS_COMMENT).map((term) => term.value);
  const parents = outgoingValues(entity.iri, kind === "class" ? RDFS_SUBCLASS : RDFS_SUBPROP);
  const children = incomingValues(entity.iri, kind === "class" ? RDFS_SUBCLASS : RDFS_SUBPROP);
  const equivalents = outgoingValues(entity.iri, kind === "class" ? OWL + "equivalentClass" : OWL + "equivalentProperty");
  const domains = outgoingValues(entity.iri, RDFS_DOMAIN);
  const ranges = outgoingValues(entity.iri, RDFS_RANGE);
  const findings = (state.qc?.findings || []).filter((item) => item.iri === entity.iri);
  const editable = entityEditableInScope(entity);
  const hasEditableSource = [...entity.sources].some((id) => Boolean(sourceById(id)?.editable));
  const identifier = curie(entity.iri);
  const identifierLabel = identifier === entity.iri ? "Compact ID" : "CURIE";
  details.innerHTML = `
    <div class="details-header">
      <button class="icon-button details-close" data-act="close-details" aria-label="Close details">×</button>
      <div class="badge ${editable ? "local" : ""}">${editable ? "Editable in active module" : hasEditableSource ? "Read-only in active module" : "Read-only import"}</div>
      <h2>${esc(entity.label)}</h2>
      <span class="iri">${esc(entity.iri)}</span>
      <div class="chip-row" style="margin-top:9px">
        <span class="chip">${esc(kind)}</span>
        <span class="chip">${esc(displayIdentifier(entity.iri))}</span>
      </div>
    </div>
    <section class="detail-section">
      <h3>Identity</h3>
      <dl class="detail-grid">
        <dt>Label</dt><dd>${esc(entity.label)} <button class="help-button" data-act="copy" data-copy="${esc(entity.label)}" title="Copy label" aria-label="Copy label">⧉</button></dd>
        <dt>IRI</dt><dd>${esc(entity.iri)} <button class="help-button" data-act="copy" data-copy="${esc(entity.iri)}" title="Copy IRI" aria-label="Copy IRI">⧉</button></dd>
        <dt>${identifierLabel}</dt><dd>${esc(displayIdentifier(entity.iri))}</dd>
        <dt>Sources</dt><dd>${esc(sourceNames.join(", "))}</dd>
      </dl>
    </section>
    <section class="detail-section">
      <h3>Definition and annotations</h3>
      ${definitions.length ? definitions.map((value) => `<p>${esc(value)}</p>`).join("") : `<p class="muted">No definition asserted.</p>`}
      ${comments.map((value) => `<p>${esc(value)}</p>`).join("")}
      ${editable ? `<div class="button-row"><button class="small" data-act="edit-label">Edit label</button><button class="small" data-act="edit-definition">Edit definition</button></div>` : ""}
    </section>
    ${renderRelationDetail(kind, parents, children, equivalents, domains, ranges, entity)}
    <section class="detail-section">
      <h3>Actions</h3>
      ${editable ? renderEditorActions(kind) : `<p class="muted">${hasEditableSource ? "Choose the module that declares this entity from Workspace before editing it." : "Imported entities are searchable and may be referenced, but cannot be renamed or redefined without a separate local copy."}</p>`}
      <div class="button-row"><button class="small" data-act="copy-entity-turtle">Copy Turtle</button><button class="small" data-act="export-branch">Export branch</button><button class="small" data-act="toggle-pin" aria-pressed="${Boolean(state.project.views?.[entity.iri])}">${state.project.views?.[entity.iri] ? "Unpin" : "Pin"}</button>${editable ? `<button class="small" data-act="change-iri">Change IRI</button><button class="small danger" data-act="deprecate" data-help="deprecate">Deprecate</button>` : ""}</div>
    </section>
    <section class="detail-section">
      <h3>Validation findings</h3>
      ${findings.length ? findings.map((item) => renderFinding(item)).join("") : `<p class="muted">${state.qc ? "No findings on this entity. No reasoner was run." : "Run checks to inspect this entity."}</p>`}
      <button class="small" data-act="run-checks">Run checks</button>
    </section>
    <details class="detail-section disclosure-section">
      <summary>Raw asserted Turtle</summary>
      <pre class="raw-turtle">${esc(renderEntityTurtlePreview(entity.iri))}</pre>
    </details>`;
}

function renderRelationDetail(kind, parents, children, equivalents, domains, ranges, entity) {
  if (kind === "individual") {
    const types = outgoingValues(entity.iri, RDF_TYPE)
      .filter((term) => term.termType === "NamedNode" && term.value !== OWL + "NamedIndividual");
    const rows = semanticRelations(entity.iri);
    const endpoint = (row) => row.direction === "in" ? row.subject : row.object;
    const relationships = rows.filter((row) => endpoint(row).termType === "NamedNode");
    const metadata = rows.filter((row) => endpoint(row).termType === "Literal");
    const chips = (terms) => `<div class="chip-row">${terms.map((term) =>
      state.indexes.entities.has(term.value)
        ? `<button class="chip" data-select="${esc(term.value)}">${esc(termLabel(term))}</button>`
        : `<button class="chip unresolved-chip" data-act="import">${esc(termLabel(term))}<span class="external-dependency">External dependency not loaded</span></button>`
    ).join("")}</div>`;
    return `${types.length ? `<section class="detail-section"><h3>Classification</h3>${chips(types)}</section>` : ""}
      <section class="detail-section">
        <h3>Relationships</h3>
        ${relationships.length ? `<dl class="detail-facts">${relationships.map((row) => {
          const other = endpoint(row);
          const target = state.indexes.entities.has(other.value)
            ? `<button class="entity-button" data-select="${esc(other.value)}">${esc(termLabel(other))}</button>`
            : `<button class="entity-button" data-act="import">${esc(termLabel(other))}</button><span class="external-dependency">External dependency not loaded</span>`;
          return `<dt title="${esc(row.predicate.value)}">${esc(row.relation)}</dt><dd>${target}<span class="badge">${row.direction === "in" ? "incoming" : "outgoing"}</span></dd>`;
        }).join("")}</dl>` : `<p class="muted">No direct asserted object relationship.</p>`}
      </section>
      <section class="detail-section">
        <h3>Source metadata</h3>
        ${metadata.length ? `<dl class="detail-facts">${metadata.map((row) =>
          `<dt title="${esc(row.predicate.value)}">${esc(row.relation)}</dt><dd><code>${esc(endpoint(row).value)}</code></dd>`
        ).join("")}</dl>` : `<p class="muted">No source metadata asserted.</p>`}
      </section>`;
  }
  const termChips = (terms, empty) => terms.length
    ? `<div class="chip-row">${terms.filter((term) => term.termType !== "BlankNode").map((term) =>
      term.termType === "NamedNode" && !state.indexes.entities.has(term.value)
        ? `<button class="chip unresolved-chip" data-act="import">${esc(termLabel(term))}<span class="external-dependency">External dependency not loaded</span></button>`
        : `<button class="chip" data-select="${esc(term.value)}">${esc(termLabel(term))}</button>`
    ).join("")}</div>`
    : `<p class="muted">${empty}</p>`;
  const restricted = state.indexes.outgoing.get(entity.iri) || [];
  const expressionRows = restricted
    .filter((row) => row.object.termType === "BlankNode" && [RDFS_SUBCLASS, OWL + "equivalentClass"].includes(row.predicate.value))
    .map((row) => describeBlankExpression(row.object.value))
    .filter(Boolean);
  const vocabularyRelations = kind === "concept" || kind === "conceptScheme"
    ? `<div><strong>Broader</strong>${termChips(outgoingValues(entity.iri, SKOS_BROADER), "No broader concept asserted.")}</div>
       <div><strong>Narrower</strong>${termChips(incomingValues(entity.iri, SKOS_BROADER).concat(outgoingValues(entity.iri, SKOS_NARROWER)), "No narrower concept asserted.")}</div>
       <div><strong>Related</strong>${termChips(outgoingValues(entity.iri, SKOS_RELATED), "No related concept asserted.")}</div>
       <div><strong>Scheme</strong>${termChips(outgoingValues(entity.iri, SKOS_IN_SCHEME), "No concept scheme asserted.")}</div>`
    : "";
  return `<section class="detail-section">
      <h3>${["concept", "conceptScheme"].includes(kind) ? "Vocabulary relationships" : kind === "class" ? "Parents and children" : kind === "individual" ? "Assertions" : "Hierarchy and usage"}</h3>
      <div class="stack">
        ${vocabularyRelations || `<div><strong>Parents</strong>${termChips(parents, "No direct asserted parent.")}</div>
        <div><strong>Children</strong>${termChips(children, "No direct asserted child.")}</div>
        <div><strong>Equivalent</strong>${termChips(equivalents, "No direct equivalence asserted.")}</div>`}
        ${expressionRows.length ? `<div><strong>Expressions</strong><div class="chip-row">${expressionRows.map((value) => `<span class="chip">${esc(value)}</span>`).join("")}</div></div>` : ""}
        ${["objectProperty", "datatypeProperty", "annotationProperty"].includes(kind) ? `<div><strong>Domain</strong>${termChips(domains, "No domain asserted.")}</div><div><strong>Range</strong>${termChips(ranges, "No range asserted.")}</div>` : ""}
      </div>
    </section>`;
}

function renderEditorActions(kind) {
  if (kind === "concept" || kind === "conceptScheme") {
    return `<p class="muted">SKOS browsing is supported. Concept editing remains read-only in the CCH navigation slice.</p>`;
  }
  if (kind === "class") {
    return `<div class="button-row">
      <button class="small" data-act="add-parent" data-help="add-parent">Add parent</button>
      <button class="small" data-act="add-equivalent" data-help="equivalent-class">Equivalent class</button>
      <button class="small" data-act="add-disjoint">Disjoint class</button>
      <button class="small" data-act="add-restriction">Add restriction</button>
      <button class="small" data-act="add-expression">Advanced expression</button>
    </div>`;
  }
  if (kind === "individual") {
    return `<div class="button-row">
      <button class="small" data-act="add-individual-type">Add class assertion</button>
      <button class="small" data-act="add-object-fact">Object fact</button>
      <button class="small" data-act="add-datatype-fact">Datatype fact</button>
      <button class="small" data-act="same-as">Same as</button>
      <button class="small" data-act="different-from">Different from</button>
    </div>`;
  }
  return `<div class="button-row">
      <button class="small" data-act="add-super-property">Add parent property</button>
      <button class="small" data-act="add-domain" data-help="add-domain">Set domain</button>
      <button class="small" data-act="add-range" data-help="add-range">Set range</button>
      <button class="small" data-act="add-inverse">Inverse property</button>
      <button class="small" data-act="property-chain" data-help="property-chain">Property chain</button>
      <button class="small" data-act="characteristics">Characteristics</button>
    </div>`;
}

function renderEntityTurtlePreview(iri) {
  const entity = state.indexes.entities.get(iri);
  if (!entity) return "";
  const rows = entity.quads.map((item) => {
    const q = item.quad;
    return `${turtleToken(q.subject)} ${turtleToken(q.predicate)} ${turtleToken(q.object)} .`;
  });
  return rows.sort().join("\n") || `${turtleIri(iri)} a [] .`;
}

function renderFinding(item) {
  const waiver = state.project.waivers.find((row) => row.findingId === item.id);
  return `<article class="finding ${item.severity}">
    <h4>${esc(item.ruleId)} · ${esc(item.message)}</h4>
    <p>${esc(item.explanation)}</p>
    <p><b>Repair:</b> ${esc(item.repair)}</p>
    ${waiver ? `<p class="muted">Waived: ${esc(waiver.reason)}</p>` : ""}
    <div class="finding-actions">
      ${item.iri ? `<button class="small" data-select="${esc(item.iri)}">Open entity</button>` : ""}
      ${item.severity === "error" && !waiver ? `<button class="small" data-waive="${esc(item.id)}">Waive with reason</button>` : ""}
    </div>
  </article>`;
}

function render() {
  if (!state.project) return;
  renderMobileRegion();
  renderStatus();
  renderNavigator();
  renderDetails();
  renderCanvas();
}

/* ── Dialog views ─────────────────────────────────────────────────────────── */

function openNewWorkspace() {
  openModal("Create workspace", `
    <div class="form-grid">
      <label for="workspace-title">Title</label><input id="workspace-title" name="title" value="Untitled ontology" autocomplete="off" required>
      <label for="workspace-description">Description</label><textarea id="workspace-description" name="description"></textarea>
      <label for="workspace-base">Base IRI</label><input id="workspace-base" name="base" type="url" value="https://example.org/ontology/" required>
      <span class="field-help">New terms receive opaque stable IRIs under this base. Labels never become identifiers.</span>
    </div>`,
    '<button value="cancel">Cancel</button><button type="button" class="primary" data-act="confirm-new-workspace">Create workspace</button>');
}

function openWorkspaceMenu() {
  const previous = state.previousWorkspace;
  const reviewOnly = state.project.review?.workspace_mode === "review-only";
  openModal("Workspace", `
    <div class="stack">
      <div class="callout"><b>${esc(state.project.title)}</b><br><span class="muted">${esc(state.project.baseIRI)}</span></div>
      <div class="form-grid" ${reviewOnly ? 'hidden' : ""}>
        <label for="module-select">Editable module</label>
        <select id="module-select" aria-label="Active editable module">${state.project.modules.map((module) =>
          `<option value="${esc(module.id)}" ${module.id === state.project.activeModule ? "selected" : ""}>${esc(module.name)}</option>`
        ).join("")}</select>
      </div>
      <button class="primary" data-act="cloud-menu">Cloud workspace…</button>
      <button data-act="import">Import ontology sources or review package…</button>
      <button data-act="new-workspace">New workspace…</button>
      <button data-act="add-module" ${reviewOnly ? "disabled" : ""}>Add module</button>
      <button data-act="namespaces" ${reviewOnly ? "disabled" : ""}>Manage namespaces</button>
      <button data-act="workspace-settings" ${reviewOnly ? "disabled" : ""}>Workspace settings</button>
      ${reviewOnly ? `<button data-act="refresh-review-events">Refresh authenticated review events…</button><button data-act="export-review-envelope">Export decision envelope…</button><button data-act="import-review-envelope">Acknowledge owner-workbook envelope…</button><button data-act="export-review-proposal" ${state.project.review.allow_proposal_export ? "" : "disabled"}>Export specialist proposal…</button>` : ""}
      <button data-act="copy-workspace-link">Copy workspace view link</button>
      <button data-act="run-checks">Run structural checks</button>
      <button data-act="reopen">Reopen exported workspace ZIP</button>
      <button data-act="recover">Revert to session start${state.sessionStartedAt ? ` · tab opened ${esc(new Date(state.sessionStartedAt).toLocaleTimeString())}` : ""}</button>
      <button data-act="restore-previous" ${previous ? "" : "disabled"}>Restore previous workspace${previous ? ` · "${esc(previous.title)}", ${esc(new Date(previous.savedAt).toLocaleString())}` : " · none stored"}</button>
      <button class="danger" data-act="reset-workspace">Reset workspace…</button>
    </div>`,
    '<button value="cancel">Close</button>');
}

function cloudRepository() {
  if (!window.OntologyCloud) throw new Error("Supabase client is unavailable. Reload the page or verify the deployed vendor files.");
  return window.OntologyCloud;
}

function openCloudMenu() {
  const revision = state.cloudRevision === null ? "not saved yet" : `revision ${state.cloudRevision}`;
  openModal("Cloud workspace", `
    <div class="stack">
      <div class="callout"><b>${esc(state.project.title)}</b><br><span class="muted">${esc(revision)} · signed in as MahmoudKotb123</span></div>
      <button class="primary" data-act="cloud-save">Save cloud checkpoint</button>
      <button data-act="cloud-open-list">Open a cloud workspace…</button>
      <button data-act="cloud-history" ${state.cloudRevision === null ? "disabled" : ""}>Open a previous checkpoint…</button>
      <button class="danger" data-act="cloud-signout">Sign out and lock app</button>
    </div>
    <p class="muted">Local IndexedDB autosave remains active. Cloud checkpoints are manual and the three newest previous revisions are retained.</p>`,
    '<button value="cancel">Close</button>');
}

async function saveWorkspaceToCloud() {
  await persistProject();
  const rows = await cloudRepository().listWorkspaces();
  const remote = rows.find((row) => row.id === state.project.id);
  if (remote && state.cloudRevision === null) {
    throw new Error("This workspace already exists in Supabase. Open the cloud copy before saving so local and cloud revisions stay explicit.");
  }
  if (!remote && state.cloudRevision !== null) {
    throw new Error("The cloud workspace no longer exists. Open or create a fresh cloud workspace before saving.");
  }

  const saved = await cloudRepository().saveWorkspace(serializableProject(), state.cloudRevision);
  state.cloudRevision = saved.revision;
  state.cloudDirty = false;
  await idbSet("cloud-state", {
    workspaceId: state.project.id,
    revision: saved.revision,
    projectUpdatedAt: state.project.updatedAt,
  });
  renderStatus();
  closeModal();
  showToast(`Cloud checkpoint saved at revision ${saved.revision}.`);
}

async function openCloudWorkspaceList() {
  const rows = await cloudRepository().listWorkspaces();
  const items = rows.map((row) => `
    <div class="relation-row" style="grid-template-columns:minmax(0,1fr) auto">
      <div><b>${esc(row.title)}</b><br><span class="muted">Revision ${row.revision} · ${esc(new Date(row.updated_at).toLocaleString())}</span></div>
      <span class="button-row">
        <button class="small primary" data-act="cloud-open" data-workspace="${esc(row.id)}">Open</button>
        <button class="small danger" data-act="cloud-delete-confirm" data-workspace="${esc(row.id)}">Delete</button>
      </span>
    </div>`).join("");
  openModal("Open cloud workspace", rows.length
    ? `<div class="relation-group">${items}</div>`
    : '<div class="empty-state"><p>No cloud workspaces have been saved yet.</p></div>',
  '<button value="cancel">Close</button>');
}

async function openCloudWorkspace(id) {
  const row = await cloudRepository().loadWorkspace(id);
  if (row.schema_version !== SCHEMA_VERSION || row.data?.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(`Unsupported cloud workspace schema ${row.schema_version}.`);
  }
  await replaceProject(row.data, "opened a Supabase workspace", row.revision, false);
  closeModal();
  showToast(`Opened "${row.title}" from Supabase.`);
}

async function openCloudHistory() {
  if (!state.project || state.cloudRevision === null) throw new Error("Save this workspace to Supabase before opening checkpoints.");
  const rows = await cloudRepository().listCheckpoints(state.project.id);
  const items = rows.map((row) => `
    <div class="relation-row" style="grid-template-columns:minmax(0,1fr) auto">
      <div><b>Revision ${row.revision}</b><br><span class="muted">${esc(new Date(row.created_at).toLocaleString())} · ${esc(row.title)}</span></div>
      <button class="small" data-act="cloud-open-checkpoint" data-revision="${row.revision}">Restore locally</button>
    </div>`).join("");
  openModal("Cloud checkpoints", rows.length
    ? `<div class="callout">Restoring a checkpoint replaces the local workspace and preserves the outgoing workspace through the existing previous-workspace recovery.</div><div class="relation-group">${items}</div>`
    : '<div class="empty-state"><p>No previous checkpoints exist yet.</p></div>',
  '<button value="cancel">Close</button>');
}

async function openCloudCheckpoint(revision) {
  const current = await cloudRepository().loadWorkspace(state.project.id);
  const checkpoint = await cloudRepository().loadCheckpoint(state.project.id, Number(revision));
  if (checkpoint.schema_version !== SCHEMA_VERSION || checkpoint.data?.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(`Unsupported cloud checkpoint schema ${checkpoint.schema_version}.`);
  }
  await replaceProject(checkpoint.data, `restored Supabase checkpoint ${revision}`, current.revision, true);
  closeModal();
  showToast(`Restored cloud revision ${revision} locally. Save a new checkpoint to publish it to Supabase.`);
}

function confirmCloudDelete(id) {
  openModal("Delete cloud workspace", `
    <div class="callout warn">This deletes the selected Supabase workspace and its retained checkpoints. Your local IndexedDB workspace is not deleted.</div>`,
    `<button value="cancel">Cancel</button><button type="button" class="primary danger-fill" data-act="cloud-delete" data-workspace="${esc(id)}">Delete cloud copy</button>`);
}

async function deleteCloudWorkspace(id) {
  await cloudRepository().deleteWorkspace(id);
  if (state.project.id === id) {
    state.cloudRevision = null;
    state.cloudDirty = true;
    await idbSet("cloud-state", null);
    renderStatus();
  }
  closeModal();
  showToast("Cloud workspace deleted. The local workspace remains available.");
}

function openAddModule() {
  openModal("Add module", `
    <div class="form-grid">
      <label for="module-name">Module name</label><input id="module-name" name="name" value="domain" pattern="[A-Za-z0-9_]+(?:-[A-Za-z0-9_]+)*" required>
      <span class="field-help">A module becomes a separate Turtle document. The UI edits one module at a time.</span>
    </div>`,
    '<button value="cancel">Cancel</button><button type="button" class="primary" data-act="confirm-add-module">Add module</button>');
}

function openWorkspaceSettings() {
  openModal("Workspace settings", `
    <div class="form-grid">
      <label>Title</label><input name="title" value="${esc(state.project.title)}" required>
      <label>Description</label><textarea name="description">${esc(state.project.description)}</textarea>
      <label>Base IRI</label><input name="base" type="url" value="${esc(state.project.baseIRI)}" required>
      <label>IRI pattern</label><input name="pattern" value="${esc(state.project.allocation.pattern)}" required>
      <span class="field-help">The literal <code>{n}</code> is replaced by the padded counter. Example: <code>${esc(state.project.allocation.patternExample)}</code></span>
      <label>Graph neighbor limit</label><input name="graphLimit" type="number" min="1" max="200" value="${state.project.preferences.graphLimit}">
      <label>Checks after edits</label><input name="autoCheck" type="checkbox" ${state.project.preferences.autoCheck ? "checked" : ""}>
    </div>`,
    '<button value="cancel">Cancel</button><button type="button" class="primary" data-act="save-workspace-settings">Save settings</button>');
}

function openNamespaces() {
  const rows = Object.entries(state.project.prefixes).sort(([a], [b]) => a.localeCompare(b)).map(([prefix, iri]) => `
    <div class="relation-row" style="grid-template-columns:80px minmax(0,1fr) auto">
      <code>${esc(prefix)}</code><span>${esc(iri)}</span>
      <span><button class="small" data-edit-prefix="${esc(prefix)}">Edit</button> <button class="small danger" data-remove-prefix="${esc(prefix)}" data-help="remove-namespace">Remove</button></span>
    </div>`).join("");
  openModal("Namespace management", `<div class="callout warn">Removing a mapping never changes entity IRIs. Terms continue to display as full IRIs until another mapping is assigned.</div>
    <div class="relation-group">${rows}</div><div class="button-row"><button class="primary" data-act="add-namespace">Add namespace</button></div>`,
    '<button value="cancel">Close</button>');
}

function openNamespaceEdit(prefix = "", iri = "") {
  openModal(prefix ? `Edit ${prefix}:` : "Add namespace", `
    <div class="form-grid">
      <label>Prefix</label><input name="prefix" value="${esc(prefix)}" pattern="[A-Za-z][A-Za-z0-9_]*(?:-[A-Za-z0-9_]+)*" required>
      <label>IRI</label><input name="iri" type="url" value="${esc(iri)}" required>
      <span class="field-help">Duplicate prefixes, duplicate IRIs and reserved RDF/OWL mappings are refused.</span>
    </div>`,
    `<button value="cancel">Cancel</button><button type="button" class="primary" data-act="save-namespace" data-original="${esc(prefix)}">Save</button>`);
}

function openAddEntity() {
  openModal("Add entity", `
    <div class="form-grid">
      <label>Kind</label><select name="kind"><option value="class">Class</option><option value="individual">Named individual</option><option value="objectProperty">Object property</option><option value="datatypeProperty">Datatype property</option><option value="annotationProperty">Annotation property</option></select>
      <label>Label</label><input name="label" autocomplete="off" autofocus required>
      <label>IRI</label><input name="iri" type="url" placeholder="Leave blank to allocate an opaque stable IRI">
      <label>Definition</label><textarea name="definition"></textarea>
      <span class="field-help">Recommended default IRI pattern: <code>${esc(state.project.baseIRI)}TERM_000001</code></span>
    </div>`,
    '<button value="cancel">Cancel</button><button type="button" class="primary" data-act="confirm-add-entity">Add entity</button>');
}

function openRelation(action, helpKey = "") {
  const entity = state.indexes.entities.get(state.selected);
  const map = {
    "add-parent": [RDFS_SUBCLASS, "Add parent", "Class"],
    "add-equivalent": [OWL + "equivalentClass", "Add equivalent class", "Class"],
    "add-disjoint": [OWL + "disjointWith", "Add disjoint class", "Class"],
    "add-super-property": [RDFS_SUBPROP, "Add parent property", "Property"],
    "add-domain": [RDFS_DOMAIN, "Set domain", "Class"],
    "add-range": [RDFS_RANGE, "Set range", "Class or datatype"],
    "add-inverse": [OWL + "inverseOf", "Set inverse property", "Object property"],
    "add-individual-type": [RDF_TYPE, "Assert class membership", "Class"],
    "add-object-fact": ["", "Add object-property fact", "Object property"],
    "add-datatype-fact": ["", "Add datatype-property fact", "Datatype property"],
    "same-as": [OWL + "sameAs", "Assert identity", "Individual"],
    "different-from": [OWL + "differentFrom", "Assert difference", "Individual"],
  };
  const [predicate, title] = map[action];
  let allowed = null;
  if (title.includes("Class")) allowed = ["class"];
  if (title.includes("Individual") || title.includes("identity") || title.includes("difference")) allowed = ["individual"];
  if (title.includes("property")) allowed = entityKind(entity).includes("Property") ? [entityKind(entity)] : ["objectProperty", "datatypeProperty", "annotationProperty"];
  let body = `<div class="callout ${action === "add-equivalent" || action === "add-domain" || action === "add-range" ? "warn" : ""}">
      ${helpKey && HELP[helpKey] ? `${esc(HELP[helpKey][1])}<br><i>Example: ${esc(HELP[helpKey][2])}</i>` : "This adds one asserted RDF statement to the active local module."}
    </div>`;
  if (action === "add-object-fact") {
    body += `<div class="form-grid"><label>Property</label><select name="predicate">${objectOptions(["objectProperty"])}</select><label>Object</label><select name="object">${objectOptions(["individual"])}</select></div>`;
  } else if (action === "add-datatype-fact") {
    body += `<div class="form-grid"><label>Property</label><select name="predicate">${objectOptions(["datatypeProperty"])}</select><label>Literal</label><input name="object"><label>Datatype</label><select name="datatype"><option value="${XSD}string">xsd:string</option><option value="${XSD}integer">xsd:integer</option><option value="${XSD}decimal">xsd:decimal</option><option value="${XSD}boolean">xsd:boolean</option><option value="${XSD}dateTime">xsd:dateTime</option></select></div>`;
  } else if (action === "add-range") {
    body += `<div class="form-grid"><label>Class or datatype</label><select name="object">${objectOptions(["class"])}<option value="${XSD}string">${XSD}string</option><option value="${XSD}integer">${XSD}integer</option><option value="${XSD}dateTime">${XSD}dateTime</option></select></div>`;
  } else {
    body += `<div class="form-grid"><label>Target</label><select name="object">${objectOptions(allowed)}</select></div>`;
  }
  openModal(title, body, `<button value="cancel">Cancel</button><button type="button" class="primary" data-act="confirm-relation" data-predicate="${esc(predicate)}" data-action="${esc(action)}">Save</button>`);
}

function openRestriction() {
  openModal("Add class restriction", `
    <div class="callout warn"><b>Open-world warning:</b> <code>only</code> does not require a value. Cardinality can infer identity because OWL has no unique-name assumption.</div>
    <div class="form-grid">
      <label>Property</label><select name="property">${objectOptions(["objectProperty", "datatypeProperty"])}</select>
      <label>Quantifier</label><select name="operator"><option value="some">some values from</option><option value="only">only values from</option><option value="value">has value</option><option value="min">minimum cardinality</option><option value="max">maximum cardinality</option><option value="exactly">exact cardinality</option></select>
      <label>Class / value</label><input name="filler" list="entity-options" required><datalist id="entity-options">${[...state.indexes.entities.values()].map((entity) => `<option value="${esc(entity.iri)}">${esc(entity.label)}</option>`).join("")}</datalist>
      <label>Number</label><input name="cardinality" type="number" min="0" value="1">
    </div>`,
    '<button value="cancel">Cancel</button><button type="button" class="primary" data-act="confirm-restriction">Add restriction</button>');
}

function openExpression() {
  openModal("Equivalent-class expression", `
    <div class="callout warn">This is a necessary-and-sufficient definition. A reasoner may classify other entities under ${esc(preferredLabel(state.selected))}.</div>
    <div class="form-grid">
      <label>Manchester expression</label><textarea name="expression" required placeholder="ex:Vehicle and ex:hasPart some ex:Battery"></textarea>
      <span class="field-help">Supported: class IRIs/CURIEs, <code>some</code>, <code>only</code>, <code>value</code>, <code>and</code>, <code>or</code>, <code>not</code>, <code>min/max/exactly N</code>. Use CURIEs with declared prefixes.</span>
    </div>`,
    '<button value="cancel">Cancel</button><button type="button" class="primary" data-act="confirm-expression">Save expression</button>');
}

function openPropertyChain() {
  openModal("Add property chain", `
    <div class="callout"><b>Order matters.</b> The first property followed by the second implies this selected property.</div>
    <div class="form-grid"><label>Chain</label><textarea name="chain" required placeholder="ex:locatedIn, ex:partOf"></textarea><span class="field-help">Enter two or more property CURIEs, separated by commas.</span></div>`,
    '<button value="cancel">Cancel</button><button type="button" class="primary" data-act="confirm-property-chain">Add chain</button>');
}

function openChangeIri() {
  const references = [...state.aggregate.values()].filter(({ quad }) =>
    [quad.subject, quad.predicate, quad.object].some((term) => term.termType === "NamedNode" && term.value === state.selected)
  ).length;
  openModal("Change entity IRI", `
    <div class="callout warn"><b>This rewrites local references.</b> ${references} asserted statements currently mention this IRI. Imported ontologies remain unchanged and are checked afterward.</div>
    <div class="form-grid"><label>Current IRI</label><input value="${esc(state.selected)}" disabled><label>Replacement IRI</label><input name="iri" type="url" required value="${esc(state.project.baseIRI)}TERM_000000"></div>`,
    '<button value="cancel">Cancel</button><button type="button" class="primary danger" data-act="confirm-change-iri">Preview and rewrite</button>');
}

function openDeprecate() {
  openModal("Deprecate entity", `
    <div class="callout warn">The entity keeps its stable IRI, is marked deprecated, and new work should point to an optional replacement. Existing historical references remain.</div>
    <div class="form-grid"><label>Replacement</label><select name="replacement"><option value="">No replacement yet</option>${objectOptions(null).replace(`value="${esc(state.selected)}"`, `value="${esc(state.selected)}" disabled`)}</select><label>Confirmation</label><label><input type="checkbox" name="confirm" value="yes"> I understand this is an asserted deprecation, not deletion.</label></div>`,
    '<button value="cancel">Cancel</button><button type="button" class="primary danger" data-act="confirm-deprecate">Deprecate entity</button>');
}

function openCharacteristics() {
  const types = outgoingValues(state.selected, RDF_TYPE).map((term) => term.value);
  const items = CHARACTERISTICS.map(([iri, label]) => `<label><input type="checkbox" name="characteristic" value="${iri}" ${types.includes(iri) ? "checked" : ""}> ${esc(label)}</label>`).join("");
  openModal("Property characteristics", `
    <div class="callout warn">Functional and inverse-functional properties can infer identity. Reflexive or transitive characteristics also alter what a future reasoner may infer.</div>
    <div class="characteristics">${items}</div>`,
    '<button value="cancel">Cancel</button><button type="button" class="primary" data-act="save-characteristics">Save characteristics</button>');
}

function openImport() {
  openModal("Import ontology sources", `
    ${state.importSession ? `<div class="callout warn"><b>${state.importSession.rows.length} selected ${state.importSession.rows.length === 1 ? "file is" : "files are"} retained.</b>    <button type="button" class="small" data-act="import-show-review" data-help="import-show-review">Return to inventory</button></div>` : ""}
    <section><h3>Contract review package</h3><p class="muted">Imports a complete CCH review ZIP atomically and starts a review-only workspace.</p><button type="button" class="primary" data-act="choose-review-package">Choose review ZIP</button></section>
    <section><h3>Local Turtle</h3><div class="drop-zone" id="drop-zone">Drop one or more <code>.ttl</code> or <code>.turtle</code> files here.<br><input type="file" id="import-files" accept=".ttl,.turtle,text/turtle" multiple aria-label="Choose Turtle files to import"></div></section>
    <section style="margin-top:18px"><h3 id="import-paste-heading">Paste Turtle</h3><textarea name="paste" required aria-labelledby="import-paste-heading" style="width:100%;min-height:140px">${esc(state.importDraft.paste || "")}</textarea><div class="button-row" style="margin-top:7px"><button data-act="import-paste-module" ${state.project.review ? "disabled" : ""}>Add as editable module</button><button data-act="import-paste-readonly">Add read-only import</button></div></section>
    <section style="margin-top:18px"><h3 id="import-url-heading">Public URL</h3><div class="navigator-row"><input name="url" type="url" required value="${esc(state.importDraft.url || "")}" aria-labelledby="import-url-heading" style="flex:1" placeholder="https://example.org/ontology.ttl"><button data-act="import-url">Import</button></div></section>
    <section style="margin-top:18px"><h3>Curated release-pinned presets</h3><div class="preset-grid">${PRESETS.map((preset) => `<article class="preset-card"><h3>${esc(preset.name)}</h3><p>${esc(preset.release)} · verified 2026-11-29</p><button data-preset="${esc(preset.id)}">Import preset</button></article>`).join("")}</div></section>
    <div class="callout warn">Imports are read-only and committed as one transaction. A parse, dependency or unsupported-blank-node failure leaves the prior workspace unchanged.</div>`,
    '<button value="cancel">Close</button>');
}

function openExport() {
  openModal("Export", `
    <div class="stack">
      <div class="callout">Structural checks run before export. No reasoner is run, and a clean result does not claim consistency.</div>
      <button class="primary" data-act="export-workspace">Whole workspace ZIP</button>
      <button data-act="export-module">Active module Turtle</button>
      <button data-act="export-combined">Combined Turtle</button>
      <button data-act="export-selected-branch" ${state.selected ? "" : "disabled"}>Selected branch + asserted ancestry</button>
      <button data-act="copy-entity-turtle" ${state.selected ? "" : "disabled"}>Copy selected-entity Turtle</button>
    </div>`,
    '<button value="cancel">Close</button>');
}

function openReviewFile(accept, label, onFile) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = accept;
  input.setAttribute("aria-label", label);
  input.onchange = async () => {
    if (!input.files?.[0]) return;
    try {
      await withBusy(label, () => onFile(input.files[0]));
      closeModal();
    } catch (error) {
      reportError(error);
    }
  };
  input.click();
}

async function saveReviewResponse(target) {
  const questionId = target.dataset.question;
  const container = target.closest("[data-question-id]");
  const question = state.project.review?.questions.find((item) => item.question_id === questionId);
  if (!question || !container) throw new Error("Review question was not found.");
  await assertReviewBundleCurrent();
  const response = {
    question_id: questionId,
    selected_option: container.querySelector('[name="selected-option"]').value,
    answer: container.querySelector('[name="answer"]').value.trim(),
    rationale: container.querySelector('[name="rationale"]').value.trim(),
    review_reference: container.querySelector('[name="review-reference"]').value.trim(),
    decision_owner: container.querySelector('[name="decision-owner"]').value.trim(),
    status: container.querySelector('[name="response-status"]').value,
  };
  const envelope = window.OntologyReview.envelopeFromResponses({
    ...state.project,
    review: { ...state.project.review, responses: { ...state.project.review.responses, [questionId]: response } },
  });
  window.OntologyReviewSchema.validateDecisionEnvelope(envelope);
  if (response.status === "answered" && (!response.selected_option || !question.options.includes(response.selected_option))) {
    throw new Error(`Select one of the package options for ${questionId}.`);
  }
  if (response.status !== "answered" && !response.rationale) {
    throw new Error("Needs-evidence and deferred responses require a rationale.");
  }
  if (response.status === "needs-evidence" && !response.answer) {
    throw new Error("Needs-evidence responses require the missing evidence in the answer field.");
  }
  if (response.status === "deferred" && !response.answer) {
    throw new Error("Deferred responses require the dependency in the answer field.");
  }
  const previous = [...(state.project.review.events || [])]
    .filter((event) => event.question_id === questionId)
    .at(-1);
  const currentState = previous?.resulting_state || state.project.review.responses[questionId]?.status || "open";
  const eventType = {
    answered: "response-saved",
    "needs-evidence": "needs-evidence",
    deferred: "decision-deferred",
  }[response.status];
  if (!eventType || !window.OntologyReviewSchema.transitionAllowed(currentState, eventType)) {
    throw new Error(`The ${eventType || response.status} event is forbidden from ${currentState}.`);
  }
  const eventPayload = { ...response };
  const ownerRole = question.decision_owner_role.toLowerCase();
  const actorRole = ownerRole.includes("data owner")
    ? "data-owner"
    : ownerRole.includes("ontology specialist")
      ? "ontology-specialist"
      : ownerRole.includes("product specialist")
        ? "product-specialist"
        : "owner";
  if (response.status === "needs-evidence") {
    eventPayload.missing_evidence = response.answer;
    eventPayload.requested_owner = response.decision_owner;
  }
  if (response.status === "deferred") {
    eventPayload.deferral_reason = response.rationale;
    eventPayload.dependency = response.answer;
  }
  const event = await cloudRepository().saveReviewEvent({
    event_type: eventType,
    package_id: state.project.review.package_id,
    package_sha256: state.project.review.package_sha256,
    question_id: questionId,
    actor_role: actorRole,
    payload: eventPayload,
    previous_event_id: previous?.event_id || null,
  });
  state.project.review.responses[questionId] = response;
  state.project.review.events = [
    ...(state.project.review.events || []),
    { ...event, resulting_state: response.status },
  ];
  setDirty();
  renderCanvas();
  renderNavigator();
  showToast(`Authenticated review response saved for ${questionId}.`);
}

async function importReviewEnvelope(file) {
  await assertReviewBundleCurrent();
  const envelope = window.OntologyReviewSchema.validateDecisionEnvelope(
    JSON.parse(await file.text())
  );
  const review = state.project.review;
  if (envelope.package_id !== review.package_id
    || envelope.package_sha256 !== review.package_sha256
    || envelope.source_fingerprint !== review.source_fingerprint) {
    throw new Error("Decision envelope is stale or belongs to another review package.");
  }
  const questionIds = new Set(review.questions.map((question) => question.question_id));
  const responseIds = new Set(envelope.responses.map((response) => response.question_id));
  if (questionIds.size !== responseIds.size || [...questionIds].some((id) => !responseIds.has(id))) {
    throw new Error("Decision envelope question IDs do not match the imported package.");
  }
  for (const response of envelope.responses) {
    const question = review.questions.find((item) => item.question_id === response.question_id);
    if (response.selected_option && !question.options.includes(response.selected_option)) {
      throw new Error(`Unknown selected option for ${response.question_id}.`);
    }
    if (response.status === "answered" && (!response.answer || !response.rationale || !response.review_reference)) {
      throw new Error(`Answered response ${response.question_id} is incomplete.`);
    }
  }
  review.responses = Object.fromEntries(envelope.responses.map((response) => [response.question_id, response]));
  setDirty();
  state.mode = "Review";
  render();
  showToast("Owner-workbook decision envelope acknowledged. It remains unapproved until authenticated review events are recorded.");
}

async function refreshReviewEvents() {
  await assertReviewBundleCurrent();
  const review = state.project.review;
  const events = await cloudRepository().exportReviewDecisions(
    review.package_id,
    review.package_sha256
  );
  if (!Array.isArray(events)) throw new Error("Supabase returned an invalid review-event export.");
  review.events = events;
  review.allow_proposal_export = events.some((event) =>
    event.event_type === "decision-approved"
    && event.package_sha256 === review.package_sha256
  );
  setDirty();
  render();
  showToast(`Loaded ${events.length} authenticated review events.`);
}

async function openProposalExport() {
  await assertReviewBundleCurrent();
  const review = state.project.review;
  const authoritativeEvents = await cloudRepository().exportReviewDecisions(
    review.package_id,
    review.package_sha256
  );
  if (!Array.isArray(authoritativeEvents)) {
    throw new Error("Supabase returned an invalid authoritative review-event export.");
  }
  review.events = authoritativeEvents;
  review.allow_proposal_export = authoritativeEvents.some((event) =>
    event.event_type === "decision-approved"
    && event.package_sha256 === review.package_sha256
  );
  const approved = authoritativeEvents.find((event) =>
    event.event_type === "decision-approved"
    && event.package_sha256 === review.package_sha256
  );
  if (!approved) throw new Error("A proposal requires an authoritative approved owner response.");
  const question = state.project.review.questions.find((item) => item.question_id === approved.question_id);
  openModal("Export specialist proposal", `
    <div class="callout">Linked decision event: <code>${esc(approved.event_id)}</code></div>
    <div class="form-grid">
      <label>Proposal ID</label><input name="proposal-id" required>
      <label>Intended meaning</label><textarea name="intended-meaning" required></textarea>
      <label>Reuse decision</label><input name="reuse-decision" required>
      <label>BFO placement</label><input name="bfo-placement" required>
      <label>Relation decision</label><textarea name="relation-decision" required></textarea>
      <label>Expected entailments</label><textarea name="expected-entailments" required placeholder="One expectation per line"></textarea>
      <label>Forbidden entailments</label><textarea name="forbidden-entailments" required placeholder="One forbidden result per line"></textarea>
      <label>OWL/SKOS/SHACL changes</label><textarea name="ontology-changes"></textarea>
      <label>Ontology reviewer identity</label><input name="review-owner" required>
      <label>Review reference</label><input name="review-reference" required>
    </div>
    <input name="approved-question" type="hidden" value="${esc(question?.question_id || approved.question_id)}">`,
    '<button value="cancel">Cancel</button><button type="button" class="primary" data-act="download-review-proposal">Download proposal JSON</button>');
}

async function downloadReviewProposal() {
  await assertReviewBundleCurrent();
  const question = state.project.review.questions.find((item) => item.question_id === formValue("approved-question"));
  const authoritativeEvents = await cloudRepository().exportReviewDecisions(
    state.project.review.package_id,
    state.project.review.package_sha256
  );
  if (!Array.isArray(authoritativeEvents)) {
    throw new Error("Supabase returned an invalid authoritative review-event export.");
  }
  state.project.review.events = authoritativeEvents;
  const latestQuestionEvent = authoritativeEvents
    .filter((event) => event.question_id === question.question_id)
    .at(-1);
  if (
    latestQuestionEvent?.event_type !== "decision-approved"
    || latestQuestionEvent.package_sha256 !== state.project.review.package_sha256
  ) {
    throw new Error("The approved decision became stale before proposal export.");
  }
  const lines = (name) => formValue(name).split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
  const proposal = window.OntologyProposals.buildProposal(state.project, {
    question_id: question.question_id,
    proposal_id: formValue("proposal-id"),
    affected_iris: question.affected_iris,
    intended_meaning: formValue("intended-meaning"),
    reuse_decision: formValue("reuse-decision"),
    bfo_placement: formValue("bfo-placement"),
    relation_decision: formValue("relation-decision"),
    owl_skos_shacl_changes: lines("ontology-changes"),
    expected_entailments: lines("expected-entailments"),
    forbidden_entailments: lines("forbidden-entailments"),
    competency_query_changes: question.competency_question_ids,
    mapping_evidence: question.evidence_ids,
    review_owner: formValue("review-owner"),
    review_reference: formValue("review-reference"),
  });
  downloadBlob(new Blob([JSON.stringify(proposal, null, 2) + "\n"], { type: "application/json" }), `${slug(proposal.proposal_id)}.json`);
  closeModal();
  showToast("Specialist proposal exported. The CCH source repository remains unchanged.");
}

function openQc() {
  const qc = state.qc || runQualityChecks();
  openModal("Structural and profile checks", `
    <div class="qc-summary">
      <div class="metric"><strong>${qc.counts.modules}</strong> modules</div>
      <div class="metric"><strong>${qc.counts.imports}</strong> imports</div>
      <div class="metric"><strong>${qc.counts.quads}</strong> statements</div>
      <div class="metric"><strong>${qc.counts.errors}</strong> blocking</div>
    </div>
    <div class="callout ${qc.ok ? "ok" : "error"}"><b>${qc.ok ? "Checks passed" : "Export is blocked"}</b><br>No reasoner was run. Structural findings do not establish logical consistency.</div>
    ${qc.findings.length ? qc.findings.map((item) => renderFinding(item)).join("") : '<p>No structural or profile findings.</p>'}
    <p class="muted">Checked in ${qc.durationMs} ms against ${qc.counts.namedSubjects} named subjects and ${qc.counts.blankNodes} structural blank nodes.</p>`,
    '<button type="button" data-act="run-checks">Run again</button><button value="cancel">Close</button>');
}

function openCommandPalette() {
  const commands = [
    ["Search entities", "focus-search", "/"],
    ["Add entity", "add-entity", ""],
    ["Import Turtle or ontology preset", "import", ""],
    ["Export workspace", "export", ""],
    ["Run structural checks", "run-checks", ""],
    ["Undo", "undo", "Ctrl Z"],
    ["Redo", "redo", "Ctrl Y"],
    ["Change theme", "theme", ""],
    ["Manage namespaces", "namespaces", ""],
    ["Add module", "add-module", ""],
    ["Workspace menu", "workspace-menu", ""],
    ["Save cloud checkpoint", "cloud-save", ""],
    ["Open cloud workspace", "cloud-open-list", ""],
    ["Open cloud checkpoints", "cloud-history", ""],
    ["Workspace settings", "workspace-settings", ""],
    ["Reopen exported workspace ZIP", "reopen", ""],
    ["Revert to session start", "recover", ""],
    ["New workspace", "new-workspace", ""],
    ["Reset workspace", "reset-workspace", ""],
    ["Restore previous workspace", "restore-previous", ""],
  ];
  openModal("Command palette", `<div class="palette"><input id="command-search" placeholder="Type a command, then use ↑ ↓ and Enter" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="palette-results" aria-autocomplete="list"><div class="palette-results" id="palette-results" role="listbox" aria-label="Commands">${commands.map(([label, action, keys], index) => `<button class="palette-result" role="option" id="palette-option-${index}" data-act="${action}" aria-selected="${index === 0}"><span>${esc(label)}</span>${keys ? `<kbd>${esc(keys)}</kbd>` : ""}</button>`).join("")}</div></div>`, '<button value="cancel">Close</button>');
  setTimeout(() => { byId("command-search")?.focus(); movePaletteSelection(0); }, 0);
}

function movePaletteSelection(delta) {
  const visible = [...byId("modal").querySelectorAll(".palette-result")].filter((row) => !row.hidden);
  if (!visible.length) return null;
  const current = visible.findIndex((row) => row.getAttribute("aria-selected") === "true");
  const next = delta === 0 ? 0 : (Math.max(current, 0) + delta + visible.length) % visible.length;
  byId("modal").querySelectorAll(".palette-result").forEach((row) => row.setAttribute("aria-selected", "false"));
  visible[next].setAttribute("aria-selected", "true");
  visible[next].scrollIntoView({ block: "nearest" });
  byId("command-search")?.setAttribute("aria-activedescendant", visible[next].id);
  return visible[next];
}

/* ── Event handlers ───────────────────────────────────────────────────────── */

const FORM_ACTIONS = new Set([
  "confirm-new-workspace", "confirm-add-module", "confirm-add-entity",
  "save-label", "save-definition", "confirm-relation", "confirm-restriction",
  "confirm-expression", "confirm-change-iri", "confirm-deprecate",
  "confirm-property-chain", "save-characteristics", "save-workspace-settings",
  "save-namespace", "import-paste-module", "import-paste-readonly", "import-url",
  "confirm-waive", "confirm-remove-prefix", "download-review-proposal",
]);

async function performAction(action, target) {
  try {
    if (FORM_ACTIONS.has(action) && target.closest?.("#modal") && !validateModalForm(action)) return;
    switch (action) {
      case "cloud-menu": openCloudMenu(); break;
      case "cloud-save": await withBusy("Saving cloud checkpoint…", saveWorkspaceToCloud); break;
      case "cloud-open-list": await withBusy("Loading cloud workspaces…", openCloudWorkspaceList); break;
      case "cloud-open": await openCloudWorkspace(target.dataset.workspace); break;
      case "cloud-history": await withBusy("Loading cloud checkpoints…", openCloudHistory); break;
      case "cloud-open-checkpoint": await openCloudCheckpoint(target.dataset.revision); break;
      case "cloud-delete-confirm": confirmCloudDelete(target.dataset.workspace); break;
      case "cloud-delete": await deleteCloudWorkspace(target.dataset.workspace); break;
      case "cloud-signout":
        await cloudRepository().signOut();
        window.location.reload();
        break;
      case "ontology-overview": showOntologyOverview(); break;
      case "new-workspace": openNewWorkspace(); break;
      case "workspace-menu": openWorkspaceMenu(); break;
      case "add-module": openAddModule(); break;
      case "workspace-settings": openWorkspaceSettings(); break;
      case "choose-review-package":
        openReviewFile(".zip,application/zip", "Importing contract review package…", importReviewPackage);
        break;
      case "save-review-response": await saveReviewResponse(target); break;
      case "refresh-review-events": await withBusy("Loading authenticated review events…", refreshReviewEvents); break;
      case "export-review-envelope": {
        await assertReviewBundleCurrent();
        const envelope = window.OntologyReview.envelopeFromResponses(state.project);
        downloadBlob(new Blob([JSON.stringify(envelope, null, 2) + "\n"], { type: "application/json" }), `${slug(envelope.package_id)}-responses.json`);
        showToast("Decision envelope exported.");
        break;
      }
      case "import-review-envelope":
        openReviewFile(".json,application/json", "Acknowledging decision envelope…", importReviewEnvelope);
        break;
      case "export-review-proposal": await openProposalExport(); break;
      case "download-review-proposal": await downloadReviewProposal(); break;
      case "namespaces": openNamespaces(); break;
      case "add-namespace": openNamespaceEdit(); break;
      case "add-entity": openAddEntity(); break;
      case "import": openImport(); break;
      case "export": openExport(); break;
      case "command": openCommandPalette(); break;
      case "undo": undo(); break;
      case "redo": redo(); break;
      case "run-checks": runQualityChecks(); openQc(); break;
      case "dismiss-banner": setBanner(""); break;
      case "close-details":
        if (window.matchMedia?.("(max-width:760px)").matches) setMobileRegion("canvas");
        else {
          byId("details").classList.add("closed");
          if (!state.layoutManual) {
            state.graph = null;
            renderCanvas();
          }
        }
        break;
      case "edit-label":
        openModal("Rename label", `<div class="form-grid"><label>Label</label><input name="label" value="${esc(preferredLabel(state.selected))}"></div>`,
          '<button value="cancel">Cancel</button><button type="button" class="primary" data-act="save-label">Save label</button>');
        break;
      case "edit-definition": {
        const existing = outgoingValues(state.selected, IAO_DEF)[0]?.value || "";
        openModal("Edit definition", `<div class="form-grid"><label>Definition</label><textarea name="definition">${esc(existing)}</textarea></div>`,
          `<button value="cancel">Cancel</button><button type="button" class="primary" data-act="save-definition" data-replaces="${esc(existing)}">Save definition</button>`);
        break;
      }
      case "add-parent":
      case "add-equivalent":
      case "add-disjoint":
      case "add-super-property":
      case "add-domain":
      case "add-range":
      case "add-inverse":
      case "add-individual-type":
      case "add-object-fact":
      case "add-datatype-fact":
      case "same-as":
      case "different-from":
        openRelation(action, action === "add-parent" ? "add-parent" : action === "add-domain" ? "add-domain" : action === "add-range" ? "add-range" : action === "add-equivalent" ? "equivalent-class" : "");
        break;
      case "add-restriction": openRestriction(); break;
      case "add-expression": openExpression(); break;
      case "property-chain": openPropertyChain(); break;
      case "characteristics": openCharacteristics(); break;
      case "copy": await navigator.clipboard.writeText(target.dataset.copy || ""); showToast("Copied."); break;
      case "copy-workspace-link":
        await navigator.clipboard.writeText(navigationUrl());
        showToast("Workspace view link copied. It works only where this local or cloud workspace is available.");
        break;
      case "copy-entity-turtle": await exportSelectedTurtle(); closeModal(); break;
      case "change-iri": openChangeIri(); break;
      case "deprecate": openDeprecate(); break;
      case "export-branch": await exportEntityBranch(state.selected); break;
      case "toggle-pin":
        if (state.project.views[state.selected]) delete state.project.views[state.selected];
        else state.project.views[state.selected] = { layout: state.layout, savedAt: new Date().toISOString() };
        setDirty(); renderNavigator(); renderDetails(); renderCanvas(); break;
      case "open-qc": openQc(); break;
      case "reveal-selection": revealSelection(); break;
      case "theme": cycleTheme(); break;
      case "focus-search": byId("search").focus(); break;
      case "fit":
        if (state.graph && state.layout === "graph") {
          const viewport = canvasGraphViewport(byId("canvas"));
          state.graph.view = fitGraphView(state.graph, viewport.width, viewport.height, viewport.fullWidth, viewport.fullHeight);
          applyGraphView();
        }
        break;
      case "zoom-in": zoomGraph(0.8); break;
      case "zoom-out": zoomGraph(1.25); break;
      case "focus-selection":
        if (!focusGraphSelection()) showToast("Select an entity, then show Graph to focus it.");
        break;
      case "reset-view":
        if (state.selected) forgetGraphLayout(state.selected);
        state.graph = null;
        state.graphExpanded = false;
        renderCanvas();
        break;
      case "expand": state.graphExpanded = !state.graphExpanded; if (state.graph) state.graph.view = null; renderCanvas(); break;
      case "load-more-entities": state.listLimit += 300; state.graph = null; renderNavigator(); renderCanvas(); break;
      case "layout-graph": state.layout = "graph"; renderCanvas(); closeModal(); break;
      case "layout-list": state.layout = "list"; renderCanvas(); closeModal(); break;
      case "confirm-new-workspace":
        await replaceProject(createWorkspace({ title: formValue("title"), description: formValue("description"), baseIRI: formValue("base") }), "created a new workspace");
        closeModal(); break;
      case "reset-workspace": openResetWorkspace(); break;
      case "confirm-reset-workspace": {
        const backup = byId("modal").querySelector('[name="backup"]')?.checked;
        if (backup) await backupWorkspaceZip();
        await replaceProject(createWorkspace({ baseIRI: state.project.baseIRI }), "reset the workspace");
        closeModal();
        showToast(backup ? "Workspace reset. A backup ZIP was downloaded and the old workspace can be restored from the Workspace menu." : "Workspace reset. The old workspace can be restored from the Workspace menu.");
        break;
      }
      case "restore-previous": await restorePreviousWorkspace(); closeModal(); break;
      case "confirm-add-module": {
        const name = formValue("name").trim();
        if (!name || state.project.modules.some((module) => module.name === name)) throw new Error("Module name must be unique.");
        applyMutation("add module", () => state.project.modules.push({
          id: uid(), name, text: `@prefix owl: <${OWL}> .\n\n<${state.project.baseIRI}${slug(name)}.owl> a owl:Ontology .\n`,
          prefixes: { ...state.project.prefixes }, editable: true,
        }));
        closeModal(); break;
      }
      case "confirm-add-entity":
        await addEntity({ kind: formValue("kind"), label: formValue("label").trim(), iri: formValue("iri").trim(), definition: formValue("definition").trim() });
        closeModal(); break;
      case "save-label": await setEntityAnnotation(state.selected, RDFS_LABEL, formValue("label")); closeModal(); break;
      case "save-definition": await setEntityAnnotation(state.selected, IAO_DEF, formValue("definition"), "en", target.dataset.replaces || ""); closeModal(); break;
      case "confirm-relation": await submitRelation(target); closeModal(); break;
      case "confirm-restriction":
        await addRestriction(state.selected, formValue("property"), formValue("operator"), formValue("filler"), formValue("cardinality"));
        closeModal(); break;
      case "confirm-expression": await addEquivalentExpression(state.selected, formValue("expression")); closeModal(); break;
      case "confirm-change-iri": await rewriteEntityIri(state.selected, formValue("iri")); closeModal(); break;
      case "confirm-deprecate":
        if (!byId("modal").querySelector('[name="confirm"]').checked) throw new Error("Confirm the deprecation effect before proceeding.");
        await deprecateEntity(state.selected, formValue("replacement"));
        closeModal(); break;
      case "confirm-property-chain": {
        const chain = formValue("chain").split(",").map((item) => resolveTerm(item.trim())).filter(Boolean);
        await addPropertyChain(state.selected, chain); closeModal(); break;
      }
      case "save-characteristics": {
        const selected = new Set(checkedValues("characteristic"));
        for (const [iri] of CHARACTERISTICS) {
          const current = outgoingValues(state.selected, RDF_TYPE).some((term) => term.value === iri);
          if (current !== selected.has(iri)) await setPropertyCharacteristic(state.selected, iri, selected.has(iri));
        }
        closeModal(); break;
      }
      case "save-workspace-settings":
        applyMutation("update workspace settings", () => {
          state.project.title = formValue("title").trim();
          state.project.description = formValue("description").trim();
          const nextBase = formValue("base").trim();
          if (!/^https?:\/\//.test(nextBase)) throw new Error("Base IRI must be absolute HTTP(S).");
          state.project.baseIRI = nextBase.endsWith("/") ? nextBase : `${nextBase}/`;
          state.project.allocation.pattern = formValue("pattern").trim() || "TERM_{n}";
          state.project.preferences.graphLimit = Number(formValue("graphLimit")) || 24;
          state.project.preferences.autoCheck = !!byId("modal").querySelector('[name="autoCheck"]').checked;
        });
        closeModal(); break;
      case "save-namespace": saveNamespace(target.dataset.original || ""); closeModal(); break;
      case "import-paste-module":
      case "import-paste-readonly": {
        const text = formValue("paste");
        if (!text.trim()) throw new Error("Paste Turtle before importing.");
        state.importDraft.paste = text;
        const committed = await importSources([{ name: "pasted.ttl", text }], action.endsWith("module") ? "module" : "import");
        if (committed) closeModal();
        break;
      }
      case "import-url": {
        const url = formValue("url").trim();
        if (!url) throw new Error("Enter a public URL.");
        state.importDraft.url = url;
        try {
          const committed = await withBusy(`Downloading and parsing ${url}…`, async () => {
            const response = await fetch(url, { headers: { Accept: "text/turtle,text/plain,*/*" } });
            if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
            return importSources([{ name: url.split("/").pop() || "import.ttl", text: await response.text(), url }]);
          });
          if (committed) closeModal();
        } catch (error) {
          reportError(new Error(`${error?.message || error}. Direct browser fetch failed. Download the ontology and use Local Turtle; the workspace is unchanged.`));
        }
        break;
      }
      case "import-show-review":
        if (state.importSession) renderImportReview(state.importSession);
        break;
      case "import-edit-selection":
        openImport();
        break;
      case "import-remove-failing": {
        const review = state.importSession;
        if (!review) break;
        const committed = await importSources(review.candidates, review.kind, { allowPartial: true });
        if (committed) closeModal();
        break;
      }
      case "import-supported-only": {
        const review = state.importSession;
        if (!review) break;
        const committed = await commitImportCandidates(review.candidates, review.kind);
        if (committed) closeModal();
        break;
      }
      case "export-workspace": await exportWorkspaceZip(); break;
      case "export-module": await exportModule(activeModule()); break;
      case "export-combined": await exportCombined(); break;
      case "export-selected-branch": await exportEntityBranch(state.selected); break;
      case "reopen": {
        const input = document.createElement("input");
        input.type = "file"; input.accept = ".zip,application/zip";
        input.onchange = async () => input.files[0] && reopenWorkspaceZip(input.files[0]).then(closeModal).catch(reportError);
        input.click(); break;
      }
      case "recover": {
        const recovery = await idbGet("recovery");
        if (!recovery?.project) throw new Error("No session-start snapshot is available.");
        openModal("Revert to session start", `
          <div class="callout warn">Replaces the current workspace with the copy taken when this tab opened, at ${esc(new Date(recovery.savedAt).toLocaleString())}.</div>
          <p>Edits made since then are not lost: the current workspace becomes the <b>previous workspace</b>, restorable from the Workspace menu.</p>`,
          '<button value="cancel">Cancel</button><button type="button" class="primary" data-act="confirm-recover">Revert</button>');
        break;
      }
      case "confirm-recover": {
        const recovery = await idbGet("recovery");
        if (!recovery?.project) throw new Error("No session-start snapshot is available.");
        await replaceProject(recovery.project, "reverted to session start"); closeModal();
        showToast("Reverted to the session-start copy. The replaced workspace can be restored from the Workspace menu.");
        break;
      }
      case "confirm-waive": confirmWaiver(target.dataset.finding); break;
      case "confirm-remove-prefix": removePrefix(target.dataset.prefix); break;
      default:
        break;
    }
  } catch (error) {
    reportError(error);
  }
}

async function submitRelation(target) {
  const action = target.dataset.action;
  const predicate = target.dataset.predicate;
  if (action === "add-object-fact") return addNamedRelation(state.selected, formValue("predicate"), formValue("object"), "add object fact");
  if (action === "add-datatype-fact") return setDatatypeFact(state.selected, formValue("predicate"), formValue("object"), formValue("datatype"));
  return addNamedRelation(state.selected, predicate, formValue("object"), `add ${action.replace("add-", "")}`);
}

function saveNamespace(original) {
  const prefix = formValue("prefix").trim();
  const iri = formValue("iri").trim();
  if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(prefix)) throw new Error("Prefix must begin with a letter and contain only letters, digits, underscores or hyphens.");
  if (!/^https?:\/\//.test(iri)) throw new Error("Namespace IRI must be absolute HTTP(S).");
  applyMutation("update namespace", () => {
    if (original && original !== prefix) delete state.project.prefixes[original];
    if (state.project.prefixes[prefix] && prefix !== original) throw new Error(`Prefix ${prefix} already exists.`);
    if (Object.entries(state.project.prefixes).some(([candidate, value]) => candidate !== original && candidate !== prefix && value === iri)) throw new Error("That namespace IRI is already mapped.");
    if (DEFAULT_PREFIXES[prefix] && DEFAULT_PREFIXES[prefix] !== iri) throw new Error(`${prefix}: is reserved for ${DEFAULT_PREFIXES[prefix]}`);
    state.project.prefixes[prefix] = iri;
    for (const module of state.project.modules) {
      if (original && original !== prefix) delete module.prefixes[original];
      module.prefixes[prefix] = iri;
    }
  });
}

function handlePrefixClick(target) {
  const edit = target.dataset.editPrefix;
  const remove = target.dataset.removePrefix;
  if (edit !== undefined) {
    openNamespaceEdit(edit, state.project.prefixes[edit]);
    return true;
  }
  if (remove !== undefined) {
    if (DEFAULT_PREFIXES[remove]) {
      showToast("Core RDF/OWL prefixes cannot be removed.", "error");
      return true;
    }
    const iri = state.project.prefixes[remove];
    const used = [...state.aggregate.values()].some(({ quad }) =>
      [quad.subject, quad.predicate, quad.object].some((term) => term.termType === "NamedNode" && term.value.startsWith(iri))
    );
    const message = used
      ? `Remove ${remove}:? ${curie(iri)} terms will display as full IRIs, but their identities will not change.`
      : `Remove unused prefix ${remove}:?`;
    openModal("Remove namespace mapping", `<div class="callout warn">${esc(message)}</div><p class="muted">${esc(remove)}: → <code>${esc(iri)}</code>. This can be undone with Undo.</p>`,
      `<button type="button" data-act="namespaces">Cancel</button><button type="button" class="primary danger-fill" data-act="confirm-remove-prefix" data-prefix="${esc(remove)}">Remove ${esc(remove)}:</button>`);
    return true;
  }
  return false;
}

function removePrefix(remove) {
  applyMutation("remove namespace mapping", () => {
    delete state.project.prefixes[remove];
    for (const module of state.project.modules) delete module.prefixes[remove];
  });
  openNamespaces();
}

function reportError(error) {
  console.error(error);
  const message = error?.message || String(error);
  const modal = byId("modal");
  // Inside an open dialog the error belongs next to the fields that caused it, announced once.
  if (modal?.open && byId("modal-body")) {
    byId("modal-error")?.remove();
    const slot = document.createElement("div");
    slot.id = "modal-error";
    slot.className = "callout error error-summary";
    slot.tabIndex = -1;
    slot.setAttribute("role", "alert");
    slot.innerHTML = `<b>Action could not be completed.</b><p>${esc(message)}</p><p class="muted">Entered values are still here.</p>`;
    byId("modal-body").prepend(slot);
    slot.focus();
    return;
  }
  showToast(message, "error");
}

/* ── Initialization ───────────────────────────────────────────────────────── */

async function init() {
  bindAuthGateEvents();
  if (!await authorizeCloudSession()) return;
  const n3 = n3Status();
  byId("build-note").textContent = n3.ok ? "local-first" : "parser unavailable";
  if (!n3.ok) setBanner(n3.why, "error");
  try {
    state.db = await openDatabase();
    const restored = await restoreProject();
    if (!restored) state.project = createWorkspace();
    const cloudState = await idbGet("cloud-state");
    if (cloudState?.workspaceId === state.project.id) {
      state.cloudRevision = cloudState.revision;
      state.cloudDirty = cloudState.projectUpdatedAt !== state.project.updatedAt;
    }
    initWorker();
    loadAllStores();
    const previous = await idbGet("previous-workspace");
    if (previous?.project) state.previousWorkspace = { title: previous.project.title, savedAt: previous.savedAt, reason: previous.reason };
    state.sessionStartedAt = new Date().toISOString();
    await idbSet("recovery", { project: serializableProject(), savedAt: state.sessionStartedAt });
    bindEvents();
    state.navigationReady = true;
    applyNavigationUrl();
    if (!restored) await persistProject();
    if (state.project.preferences.autoCheck) runQualityChecks();
    window.history?.replaceState?.(navigationHistoryState(), "", navigationUrl());
  } catch (error) {
    reportError(error);
    setBanner(`Ontology Studio could not initialize: ${esc(error.message)}`, "error");
  }
}

function setAuthGateStatus(message, { signIn = false, signOut = false } = {}) {
  const gate = byId("auth-gate");
  const status = byId("auth-status");
  const signInButton = byId("auth-sign-in");
  const signOutButton = byId("auth-sign-out");
  if (!gate || !status || !signInButton || !signOutButton) return;
  gate.hidden = false;
  status.textContent = message;
  signInButton.hidden = !signIn;
  signOutButton.hidden = !signOut;
}

function bindAuthGateEvents() {
  const signInButton = byId("auth-sign-in");
  const signOutButton = byId("auth-sign-out");
  if (!signInButton || !signOutButton || signInButton.dataset.bound) return;
  signInButton.dataset.bound = "true";
  signInButton.addEventListener("click", async () => {
    signInButton.disabled = true;
    setAuthGateStatus("Opening GitHub sign-in…");
    try {
      await cloudRepository().signIn();
    } catch (error) {
      setAuthGateStatus(error?.message || String(error), { signIn: true });
      signInButton.disabled = false;
    }
  });
  signOutButton.addEventListener("click", async () => {
    try {
      await cloudRepository().signOut();
      window.location.reload();
    } catch (error) {
      setAuthGateStatus(error?.message || String(error), { signOut: true });
    }
  });
}

async function authorizeCloudSession() {
  const localHost = ["localhost", "127.0.0.1", "[::1]", ""].includes(window.location.hostname);
  const localPreview = localHost && new URLSearchParams(window.location.search).get("local-preview") === "1";
  if (localPreview) {
    byId("auth-gate").hidden = true;
    document.body.classList.remove("auth-locked");
    setBanner("Local preview · cloud access is locked and no data will be uploaded.", "success");
    return true;
  }
  if (!window.OntologyCloud) {
    setAuthGateStatus("Supabase authentication is unavailable. Verify the deployed Supabase vendor and configuration files.");
    return false;
  }
  try {
    const user = await cloudRepository().getUser();
    if (!user) {
      setAuthGateStatus("Sign in with the GitHub account that owns this application.", { signIn: true });
      return false;
    }

    const allowed = await cloudRepository().isAllowedUser();
    if (!allowed) {
      setAuthGateStatus("This GitHub account is not authorized to use Ontology Studio.", { signOut: true });
      return false;
    }

    state.cloudUser = user;
    byId("auth-gate").hidden = true;
    document.body.classList.remove("auth-locked");
    return true;
  } catch (error) {
    setAuthGateStatus(
      `Cloud access could not be verified: ${error?.message || String(error)}. Confirm that the Supabase SQL migration has been applied.`,
      { signOut: true }
    );
    return false;
  }
}

function bindEvents() {
  bindGraphInteractions();
  bindPanelResizing();
  applyTheme(localStorage.getItem("ontology-studio:theme") || "system");
  byId("modal").addEventListener("close", () => {
    hideHelp();
    if (document.body) ["toasts", "tooltip"].forEach((id) => document.body.appendChild(byId(id)));
    const opener = state.modalOpener;
    state.modalOpener = null;
    setTimeout(() => opener?.isConnected && opener.focus(), 0);
  });
  byId("modal").addEventListener("cancel", (event) => {
    event.preventDefault();
    requestCloseModal();
  });
  window.addEventListener("popstate", (event) => applyNavigationUrl(event.state));
  byId("entity-list").addEventListener("keydown", (event) => {
    const rows = [...byId("entity-list").querySelectorAll(".entity-row,.entity-tree-row,.ontology-row")];
    const index = rows.indexOf(document.activeElement);
    if (index < 0) return;
    const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: rows.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    rows[Math.max(0, Math.min(rows.length - 1, next))].focus();
  });
  document.addEventListener("click", async (event) => {
    const modalDismiss = event.target.closest('#modal [value="cancel"]');
    if (modalDismiss) {
      event.preventDefault();
      requestCloseModal();
      return;
    }
    const tab = event.target.closest("[data-view]");
    if (tab) {
      state.mode = tab.dataset.view;
      state.selected = null;
      syncNavigationUrl();
      render();
      return;
    }
    const workbenchTab = event.target.closest("[data-workbench-tab]");
    if (workbenchTab) {
      event.preventDefault();
      state.workbenchTab = workbenchTab.dataset.workbenchTab;
      renderCanvas();
      return;
    }
    const reviewQuestion = event.target.closest("[data-review-question]");
    if (reviewQuestion) {
      event.preventDefault();
      state.reviewQuestionId = reviewQuestion.dataset.reviewQuestion;
      renderNavigator();
      renderReviewOverview();
      return;
    }
    const treeToggle = event.target.closest("[data-tree-toggle]");
    if (treeToggle) {
      event.preventDefault();
      event.stopPropagation();
      toggleTreeRow(treeToggle.dataset.treeToggle);
      return;
    }
    const layout = event.target.closest("[data-layout]");
    if (layout) {
      state.layoutManual = true;
      state.layout = layout.dataset.layout;
      syncNavigationUrl();
      renderCanvas();
      return;
    }
    const mobileRegion = event.target.closest(".mobile-regions [data-mobile-region]");
    if (mobileRegion) {
      event.preventDefault();
      setMobileRegion(mobileRegion.dataset.mobileRegion);
      return;
    }
    const linkEvidence = event.target.closest("[data-link-source][data-link-target]");
    if (linkEvidence) {
      event.preventDefault();
      openOntologyLinkEvidence(linkEvidence.dataset.linkSource, linkEvidence.dataset.linkTarget);
      return;
    }
    const ontology = event.target.closest("[data-ontology]");
    if (ontology?.dataset.ontology) {
      event.preventDefault();
      selectOntology(ontology.dataset.ontology);
      return;
    }
    const selected = event.target.closest("[data-select]");
    if (selected && selected.dataset.select) {
      event.preventDefault();
      selectEntity(selected.dataset.select);
      return;
    }
    if (handlePrefixClick(event.target.closest("button") || event.target)) return;
    const preset = event.target.closest("[data-preset]");
    if (preset) return importPreset(preset.dataset.preset).catch(reportError);
    const waiver = event.target.closest("[data-waive]");
    if (waiver) {
      const item = state.qc.findings.find((row) => row.id === waiver.dataset.waive);
      if (item) waiveFinding(item);
      return;
    }
    const action = event.target.closest("[data-act]");
    if (action) {
      event.preventDefault();
      hideHelp();
      if (action.closest(".palette-result")) closeModal();
      await performAction(action.dataset.act, action);
    }
  });

  document.addEventListener("change", async (event) => {
    if (event.target.id === "module-select") {
      state.project.activeModule = event.target.value;
      setDirty();
      renderStatus();
    }
    if (event.target.id === "source-filter") {
      state.sourceFilter = event.target.value;
      renderNavigator();
    }
    if (event.target.id === "import-files" && event.target.files?.length) {
      try {
        const committed = await importSources(await readFileSources(event.target.files));
        if (committed) closeModal();
      } catch (error) { reportError(error); }
    }
  });

  byId("search").addEventListener("input", debounce((event) => {
    state.search = event.target.value;
    state.listLimit = 300;
    renderNavigator();
    renderCanvas();
    syncNavigationUrl(true);
  }, 80));
  byId("search-definitions").addEventListener("change", (event) => {
    state.searchDefinitions = event.target.checked;
    renderNavigator();
    renderCanvas();
  });

  document.addEventListener("input", (event) => {
    if (event.target.closest("#modal") && event.target.name === "paste") state.importDraft.paste = event.target.value;
    if (event.target.closest("#modal") && event.target.name === "url") state.importDraft.url = event.target.value;
    if (event.target.closest("#modal") && event.target.name) {
      event.target.removeAttribute("aria-invalid");
      byId(`${event.target.id}-error`)?.remove();
      const errorId = `${event.target.id}-error`;
      const describedBy = (event.target.getAttribute("aria-describedby") || "").split(/\s+/).filter((id) => id && id !== errorId);
      if (describedBy.length) event.target.setAttribute("aria-describedby", describedBy.join(" "));
      else event.target.removeAttribute("aria-describedby");
    }
    if (event.target.id === "command-search") {
      const query = event.target.value.toLowerCase();
      byId("modal").querySelectorAll(".palette-result").forEach((row) => {
        row.hidden = !row.textContent.toLowerCase().includes(query);
      });
      movePaletteSelection(0);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (["Enter", " "].includes(event.key) && event.target.matches?.(".entity-tree-row")) {
      event.preventDefault();
      if (event.target.dataset.select) selectEntity(event.target.dataset.select);
      return;
    }
    if (["ArrowRight", "ArrowLeft"].includes(event.key) && event.target.matches?.(".entity-tree-row")) {
      const toggle = event.target.querySelector("[data-tree-toggle]");
      if (!toggle) return;
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      if (event.key === "ArrowRight" && !expanded || event.key === "ArrowLeft" && expanded) {
        event.preventDefault();
        toggleTreeRow(toggle.dataset.treeToggle);
      }
      return;
    }
    const tag = event.target.tagName;
    const editing = ["INPUT", "TEXTAREA", "SELECT"].includes(tag);
    if (event.target.id === "command-search" && ["ArrowDown", "ArrowUp", "Enter"].includes(event.key)) {
      event.preventDefault();
      if (event.key === "Enter") {
        const chosen = byId("modal").querySelector('.palette-result[aria-selected="true"]:not([hidden])');
        chosen?.click();
      } else movePaletteSelection(event.key === "ArrowDown" ? 1 : -1);
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault(); openCommandPalette(); return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z" && !editing) {
      event.preventDefault(); event.shiftKey ? redo() : undo(); return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y" && !editing) {
      event.preventDefault(); redo(); return;
    }
    if (event.key === "/" && !editing) {
      event.preventDefault(); byId("search").focus(); return;
    }
    if (event.key === "Escape") cancelHelp();
  });

  let helpTimer = 0;
  const scheduleHelp = (key, x, y) => {
    clearTimeout(helpTimer);
    helpTimer = setTimeout(() => showHelp(key, x, y, { subject: state.selected }), 500);
  };
  const cancelHelp = () => { clearTimeout(helpTimer); hideHelp(); };
  document.addEventListener("mouseover", (event) => {
    const help = event.target.closest("[data-help]");
    const edge = event.target.closest("[data-edge]");
    const action = event.target.closest("[data-act]");
    if (help) scheduleHelp(help.dataset.help, event.clientX, event.clientY);
    else if (edge) scheduleHelp("relation-edge", event.clientX, event.clientY);
    else if (action) scheduleHelp(action.dataset.act, event.clientX, event.clientY);
  });
  document.addEventListener("mouseout", (event) => {
    if (event.target.closest("[data-help],[data-edge],[data-act]")) cancelHelp();
  });
  document.addEventListener("pointerdown", cancelHelp, true);
  document.addEventListener("focusin", (event) => {
    const help = event.target.closest("[data-help]");
    const action = event.target.closest("[data-act]");
    const edge = event.target.closest("[data-edge]");
    if (!help && !action && !edge) return;
    const target = help || action || edge;
    const rect = target.getBoundingClientRect();
    scheduleHelp(help?.dataset.help || action?.dataset.act || (edge ? "relation-edge" : ""), rect.left, rect.bottom);
  });
  document.addEventListener("focusout", cancelHelp);
  byId("modal-body").addEventListener("focusout", (event) => {
    const control = event.target;
    if (!control.name || !modalControls().includes(control)) return;
    const message = controlErrorText(control);
    if (!message) return;
    if (!control.id) control.id = `modal-${control.name}-field`;
    control.setAttribute("aria-invalid", "true");
    const existing = byId(`${control.id}-error`);
    existing?.remove();
    const inline = document.createElement("span");
    inline.id = `${control.id}-error`;
    inline.className = "field-error";
    inline.textContent = message;
    control.setAttribute("aria-describedby", [...new Set([
      ...(control.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean),
      inline.id,
    ])].join(" "));
    control.insertAdjacentElement("afterend", inline);
  });

  byId("modal-body").addEventListener("dragover", (event) => {
    if (event.target.closest("#drop-zone")) {
      event.preventDefault();
      event.target.closest("#drop-zone").classList.add("drag");
    }
  });
  byId("modal-body").addEventListener("dragleave", (event) => event.target.closest("#drop-zone")?.classList.remove("drag"));
  byId("modal-body").addEventListener("drop", async (event) => {
    const zone = event.target.closest("#drop-zone");
    if (!zone) return;
    event.preventDefault(); zone.classList.remove("drag");
    try { const committed = await importSources(await readFileSources(event.dataTransfer.files)); if (committed) closeModal(); }
    catch (error) { reportError(error); }
  });
}

window.OntologyStudio = {
  createWorkspace,
  parseTurtle,
  parseRdfXml,
  parseOntologyDocument,
  serializeTurtle,
  blankNodePolicy,
  parseManchester,
  expressionToQuads,
  runQualityChecks,
  loadAllStores,
  visibleEntities,
  selectEntity,
  createZip,
  readZip,
  inspectReviewPackage,
  importReviewPackage,
  assertReviewBundleCurrent,
  curie,
  nextIri,
  state,
  init,
};

function bootstrap() {
  if (document.readyState !== "loading") init();
  else document.addEventListener("DOMContentLoaded", init, { once: true });
}

if (typeof document !== "undefined") bootstrap();
