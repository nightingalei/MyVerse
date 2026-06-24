import type { AnyLayerState, MapDocument, XY } from "../schema/map.js";

export type EditorCommandType =
  | "document.update_meta"
  | "layer.add_plugin"
  | "layer.update"
  | "layer.remove_plugin"
  | "selection.set"
  | "object.upsert"
  | "object.remove"
  | "region.upsert"
  | "region.remove";

export interface EditorCommand<TPayload = unknown> {
  id: string;
  type: EditorCommandType;
  label: string;
  payload: TPayload;
}

export interface CommandContext {
  now(): number;
}

export interface CommandResult {
  next: MapDocument;
  dirty: boolean;
}

export interface AddPluginLayerPayload {
  layer: AnyLayerState;
}

export interface UpdateLayerPayload {
  layerId: string;
  patch: Partial<AnyLayerState>;
}

export interface SetSelectionPayload {
  layerId?: string;
  objectIds: string[];
  regionIds: string[];
}

export interface UpsertObjectPayload {
  layerId: string;
  objectId: string;
  position?: XY;
  patch: Record<string, unknown>;
}

export interface RemoveObjectPayload {
  layerId: string;
  objectId: string;
}
