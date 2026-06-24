import { contextBridge } from "electron";

const bridgeApi = {
  ping() {
    return "myverse-editor-preload-ready";
  },
  platform() {
    return process.platform;
  },
};

contextBridge.exposeInMainWorld("myverseEditor", bridgeApi);

export type EditorPreloadApi = typeof bridgeApi;
