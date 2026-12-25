const { contextBridge, ipcRenderer } = require("electron");

const listen = (channel) => (callback) => ipcRenderer.on(channel, (_event, data) => callback(data));

contextBridge.exposeInMainWorld("neo", {
  state: () => ipcRenderer.invoke("state"),
  library: () => ipcRenderer.invoke("library"),
  openFolder: (id) => ipcRenderer.invoke("open-folder", id),
  testPremiere: () => ipcRenderer.invoke("premiere-test"),
  onPremiere: listen("premiere"),
  onProblem: listen("problem"),
});
