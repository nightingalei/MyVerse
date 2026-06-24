import type { EditorState } from "./core/editor-state.js";
import { renderAppShell } from "./app/render-app-shell.js";
import "./styles.css";

const state: EditorState = {
  document: null,
  history: [],
  future: [],
  activeToolId: "select",
  selectedStyleId: null,
  paintedTileRenderVariantByTileKey: {},
  renderCache: {
    baseMapDirty: true,
    miniMapDirty: true,
    lastRenderedDocument: null,
    lastRenderedDisplayedCellSize: 0,
    lastMiniMapDocument: null,
    activeBaseMapBuffer: "a",
  },
  debug: {
    overlayMode: "off",
    hoveredTile: null,
  },
  canvasView: {
    interactionMode: "select",
    showGrid: true,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    baseCellSize: 16,
    needsReset: true,
  },
};

const root = document.getElementById("app");

function rerender(): void {
  renderAppShell(root, state, rerender);
}

rerender();
