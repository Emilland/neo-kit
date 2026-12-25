const ppro = require("premierepro");
const { host } = require("uxp");

const APP_URL = "ws://localhost:47800";
const RETRY = 3000;
let socket = null;

const show = (id, text) => (document.getElementById(id).textContent = text);

async function projectInfo() {
  const project = await ppro.Project.getActiveProject();
  const sequence = project ? await project.getActiveSequence() : null;
  const info = { project: project ? project.name : "", sequence: sequence ? sequence.name : "" };
  show("project", info.project ? `${info.project}${info.sequence ? ` / ${info.sequence}` : ""}` : "Layihə açıq deyil");
  return info;
}

const commands = { projectInfo };

async function handle(raw) {
  const message = JSON.parse(raw);
  if (message.type !== "request") return;
  const reply = { type: "reply", id: message.id };
  try {
    const command = commands[message.command];
    if (!command) throw new Error(`Naməlum əmr: ${message.command}`);
    reply.data = await command(message.data);
    reply.ok = true;
  } catch (error) {
    reply.ok = false;
    reply.error = error.message || String(error);
  }
  socket.send(JSON.stringify(reply));
}

function connect() {
  try {
    socket = new WebSocket(APP_URL);
  } catch (error) {
    show("status", `Bağlantı xətası: ${error.message}`);
    setTimeout(connect, RETRY);
    return;
  }
  socket.onopen = () => {
    show("status", "Neo Kit tətbiqinə qoşuldu");
    socket.send(JSON.stringify({ type: "hello", host: "premierepro", version: host.version }));
  };
  socket.onmessage = (event) => handle(event.data).catch((error) => console.error(error));
  socket.onclose = () => {
    show("status", "Neo Kit tətbiqini aç");
    setTimeout(connect, RETRY);
  };
}

connect();
projectInfo().catch((error) => console.error(error));
