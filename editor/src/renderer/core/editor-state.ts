import type { EditorCommand } from "../../shared/commands/types.js";
import type {
  MapDocument,
  PluginLayerState,
  SelectionState,
} from "../../shared/schema/map.js";

export interface HistoryEntry {
  command: EditorCommand;
  timestamp: number;
}

export interface PaintedTileRenderVariant {
  renderSource?: string;
  rotationDeg: 90 | 180 | 270;
  mirrored: boolean;
}

export interface EditorState {
  document: MapDocument | null;
  history: HistoryEntry[];
  future: HistoryEntry[];
  activeToolId: string;
  selectedStyleId: string | null;
  paintedTileRenderVariantByTileKey: Record<string, PaintedTileRenderVariant>;
  renderCache: {
    baseMapDirty: boolean;
    miniMapDirty: boolean;
    lastRenderedDocument: MapDocument | null;
    lastRenderedDisplayedCellSize: number;
    lastMiniMapDocument: MapDocument | null;
    activeBaseMapBuffer: "a" | "b";
  };
  debug: {
    overlayMode: "off" | "mask" | "transition";
    hoveredTile: { x: number; y: number } | null;
  };
  canvasView: {
    interactionMode: "select" | "pan";
    showGrid: boolean;
    zoom: number;
    offsetX: number;
    offsetY: number;
    baseCellSize: number;
    needsReset: boolean;
  };
}

export function addPluginLayer(
  document: MapDocument | null,
  layer: PluginLayerState,
): MapDocument | null {
  if (!document) {
    return null;
  }
  return {
    ...document,
    pluginLayers: [...document.pluginLayers, layer],
  };
}

export function updateSelection(
  document: MapDocument | null,
  selection: SelectionState,
): MapDocument | null {
  if (!document) {
    return null;
  }
  return {
    ...document,
    selection,
  };
}
