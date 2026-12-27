"use strict";

(function initializeCloudRepository() {
  const config = window.ONTOLOGY_SUPABASE_CONFIG;
  if (!config?.url || !config?.publishableKey || !window.supabase?.createClient) {
    window.OntologyCloud = null;
    return;
  }

  const client = window.supabase.createClient(config.url, config.publishableKey, {
    auth: {
      autoRefreshToken: true,
      detectSessionInUrl: true,
      persistSession: true,
    },
  });

  function unwrap({ data, error }) {
    if (error) throw error;
    return data;
  }

  async function getUser() {
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    return data.session?.user || null;
  }

  window.OntologyCloud = {
    client,

    async signIn() {
      const redirectTo = new URL(window.location.href);
      redirectTo.search = "";
      redirectTo.hash = "";
      unwrap(await client.auth.signInWithOAuth({
        provider: "github",
        options: { redirectTo: redirectTo.href },
      }));
    },

    async signOut() {
      unwrap(await client.auth.signOut());
    },

    getUser,

    async isAllowedUser() {
      return Boolean(unwrap(await client.rpc("is_allowed_github_user")));
    },

    async listWorkspaces() {
      return unwrap(await client
        .from("workspaces")
        .select("id,title,schema_version,revision,created_at,updated_at")
        .order("updated_at", { ascending: false }));
    },

    async loadWorkspace(id) {
      return unwrap(await client
        .from("workspaces")
        .select("id,title,schema_version,revision,data,created_at,updated_at")
        .eq("id", id)
        .single());
    },

    async saveWorkspace(project, expectedRevision) {
      return unwrap(await client.rpc("save_workspace", {
        p_project: project,
        p_expected_revision: expectedRevision ?? null,
      }));
    },

    async listCheckpoints(workspaceId) {
      return unwrap(await client
        .from("workspace_revisions")
        .select("revision,title,schema_version,created_at")
        .eq("workspace_id", workspaceId)
        .order("revision", { ascending: false }));
    },

    async loadCheckpoint(workspaceId, revision) {
      return unwrap(await client
        .from("workspace_revisions")
        .select("workspace_id,revision,title,schema_version,data,created_at")
        .eq("workspace_id", workspaceId)
        .eq("revision", revision)
        .single());
    },

    async deleteWorkspace(id) {
      const deleted = unwrap(await client.rpc("delete_workspace", { p_workspace_id: id }));
      if (!deleted) throw new Error("The cloud workspace was not found or was not deleted.");
    },

    async saveReviewEvent(event) {
      return unwrap(await client.rpc("save_review_event", {
        p_event_type: event.event_type,
        p_bundle_id: event.package_id,
        p_package_sha256: event.package_sha256,
        p_question_id: event.question_id,
        p_actor_role: event.actor_role,
        p_payload: event.payload || {},
        p_previous_event_id: event.previous_event_id || null,
      }));
    },

    async approveReviewDecision(event) {
      return unwrap(await client.rpc("approve_review_decision", {
        p_bundle_id: event.package_id,
        p_package_sha256: event.package_sha256,
        p_question_id: event.question_id,
        p_actor_role: event.actor_role,
        p_review_reference: event.review_reference,
        p_previous_event_id: event.previous_event_id,
        p_payload: event.payload || {},
      }));
    },

    async createReviewCheckpoint(checkpoint) {
      return unwrap(await client.rpc("create_review_checkpoint", {
        p_bundle_id: checkpoint.package_id,
        p_package_sha256: checkpoint.package_sha256,
        p_selected_event_id: checkpoint.selected_event_id,
        p_checkpoint: checkpoint.data,
      }));
    },

    async restoreReviewCheckpoint(bundleId, packageHash, checkpointId) {
      return unwrap(await client.rpc("restore_review_checkpoint", {
        p_bundle_id: bundleId,
        p_package_sha256: packageHash,
        p_checkpoint_id: checkpointId,
      }));
    },

    async exportReviewDecisions(bundleId, packageHash) {
      return unwrap(await client.rpc("export_review_decisions", {
        p_bundle_id: bundleId,
        p_package_sha256: packageHash,
      }));
    },
  };
})();
