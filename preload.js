const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("cgConfig", {
  apiBase: "http://localhost:4321",
});
