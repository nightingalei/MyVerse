import type { MapDocument } from "../schema/map.js";

export interface MapFileHandle {
  rootDir: string;
  entryFile: string;
}

export interface BridgeLoadResult {
  handle: MapFileHandle;
  document: MapDocument;
}

export interface BridgeSaveResult {
  handle: MapFileHandle;
  writtenFiles: string[];
}

export interface SerializedMapSpecFile {
  path: string;
  content: string;
}

export interface MapSerializer {
  serialize(document: MapDocument): SerializedMapSpecFile[];
}

export interface MapDeserializer {
  deserialize(files: SerializedMapSpecFile[]): MapDocument;
}

export interface MyVerseBridge {
  loadMap(handle: MapFileHandle): Promise<BridgeLoadResult>;
  saveMap(handle: MapFileHandle, document: MapDocument): Promise<BridgeSaveResult>;
  serialize(document: MapDocument): SerializedMapSpecFile[];
}
