const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("mixDesktopApp", true);
