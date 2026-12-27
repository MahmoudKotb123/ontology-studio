"use strict";

(function initializeReviewWorkflow() {
  const OWL = "http://www.w3.org/2002/07/owl#";
  const RDF_TYPE = "http://www.w3.org/1999/02/22-rdf-syntax-ns#type";

  function schema() {
    if (!window.OntologyReviewSchema) throw new Error("Review schema module is unavailable.");
    return window.OntologyReviewSchema;
  }

  function objectValue(record, key, context) {
    return schema().requireString(record, key, context);
  }

  function importTargets(quads) {
    return [...new Set(quads
      .filter((quad) => quad.predicate.value === `${OWL}imports` && quad.object.termType === "NamedNode")
      .map((quad) => quad.object.value))];
  }

  function ontologyIdentity(quads) {
    const declaration = quads.find((quad) =>
      quad.predicate.value === RDF_TYPE
      && quad.object.value === `${OWL}Ontology`
      && quad.subject.termType === "NamedNode"
    );
    if (!declaration) return null;
    const version = quads.find((quad) =>
      quad.subject.value === declaration.subject.value
      && quad.predicate.value === `${OWL}versionIRI`
      && quad.object.termType === "NamedNode"
    );
    return {
      iri: declaration.subject.value,
      versionIri: version?.object.value || "",
    };
  }

  function semanticRole(iri) {
    if (iri.startsWith("https://cchellenic.org/value/product/")) return "atomic-code-value";
    if (iri.startsWith("https://cchellenic.org/individual/product/")) return "governed-combination-record";
    return "unclassified-individual";
  }

  async function validateDependencyClosure(entries, parsedSources, manifest) {
    const lockPath = "dependencies/dependencies.lock.json";
    const lockBytes = entries.get(lockPath);
    if (!lockBytes) throw new Error("Package dependency lock is missing.");
    const lock = JSON.parse(new TextDecoder().decode(lockBytes));
    if (!Array.isArray(lock.dependencies)) throw new Error("Dependency lock must contain a dependencies array.");
    const localByIri = new Map();
    const seenPaths = new Set();
    for (const dependency of lock.dependencies) {
      const iri = objectValue(dependency, "iri", "dependency");
      objectValue(dependency, "version", "dependency");
      objectValue(dependency, "source", "dependency");
      const rawHash = objectValue(dependency, "raw_sha256", "dependency");
      const localPath = schema().normalizeMemberPath(objectValue(dependency, "local_path", "dependency"));
      if (seenPaths.has(localPath)) throw new Error(`Duplicate dependency path: ${localPath}`);
      if (!entries.has(localPath)) throw new Error(`Pinned dependency is missing from the package: ${localPath}`);
      const actualHash = await schema().sha256Hex(entries.get(localPath));
      if (rawHash !== actualHash) throw new Error(`Pinned dependency hash mismatch: ${localPath}`);
      if (localByIri.has(iri)) throw new Error(`Duplicate pinned dependency IRI: ${iri}`);
      localByIri.set(iri, localPath);
      seenPaths.add(localPath);
    }

    const identities = new Map();
    for (const source of parsedSources) {
      const identity = ontologyIdentity(source.quads);
      if (!identity) throw new Error(`Ontology source has no owl:Ontology declaration: ${source.path}`);
      identities.set(identity.iri, source.path);
      if (identity.versionIri) identities.set(identity.versionIri, source.path);
    }
    for (const source of parsedSources) {
      for (const target of importTargets(source.quads)) {
        if (!identities.has(target) && !localByIri.has(target)) {
          throw new Error(`Unresolved or unpinned OWL import in ${source.path}: ${target}`);
        }
        if (localByIri.has(target) && !identities.has(target)) {
          throw new Error(`Pinned dependency was not parsed for ${target}: ${localByIri.get(target)}`);
        }
        if (
          identities.has(target)
          && !localByIri.has(target)
          && !manifest.ontology_files.includes(identities.get(target))
        ) {
          throw new Error(`Unpinned remote OWL import in ${source.path}: ${target}`);
        }
      }
    }

    const catalogBytes = entries.get("dependencies/catalog-v001.xml");
    const catalog = new TextDecoder().decode(catalogBytes);
    for (const localPath of seenPaths) {
      const relative = localPath.replace(/^dependencies\//, "");
      if (!catalog.includes(relative)) throw new Error(`Ontology catalog does not map pinned dependency ${localPath}.`);
    }
    return { lock, identities };
  }

  function privatePopulationFindings(quads) {
    const skuMaterial = "https://cchellenic.org/id/CCH_0000224";
    const findings = [];
    const named = quads
      .filter((quad) =>
        quad.predicate.value === RDF_TYPE
        && quad.object.value === `${OWL}NamedIndividual`
        && quad.subject.termType === "NamedNode"
      )
      .map((quad) => quad.subject.value);
    for (const iri of named) {
      if (iri.includes("/material/") || iri.includes("/source-record/")) {
        findings.push(`Private Material or source-record individual is present: ${iri}`);
      }
      if (quads.some((quad) =>
        quad.subject.value === iri
        && quad.predicate.value === RDF_TYPE
        && quad.object.value === skuMaterial
      )) findings.push(`CCH_0000224 individual is present: ${iri}`);
    }
    return findings;
  }

  function validatePopulationCounts(parsedSources, expected) {
    const counts = {};
    for (const source of parsedSources) {
      for (const quad of source.quads) {
        if (quad.predicate.value !== RDF_TYPE || quad.object.value !== `${OWL}NamedIndividual`) continue;
        const role = semanticRole(quad.subject.value);
        counts[role] = (counts[role] || 0) + 1;
      }
    }
    for (const [role, value] of Object.entries(expected || {})) {
      if (!Number.isInteger(value) || value < 0) throw new Error(`Invalid expected count for ${role}.`);
      if ((counts[role] || 0) !== value) {
        throw new Error(`Individual role count mismatch for ${role}: expected ${value}, found ${counts[role] || 0}.`);
      }
    }
    return counts;
  }

  async function inspectPackage(entries, parsedSources, verified) {
    await validateDependencyClosure(entries, parsedSources, verified.manifest);
    const allQuads = parsedSources.flatMap((source) => source.quads);
    const privateFindings = privatePopulationFindings(allQuads);
    if (privateFindings.length) throw new Error(privateFindings[0]);
    const counts = validatePopulationCounts(parsedSources, verified.manifest.expected_individual_counts_by_role);
    const loadedIris = new Set(allQuads.map((quad) => quad.subject.value).filter((value) => typeof value === "string"));
    const externalEvidence = [];
    for (const question of verified.review.questions) {
      for (const iri of question.affected_iris) {
        if (!loadedIris.has(iri)) {
          if (iri.startsWith("https://cchellenic.org/")) {
            throw new Error(`Question ${question.question_id} names missing affected CCH IRI ${iri}.`);
          }
          externalEvidence.push({ questionId: question.question_id, iri });
        }
      }
    }
    const responseTemplate = verified.responseTemplate;
    if (responseTemplate.package_id !== verified.manifest.package_id
      || responseTemplate.package_sha256 !== verified.manifest.package_sha256
      || responseTemplate.source_fingerprint !== verified.review.source_fingerprint) {
      throw new Error("Response template is bound to a different review package.");
    }
    return {
      counts,
      externalEvidence,
      reviewedAt: new Date().toISOString(),
    };
  }

  function envelopeFromResponses(project) {
    const review = project.review;
    schema().validateManifest({
      schema_version: 1,
      package_id: review.package_id,
      cch_snapshot_version: review.cch_snapshot_version,
      cch_snapshot_manifest_sha256: review.cch_snapshot_manifest_sha256,
      ontology_files: review.ontology_files,
      review_envelope: "review/review-envelope.json",
      review_envelope_sha256: review.review_envelope_sha256,
      evidence_index: "review/evidence-index.json",
      evidence_index_sha256: review.evidence_index_sha256,
      included_populations: review.included_populations,
      excluded_populations: review.excluded_populations,
      expected_individual_counts_by_role: review.expected_individual_counts_by_role,
      competency_question_ids: review.competency_question_ids,
      validation_files: review.validation_files,
      package_sha256: review.package_sha256,
      release_state: "development-review",
    });
    return schema().validateDecisionEnvelope({
      schema_version: 1,
      package_id: review.package_id,
      package_sha256: review.package_sha256,
      source_fingerprint: review.source_fingerprint,
      responses: Object.values(review.responses || {}),
    });
  }

  function responseFor(project, questionId) {
    return project.review?.responses?.[questionId] || {
      question_id: questionId,
      selected_option: "",
      answer: "",
      rationale: "",
      review_reference: "",
      decision_owner: "",
      status: "open",
    };
  }

  window.OntologyReview = Object.freeze({
    envelopeFromResponses,
    inspectPackage,
    responseFor,
  });
})();
