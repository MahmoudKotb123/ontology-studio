import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";

const root = resolve(".");
const configSource = readFileSync(resolve(root, "site", "src", "supabase-config.js"), "utf8");
const cloudSource = readFileSync(resolve(root, "site", "src", "cloud.js"), "utf8");
const migration = readFileSync(
  resolve(root, "supabase", "migrations", "20261202132700_one_owner_cloud_workspaces.sql"),
  "utf8"
);

const calls = {
  created: [],
  oauth: [],
  rpc: [],
  queries: [],
};

class Query {
  constructor(table) {
    this.table = table;
  }

  select(columns) {
    calls.queries.push({ table: this.table, columns });
    return this;
  }

  eq() {
    return this;
  }

  order() {
    return Promise.resolve({ data: [], error: null });
  }

  single() {
    return Promise.resolve({
      data: { id: "workspace-1", schema_version: 1, revision: 4, data: { id: "workspace-1" } },
      error: null,
    });
  }
}

const client = {
  auth: {
    getSession: async () => ({
      data: { session: { user: { id: "supabase-user", email: "owner@example.test" } } },
      error: null,
    }),
    signInWithOAuth: async (options) => {
      calls.oauth.push(options);
      return { data: { provider: "github" }, error: null };
    },
    signOut: async () => ({ data: {}, error: null }),
  },
  from: (table) => new Query(table),
  rpc: async (name, args) => {
    calls.rpc.push({ name, args });
    if (name === "is_allowed_github_user") return { data: true, error: null };
    if (name === "save_workspace") return {
      data: { id: "workspace-1", revision: args.p_expected_revision === null ? 1 : 5 },
      error: null,
    };
    if (name === "delete_workspace") return { data: true, error: null };
    return { data: null, error: { message: `Unexpected RPC: ${name}` } };
  },
};

const window = {
  location: new URL("https://mahmoudkotb123.github.io/ontology-studio/?source=test#fragment"),
  supabase: {
    createClient(url, key, options) {
      calls.created.push({ url, key, options });
      return client;
    },
  },
};

const context = vm.createContext({ window, URL });
vm.runInContext(configSource, context, { filename: "supabase-config.js" });
vm.runInContext(cloudSource, context, { filename: "cloud.js" });

const cloud = window.OntologyCloud;
assert.ok(cloud, "cloud repository is initialized");
assert.equal(calls.created[0].url, "https://olyclmpdwrjqnwkuuapz.supabase.co");
assert.match(calls.created[0].key, /^sb_publishable_/);
assert.equal(calls.created[0].options.auth.detectSessionInUrl, true);

assert.equal(await cloud.isAllowedUser(), true);
assert.equal(calls.rpc.at(-1).name, "is_allowed_github_user");

await cloud.signIn();
assert.equal(calls.oauth[0].provider, "github");
assert.equal(
  calls.oauth[0].options.redirectTo,
  "https://mahmoudkotb123.github.io/ontology-studio/",
  "OAuth callback strips transient query and fragment data"
);

const project = { id: "workspace-1", schemaVersion: 1, title: "Test" };
const saved = await cloud.saveWorkspace(project, 4);
assert.equal(saved.revision, 5);
assert.equal(calls.rpc.at(-1).args.p_project, project);
assert.equal(
  calls.rpc.at(-1).args.p_expected_revision,
  4,
  "cloud save sends the revision used for optimistic conflict detection"
);

await cloud.deleteWorkspace("workspace-1");
assert.equal(calls.rpc.at(-1).args.p_workspace_id, "workspace-1");

assert.match(migration, /identities\.provider_id = '306690510'/);
assert.match(migration, /enable row level security/);
assert.match(migration, /revoke all on table public\.workspaces from anon, authenticated/);
assert.match(migration, /limit 3/);
assert.doesNotMatch(migration, /user_metadata/, "database allowlist must not trust user-editable metadata");
assert.doesNotMatch(migration, /service_role/);
assert.doesNotMatch(cloudSource, /\.from\([^)]*\)\s*\.delete\(/);
assert.doesNotMatch(configSource, /service_role|secret|password/i);

console.log("Supabase integration checks passed.");
