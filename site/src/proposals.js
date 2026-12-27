"use strict";

(function initializeProposals() {
  const schema = () => window.OntologyReviewSchema;

  function latestState(project, questionId) {
    const events = project.review?.events || [];
    return events
      .filter((event) => event.question_id === questionId)
      .reduce((current, event) => event, null);
  }

  function buildProposal(project, input) {
    if (!project?.review || project.review.workspace_mode !== "review-only") {
      throw new Error("Proposals require an imported review-only workspace.");
    }
    const event = latestState(project, input.question_id);
    if (!event || event.event_type !== "decision-approved") {
      throw new Error("A proposal requires an approved owner-decision event.");
    }
    if (event.package_sha256 !== project.review.package_sha256) {
      throw new Error("The approved decision is stale for the current package.");
    }
    if (!input.affected_iris?.length) throw new Error("A proposal must name affected CCH IRIs.");
    if (!input.expected_entailments?.length || !input.forbidden_entailments?.length) {
      throw new Error("A proposal must name expected and forbidden entailments.");
    }
    for (const key of [
      "proposal_id",
      "intended_meaning",
      "reuse_decision",
      "bfo_placement",
      "relation_decision",
      "review_owner",
      "review_reference",
    ]) schema().requireString(input, key, "proposal");
    return {
      schema_version: 1,
      proposal_id: input.proposal_id,
      source_package_hash: project.review.package_sha256,
      decision_event_ids: [event.event_id],
      affected_cch_iris: input.affected_iris,
      intended_meaning: input.intended_meaning,
      reuse_decision: input.reuse_decision,
      bfo_placement: input.bfo_placement,
      relation_decision: input.relation_decision,
      owl_skos_shacl_changes: input.owl_skos_shacl_changes || [],
      expected_entailments: input.expected_entailments,
      forbidden_entailments: input.forbidden_entailments,
      competency_query_changes: input.competency_query_changes || [],
      mapping_evidence: input.mapping_evidence || [],
      review_owner: input.review_owner,
      review_reference: input.review_reference,
    };
  }

  window.OntologyProposals = Object.freeze({ buildProposal });
})();
