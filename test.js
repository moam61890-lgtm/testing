const assert = require("node:assert");
const { spawn } = require("node:child_process");
const path = require("node:path");

const PORT = 4310;
const base = `http://127.0.0.1:${PORT}`;

async function waitForServer(timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${base}/health`);
      if (res.ok) return;
    } catch {
      // server not ready yet
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("Server did not become ready in time");
}

async function main() {
  const child = spawn(process.execPath, [path.join(__dirname, "server.js")], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: "inherit",
  });

  try {
    await waitForServer();

    const health = await fetch(`${base}/health`);
    assert.strictEqual(health.status, 200);
    const body = await health.json();
    assert.deepStrictEqual(body, { status: "ok" });

    const home = await fetch(`${base}/`);
    assert.strictEqual(home.status, 200);
    const html = await home.text();
    assert.ok(html.includes("<h1>testing</h1>"), "home page should include heading");

    const missing = await fetch(`${base}/does-not-exist`);
    assert.strictEqual(missing.status, 404);

    console.log("ok - server responds on /, /health and returns 404 otherwise");
  } finally {
    child.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
