"use strict";

(function initializeReviewSchema() {
  const HASH_ALGORITHM = "cch-canonical-tree-sha256-v1";
  const encoder = new TextEncoder();

  function fail(message) {
    throw new Error(message);
  }

  function compareUtf8(left, right) {
    const a = encoder.encode(left);
    const b = encoder.encode(right);
    const length = Math.min(a.length, b.length);
    for (let index = 0; index < length; index += 1) {
      if (a[index] !== b[index]) return a[index] - b[index];
    }
    return a.length - b.length;
  }

  function canonicalJson(value) {
    if (value === null) return "null";
    if (typeof value === "boolean") return value ? "true" : "false";
    if (typeof value === "string") return JSON.stringify(value);
    if (typeof value === "number") {
      if (!Number.isFinite(value)) fail("JCS does not allow non-finite numbers.");
      if (Number.isInteger(value) && !Number.isSafeInteger(value)) fail("JCS does not allow unsafe integers.");
      return JSON.stringify(value === 0 ? 0 : value);
    }
    if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
    if (typeof value === "object") {
      return `{${Object.keys(value)
        .sort()
        .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
        .join(",")}}`;
    }
    fail(`Unsupported JSON value: ${typeof value}`);
  }

  async function sha256Hex(bytes) {
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return [...new Uint8Array(digest)]
      .map((value) => value.toString(16).padStart(2, "0"))
      .join("");
  }

  function normalizeMemberPath(path) {
    if (typeof path !== "string" || !path) fail("Package member paths must be nonempty strings.");
    if (path.normalize("NFC") !== path) fail(`Package member path is not NFC-normalized: ${path}`);
    if (path.includes("\\") || path.startsWith("/")) fail(`Unsafe package member path: ${path}`);
    if (/[\u0000-\u001f\u007f]/.test(path)) fail(`Control character in package member path: ${path}`);
    const segments = path.split("/");
    if (segments.some((segment) => segment === "" || segment === "." || segment === "..")) {
      fail(`Ambiguous package member path: ${path}`);
    }
    return path;
  }

  function validateMemberPaths(paths) {
    const normalized = [];
    const seen = new Set();
    const caseFolded = new Map();
    for (const input of paths) {
      const path = normalizeMemberPath(input);
      const folded = path.toLocaleLowerCase("und");
      if (seen.has(path)) fail(`Duplicate package member path: ${path}`);
      if (caseFolded.has(folded)) fail(`Case-colliding package paths: ${caseFolded.get(folded)} and ${path}`);
      seen.add(path);
      caseFolded.set(folded, path);
      normalized.push(path);
    }
    return normalized.sort(compareUtf8);
  }

  function allowedMember(path) {
    return path === "manifest.json"
      || /^ontology\/[^/]+\.ttl$/.test(path)
      || path === "review/review-envelope.json"
      || path === "review/evidence-index.json"
      || path === "review/response-template.json"
      || /^dependencies\/vendor\/[^/]+(?:\/[^/]+)*$/.test(path)
      || path === "dependencies/catalog-v001.xml"
      || path === "dependencies/dependencies.lock.json"
      || /^validation\/[^/]+\.json$/.test(path);
  }

  function requireString(record, key, context) {
    if (typeof record[key] !== "string" || !record[key].trim()) fail(`${context}.${key} is required.`);
    return record[key];
  }

  function requireStringArray(record, key, context) {
    if (!Array.isArray(record[key]) || record[key].some((value) => typeof value !== "string" || !value)) {
      fail(`${context}.${key} must be an array of nonempty strings.`);
    }
    return record[key];
  }

  function uniqueRecords(records, idKey, context) {
    if (!Array.isArray(records)) fail(`${context} must be an array.`);
    const ids = new Set();
    for (const record of records) {
      if (!record || typeof record !== "object") fail(`${context} entries must be objects.`);
      const keys = Array.isArray(idKey) ? idKey : [idKey];
      const key = keys.find((candidate) => typeof record[candidate] === "string" && record[candidate]);
      const id = key ? record[key] : null;
      if (!id) fail(`${context} entries must contain one of ${keys.join(", ")}.`);
      if (ids.has(id)) fail(`Duplicate ${context} ID: ${id}`);
      ids.add(id);
    }
    return ids;
  }

  function validateManifest(manifest) {
    if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) fail("manifest.json must contain an object.");
    if (manifest.schema_version !== 1) fail("Unsupported manifest schema version.");
    for (const key of [
      "package_id",
      "cch_snapshot_version",
      "cch_snapshot_manifest_sha256",
      "review_envelope",
      "review_envelope_sha256",
      "evidence_index",
      "evidence_index_sha256",
      "package_sha256",
    ]) requireString(manifest, key, "manifest");
    for (const key of [
      "ontology_files",
      "included_populations",
      "excluded_populations",
      "competency_question_ids",
      "validation_files",
    ]) requireStringArray(manifest, key, "manifest");
    if (!manifest.expected_individual_counts_by_role
      || typeof manifest.expected_individual_counts_by_role !== "object"
      || Array.isArray(manifest.expected_individual_counts_by_role)) {
      fail("manifest.expected_individual_counts_by_role must be an object.");
    }
    if (manifest.hash_algorithm && manifest.hash_algorithm !== HASH_ALGORITHM) {
      fail(`Unsupported manifest hash algorithm: ${manifest.hash_algorithm}`);
    }
    if (manifest.release_state !== "development-review") {
      fail("Studio review packages must use release_state development-review.");
    }
    validateMemberPaths([
      ...manifest.ontology_files,
      ...manifest.validation_files,
      manifest.review_envelope,
      manifest.evidence_index,
    ]).forEach((path) => {
      if (!allowedMember(path)) fail(`Manifest names a member outside the allowlist: ${path}`);
    });
    return manifest;
  }

  function validateEvidenceIndex(index) {
    if (!index || typeof index !== "object" || Array.isArray(index)) fail("evidence-index.json must contain an object.");
    const evidence = Array.isArray(index.evidence) ? index.evidence : index;
    if (!Array.isArray(evidence)) fail("Evidence index must contain an evidence array or be an array.");
    const ids = uniqueRecords(evidence, "evidence_id", "evidence");
    for (const record of evidence) {
      for (const key of ["source_sha256", "source_path", "locator", "anchor", "evidence_type", "interpretation"]) {
        requireString(record, key, "evidence");
      }
      if (
        record.source_path.startsWith("/")
        || /^[A-Za-z]:/.test(record.source_path)
        || record.source_path.includes("\\")
      ) fail(`Evidence source path must be package-relative: ${record.source_path}`);
    }
    return ids;
  }

  function validateReviewEnvelope(envelope) {
    if (!envelope || typeof envelope !== "object" || Array.isArray(envelope)) fail("review-envelope.json must contain an object.");
    if (envelope.schema_version !== 1) fail("Unsupported review envelope schema version.");
    requireString(envelope, "package_id", "review envelope");
    requireString(envelope, "source_fingerprint", "review envelope");
    uniqueRecords(envelope.term_packets, ["packet_id", "id"], "term_packets");
    uniqueRecords(envelope.competency_packets, ["packet_id", "id"], "competency_packets");
    uniqueRecords(envelope.specialist_packets, ["packet_id", "id"], "specialist_packets");
    uniqueRecords(envelope.batch_routes, ["route_id", "id"], "batch_routes");
    const questionIds = uniqueRecords(envelope.questions, "question_id", "questions");
    for (const question of envelope.questions) {
      for (const key of [
        "category", "priority", "question", "current_evidence", "why_needed",
        "consequences", "recommendation", "decision_owner_role",
      ]) requireString(question, key, "question");
      for (const key of [
        "options", "affected_iris", "competency_question_ids", "evidence_ids",
      ]) requireStringArray(question, key, "question");
      if (!question.options.length) fail(`Question ${question.question_id} has no options.`);
    }
    return { envelope, questionIds };
  }

  function validateDecisionEnvelope(decision) {
    if (!decision || typeof decision !== "object" || Array.isArray(decision)) fail("Decision envelope must contain an object.");
    if (decision.schema_version !== 1) fail("Unsupported decision envelope schema version.");
    for (const key of ["package_id", "package_sha256", "source_fingerprint"]) requireString(decision, key, "decision envelope");
    uniqueRecords(decision.responses, "question_id", "responses");
    for (const response of decision.responses) {
      for (const key of ["selected_option", "answer", "rationale", "review_reference", "decision_owner"]) {
        if (typeof response[key] !== "string") fail(`response.${key} must be a string.`);
      }
      requireString(response, "status", "response");
      if (!["open", "answered", "needs-evidence", "deferred", "not-applicable"].includes(response.status)) {
        fail(`Invalid response status: ${response.status}`);
      }
      requireString(response, "decision_owner", "response");
      if (response.status === "answered" && (!response.answer || !response.rationale || !response.review_reference)) {
        fail(`Answered response ${response.question_id} requires an answer, rationale and review reference.`);
      }
    }
    return decision;
  }

  function transitionAllowed(current, event) {
    const transitions = {
      open: new Set(["response-saved", "needs-evidence", "decision-deferred"]),
      answered: new Set(["response-saved", "decision-approved", "decision-rejected", "decision-not-applicable"]),
      "needs-evidence": new Set(["response-saved"]),
      deferred: new Set(["decision-reopened"]),
      approved: new Set(["decision-reopened"]),
      rejected: new Set(["decision-reopened"]),
    };
    return Boolean(transitions[current]?.has(event));
  }

  async function packageTreeHash(entries) {
    const paths = validateMemberPaths([...entries.keys()]);
    paths.forEach((path) => {
      if (!allowedMember(path)) fail(`Package member is outside the allowlist: ${path}`);
    });
    const manifestBytes = entries.get("manifest.json");
    if (!manifestBytes) fail("Package has no manifest.json member.");
    const manifest = JSON.parse(new TextDecoder().decode(manifestBytes));
    validateManifest({
      ...manifest,
      package_sha256: manifest.package_sha256 || "pending",
    });
    const canonicalManifest = { ...manifest, package_sha256: "" };
    const canonicalManifestBytes = encoder.encode(canonicalJson(canonicalManifest));
    const lines = [];
    for (const path of paths.filter((item) => item !== "manifest.json")) {
      const bytes = entries.get(path);
      const digest = await sha256Hex(bytes);
      lines.push(`${path}\u0000${bytes.byteLength}\u0000${digest}\n`);
    }
    lines.push(`manifest.json\u0000${canonicalManifestBytes.byteLength}\u0000${await sha256Hex(canonicalManifestBytes)}\n`);
    return sha256Hex(encoder.encode(lines.join("")));
  }

  async function verifyPackage(entries) {
    const paths = validateMemberPaths([...entries.keys()]);
    const manifestBytes = entries.get("manifest.json");
    if (!manifestBytes) fail("Package has no manifest.json member.");
    const manifest = validateManifest(JSON.parse(new TextDecoder().decode(manifestBytes)));
    paths.forEach((path) => {
      if (!allowedMember(path)) fail(`Package member is outside the allowlist: ${path}`);
    });
    const required = new Set([
      ...manifest.ontology_files,
      manifest.review_envelope,
      manifest.evidence_index,
      ...manifest.validation_files,
      "dependencies/catalog-v001.xml",
      "dependencies/dependencies.lock.json",
      "review/response-template.json",
    ]);
    for (const path of required) {
      if (!entries.has(path)) fail(`Package is incomplete; missing ${path}.`);
    }
    for (const field of ["review_envelope", "evidence_index"]) {
      const hashField = `${field}_sha256`;
      const path = manifest[field];
      const digest = await sha256Hex(entries.get(path));
      if (digest !== manifest[hashField]) fail(`Package member hash mismatch: ${path}`);
    }
    const hash = await packageTreeHash(entries);
    if (hash !== manifest.package_sha256) fail("Package tree hash mismatch; the review bundle changed.");
    const review = validateReviewEnvelope(JSON.parse(new TextDecoder().decode(entries.get(manifest.review_envelope))));
    if (review.envelope.package_id !== manifest.package_id) {
      fail("Review envelope package binding mismatch.");
    }
    const evidence = validateEvidenceIndex(JSON.parse(new TextDecoder().decode(entries.get(manifest.evidence_index))));
    for (const question of review.envelope.questions) {
      for (const evidenceId of question.evidence_ids) {
        if (!evidence.has(evidenceId)) fail(`Question ${question.question_id} names unresolved evidence ${evidenceId}.`);
      }
      if (question.affected_iris.length === 0) {
        fail(`Question ${question.question_id} must name an affected IRI or explicit external evidence.`);
      }
    }
    const evidenceDocument = JSON.parse(new TextDecoder().decode(entries.get(manifest.evidence_index)));
    for (const record of evidenceDocument.evidence || []) {
      if (entries.has(record.source_path)
        && await sha256Hex(entries.get(record.source_path)) !== record.source_sha256) {
        fail(`Evidence source hash mismatch: ${record.source_path}`);
      }
    }
    return {
      manifest,
      review: review.envelope,
      evidenceIds: [...evidence],
      responseTemplate: validateDecisionEnvelope({
        ...JSON.parse(new TextDecoder().decode(entries.get("review/response-template.json"))),
        package_sha256: manifest.package_sha256,
      }),
      paths,
    };
  }

  window.OntologyReviewSchema = Object.freeze({
    HASH_ALGORITHM,
    allowedMember,
    canonicalJson,
    packageTreeHash,
    normalizeMemberPath,
    requireString,
    sha256Hex,
    transitionAllowed,
    validateDecisionEnvelope,
    validateEvidenceIndex,
    validateManifest,
    validateMemberPaths,
    validateReviewEnvelope,
    verifyPackage,
  });
})();
