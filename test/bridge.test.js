const test = require("node:test");
const assert = require("node:assert");
const { once } = require("node:events");
const { WebSocket } = require("ws");
const { Bridge } = require("../app/bridge");

const PORT = 47899;

async function withBridge(run) {
  const bridge = new Bridge({ port: PORT, timeout: 200 });
  await bridge.start();
  try {
    await run(bridge);
  } finally {
    bridge.stop();
  }
}

async function connectPanel(bridge, answer) {
  const socket = new WebSocket(`ws://localhost:${PORT}`);
  socket.on("message", (raw) => {
    const message = JSON.parse(raw);
    if (answer) socket.send(JSON.stringify({ type: "reply", id: message.id, ...answer(message) }));
  });
  await once(socket, "open");
  const status = once(bridge, "status");
  socket.send(JSON.stringify({ type: "hello", host: "premierepro", version: "27.0.0" }));
  await status;
  return socket;
}

test("panel connects and answers", () =>
  withBridge(async (bridge) => {
    await connectPanel(bridge, () => ({ ok: true, data: { project: "A.prproj", sequence: "S1" } }));
    assert.deepEqual(bridge.status(), { connected: true, version: "27.0.0" });
    assert.deepEqual(await bridge.request("projectInfo"), { project: "A.prproj", sequence: "S1" });
  }));

test("panel error and timeout reach the caller", () =>
  withBridge(async (bridge) => {
    await connectPanel(bridge, (m) => (m.command === "bad" ? { ok: false, error: "xəta" } : { id: -1 }));
    await assert.rejects(bridge.request("bad"), /xəta/);
    await assert.rejects(bridge.request("silent"), /cavab vermədi/);
  }));

test("closing the panel clears the status and open requests", () =>
  withBridge(async (bridge) => {
    const socket = await connectPanel(bridge);
    const request = assert.rejects(bridge.request("projectInfo"), /ayrıldı/);
    socket.close();
    await request;
    assert.equal(bridge.status().connected, false);
    await assert.rejects(bridge.request("projectInfo"), /qoşulmayıb/);
  }));

test("web pages and broken messages are refused", () =>
  withBridge(async (bridge) => {
    const page = new WebSocket(`ws://localhost:${PORT}`, { origin: "https://example.com" });
    const [error] = await once(page, "error");
    assert.match(error.message, /401/);
    const socket = await connectPanel(bridge);
    socket.send("not json");
    socket.send("null");
    await new Promise((r) => setTimeout(r, 50));
    assert.equal(bridge.status().connected, true);
  }));
