import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";

const root = resolve(".");
const edge = process.env.EDGE_BIN || [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
].find(existsSync);
assert.ok(edge, "Set EDGE_BIN to a Microsoft Edge executable for the browser check.");

const temp = mkdtempSync(join(tmpdir(), "ontology-review-browser-"));
const port = 9229;
const serverPort = 8129;
const server = spawn(
  "python3.12",
  ["-m", "http.server", String(serverPort), "--bind", "127.0.0.1", "--directory", "site"],
  { cwd: root, stdio: "ignore" }
);
const browser = spawn(edge, [
  "--headless=new",
  "--disable-gpu",
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${join(temp, "profile")}`,
  "--no-first-run",
  "about:blank",
], { stdio: "ignore" });

const delay = (milliseconds) => new Promise((resolveDelay) => setTimeout(resolveDelay, milliseconds));
async function waitForPage() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (response.ok) {
        const pages = await response.json();
        const page = pages.find((item) => item.type === "page");
        if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await delay(250);
  }
  throw new Error("Edge CDP endpoint did not become ready.");
}

let socket;
try {
  const socketUrl = await waitForPage();
  socket = new WebSocket(socketUrl);
  await new Promise((resolveSocket, rejectSocket) => {
    socket.addEventListener("open", resolveSocket, { once: true });
    socket.addEventListener("error", rejectSocket, { once: true });
  });
  let nextId = 0;
  const pending = new Map();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const { resolveMessage, rejectMessage } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) rejectMessage(new Error(message.error.message));
    else resolveMessage(message.result);
  });
  const command = (method, params = {}) => new Promise((resolveMessage, rejectMessage) => {
    const id = ++nextId;
    pending.set(id, { resolveMessage, rejectMessage });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const result = await command("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    }
    return result.result.value;
  };
  await command("Page.navigate", {
    url: `http://127.0.0.1:${serverPort}/?local-preview=1`,
  });
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    ready = await evaluate("Boolean(window.OntologyStudio?.state?.project)");
    if (ready) break;
    await delay(250);
  }
  if (!ready) {
    const pageState = await evaluate(`({
      href: location.href,
      readyState: document.readyState,
      body: document.body?.innerText,
      scripts: [...document.scripts].map((script) => script.src),
      studio: typeof window.OntologyStudio,
      schema: typeof window.OntologyReviewSchema,
    })`);
    throw new Error(`Ontology Studio did not initialize: ${JSON.stringify(pageState)}`);
  }

  const fixtureRoot = resolve(root, "tests", "fixtures", "studio-review");
  const entries = [];
  const visit = (directory) => {
    for (const item of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, item.name);
      if (item.isDirectory()) visit(path);
      else entries.push({
        name: relative(fixtureRoot, path).replaceAll("\\", "/"),
        base64: readFileSync(path).toString("base64"),
      });
    }
  };
  visit(fixtureRoot);
  const result = await evaluate(`(async () => {
    const members = ${JSON.stringify(entries)}.map((entry) => ({
      name: entry.name,
      bytes: Uint8Array.from(atob(entry.base64), (character) => character.charCodeAt(0)),
    }));
    const zip = await window.OntologyStudio.createZip(members);
    Object.defineProperty(zip, "name", { value: "browser-review.zip" });
    await window.OntologyStudio.importReviewPackage(zip);
    return {
      mode: window.OntologyStudio.state.mode,
      packageId: window.OntologyStudio.state.project.review.package_id,
      editableModules: window.OntologyStudio.state.project.modules.filter((module) => module.editable).length,
      reviewTabVisible: !document.querySelector('[data-view="Review"]').hidden,
      questionRendered: document.querySelector("#canvas").textContent.includes("FIXTURE-001"),
      affectedLinkRendered: Boolean(document.querySelector("#canvas [data-select]")),
    };
  })()`);
  assert.equal(result.mode, "Review");
  assert.equal(result.packageId, "fixture-product-review");
  assert.equal(result.editableModules, 0);
  assert.equal(result.reviewTabVisible, true);
  assert.equal(result.questionRendered, true);
  assert.equal(result.affectedLinkRendered, true);
  console.log("Ontology review browser checks passed.");
} finally {
  socket?.close();
  const stop = (child) => new Promise((resolveStop) => {
    if (child.exitCode !== null) {
      resolveStop();
      return;
    }
    child.once("exit", resolveStop);
    child.kill();
  });
  await Promise.all([stop(browser), stop(server)]);
  await delay(500);
  rmSync(temp, { recursive: true, force: true });
}
