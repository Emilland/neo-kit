// WebSocket bridge between the desktop app and the Premiere panel.
const { EventEmitter } = require("node:events");
const { WebSocketServer } = require("ws");

const PORT = 47800;
const REQUEST_TIMEOUT = 5000;

class Bridge extends EventEmitter {
  constructor({ port = PORT, timeout = REQUEST_TIMEOUT } = {}) {
    super();
    this.port = port;
    this.timeout = timeout;
    this.servers = [];
    this.panel = null;
    this.pending = new Map();
    this.nextId = 1;
  }

  // "localhost" may resolve to IPv4 or IPv6, so listen on both loopback addresses.
  async start() {
    await this.listen("127.0.0.1");
    try {
      await this.listen("::1");
    } catch (error) {
      if (!["EADDRNOTAVAIL", "EAFNOSUPPORT"].includes(error.code)) throw error;
    }
  }

  listen(host) {
    return new Promise((resolve, reject) => {
      const server = new WebSocketServer({
        host,
        port: this.port,
        maxPayload: 1024 * 1024,
        // Web pages can reach localhost too: refuse every browser origin.
        verifyClient: ({ origin }) => {
          const allowed = !/^https?:/i.test(origin || "");
          if (!allowed) this.emit("rejected", origin);
          return allowed;
        },
      });
      server.once("error", reject);
      server.once("listening", () => {
        server.off("error", reject);
        server.on("error", (error) => this.emit("problem", error));
        this.servers.push(server);
        resolve();
      });
      server.on("connection", (socket) => this.accept(socket));
    });
  }

  accept(socket) {
    socket.on("error", () => socket.close());
    socket.on("message", (raw) => {
      let message;
      try {
        message = JSON.parse(raw);
      } catch {
        return;
      }
      if (!message || typeof message !== "object") return;
      if (message.type === "hello" && message.host === "premierepro") {
        const old = this.panel && this.panel.socket;
        this.panel = { socket, version: String(message.version || "") };
        if (old && old !== socket) old.close();
        this.emit("status", this.status());
      } else if (message.type === "reply" && this.panel && this.panel.socket === socket) {
        const request = this.pending.get(message.id);
        if (!request) return;
        this.pending.delete(message.id);
        clearTimeout(request.timer);
        if (message.ok) request.resolve(message.data);
        else request.reject(new Error(String(message.error || "Panel xəta qaytardı")));
      }
    });
    socket.on("close", () => {
      if (!this.panel || this.panel.socket !== socket) return;
      this.panel = null;
      this.failPending("Premiere paneli ayrıldı");
      this.emit("status", this.status());
    });
  }

  failPending(text) {
    for (const request of this.pending.values()) {
      clearTimeout(request.timer);
      request.reject(new Error(text));
    }
    this.pending.clear();
  }

  status() {
    return { connected: Boolean(this.panel), version: this.panel ? this.panel.version : "" };
  }

  request(command, data = {}) {
    if (!this.panel) return Promise.reject(new Error("Premiere paneli qoşulmayıb"));
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error("Premiere cavab vermədi"));
      }, this.timeout);
      this.pending.set(id, { resolve, reject, timer });
      this.panel.socket.send(JSON.stringify({ type: "request", id, command, data }));
    });
  }

  stop() {
    this.failPending("Neo Kit bağlanır");
    for (const server of this.servers) {
      for (const client of server.clients) client.terminate();
      server.close();
    }
    this.servers = [];
  }
}

module.exports = { Bridge, PORT };
