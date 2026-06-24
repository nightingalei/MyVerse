import type { EditorState } from "../core/editor-state.js";
import type { PaintedTileRenderVariant } from "../core/editor-state.js";
import { getSurfaceCatalogForMapKind } from "../../base-content/surface-catalog.js";
import {
  createEmptyMapDocument,
  fillBaseMapTiles,
  getBaseMapLayer,
  paintBaseMapTile,
} from "../../shared/schema/map.js";
import { createLayerPanelViewModel } from "../panels/layer-panel.js";
import { BUILTIN_TOOLS } from "../tools/tool-registry.js";
import {
  getStyleThumbnailImageSrc,
  pickRandomStyleRenderSource,
} from "../../shared/schema/style-catalog.js";
import type { StyleCatalogGroup, StyleCatalogItem } from "../../shared/schema/style-catalog.js";
import type {
  BaseMapTilePaint,
  BaseMapTransitionMaskRegion,
  BaseMapTransitionMaskTile,
  MapKind,
  XY,
} from "../../shared/schema/map.js";

const renderSourceImageCache = new Map<string, HTMLImageElement>();
const styleSampleCanvasCache = new Map<string, HTMLCanvasElement>();

const MAP_KIND_OPTIONS: Array<{ value: MapKind; label: string }> = [
  { value: "world_map", label: "世界地图" },
  { value: "scene_map", label: "场景地图" },
];

const CANVAS_SIZE_OPTIONS = [
  { id: "256x256", width: 256, height: 256 },
  { id: "256x128", width: 256, height: 128 },
  { id: "128x128", width: 128, height: 128 },
  { id: "128x96", width: 128, height: 96 },
  { id: "96x96", width: 96, height: 96 },
] as const;

const MIN_DISPLAYED_CELL_SIZE = 8;
const MAX_DISPLAYED_CELL_SIZE = 96;
const DISPLAYED_CELL_SIZE_LEVELS = [8, 12, 16, 24, 32, 48, 64, 96] as const;
const TILE_OVERDRAW = 0.6;
const CANVAS_EDGE_BLEED = 2;
const TILE_ROTATION_LEVELS = [90, 180, 270] as const;
const EDGE_AUTO_PAN_THRESHOLD = 32;
const EDGE_AUTO_PAN_STEP = 12;
const MINI_MAP_CANVAS_SIZE = 192;
const DEBUG_OVERLAY_MODE_LABELS = {
  off: "关闭",
  mask: "Mask",
  transition: "Transition",
} as const;

const MENU_ITEMS: Array<{
  id: string;
  label: string;
  entries: Array<
    | { type: "action"; label: string }
    | {
      type: "overlay_mode_group";
      label: string;
      options: Array<{ mode: EditorState["debug"]["overlayMode"]; label: string }>;
    }
  >;
}> = [
  {
    id: "file",
    label: "文件",
    entries: [
      { type: "action", label: "新建地图" },
      { type: "action", label: "打开" },
      { type: "action", label: "保存" },
      { type: "action", label: "导出" },
    ],
  },
  {
    id: "view",
    label: "视图",
    entries: [
      { type: "action", label: "切换网格" },
      { type: "action", label: "放大" },
      { type: "action", label: "缩小" },
      {
        type: "overlay_mode_group",
        label: "调试覆盖层",
        options: [
          { mode: "off", label: "关闭" },
          { mode: "mask", label: "Mask" },
          { mode: "transition", label: "Transition" },
        ],
      },
    ],
  },
  {
    id: "plugins",
    label: "插件",
    entries: [
      { type: "action", label: "管理插件" },
      { type: "action", label: "重新加载插件" },
    ],
  },
];

const TOOL_GROUPS: Array<{
  id: string;
  label: string;
  items: Array<{
    id: string;
    label: string;
    toolId?: string;
  }>;
}> = [
  {
    id: "terrain",
    label: "地形",
    items: [
      { id: "terrain", label: "地表", toolId: "terrain" },
      { id: "height", label: "高度", toolId: "height" },
      { id: "collision", label: "阻挡", toolId: "collision" },
    ],
  },
  {
    id: "surface-effects",
    label: "地表效果",
    items: [],
  },
  {
    id: "objects",
    label: "对象",
    items: [
      { id: "building", label: "建筑" },
      { id: "character", label: "角色" },
      { id: "other", label: "其他" },
    ],
  },
];

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getMapKindLabel(kind: MapKind): string {
  return MAP_KIND_OPTIONS.find((option) => option.value === kind)?.label ?? kind;
}

function getDisplayedCellSize(state: EditorState): number {
  return state.canvasView.baseCellSize * state.canvasView.zoom;
}

function clampZoom(state: EditorState, zoom: number): number {
  const minZoom = MIN_DISPLAYED_CELL_SIZE / state.canvasView.baseCellSize;
  const maxZoom = MAX_DISPLAYED_CELL_SIZE / state.canvasView.baseCellSize;
  return Math.min(maxZoom, Math.max(minZoom, zoom));
}

function pickRandomTileRotation(): 90 | 180 | 270 {
  const index = Math.floor(Math.random() * TILE_ROTATION_LEVELS.length);
  return TILE_ROTATION_LEVELS[index];
}

function formatTileImageTransform(variant: PaintedTileRenderVariant): string {
  const mirrorScale = variant.mirrored ? -1 : 1;
  return `rotate(${variant.rotationDeg}deg) scaleX(${mirrorScale})`;
}

function stableHash(input: string): number {
  let hash = 0;
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash * 31 + input.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function getMiniMapFillColor(styleItem: StyleCatalogItem): string {
  const hash = stableHash(`${styleItem.family}:${styleItem.id}`);
  const hue = hash % 360;
  const saturation = 32 + (hash % 18);
  const lightness = 54 + (hash % 14);
  return `hsl(${hue}deg ${saturation}% ${lightness}%)`;
}

function getRenderSourceImage(
  source: string,
  onLoad?: () => void,
): HTMLImageElement | undefined {
  const cachedImage = renderSourceImageCache.get(source);
  if (cachedImage) {
    return cachedImage;
  }

  const image = new Image();
  image.decoding = "async";
  image.onload = () => {
    onLoad?.();
  };
  image.src = source;
  renderSourceImageCache.set(source, image);
  return image;
}

function getNearestDisplayedCellSizeLevel(displayedCellSize: number): number {
  let nearestLevel: number = DISPLAYED_CELL_SIZE_LEVELS[0];
  let nearestDistance = Math.abs(displayedCellSize - nearestLevel);

  for (const level of DISPLAYED_CELL_SIZE_LEVELS) {
    const distance = Math.abs(displayedCellSize - level);
    if (distance < nearestDistance) {
      nearestLevel = level;
      nearestDistance = distance;
    }
  }

  return nearestLevel;
}

function getNextDisplayedCellSizeLevel(
  displayedCellSize: number,
  direction: "in" | "out",
): number {
  if (direction === "in") {
    for (const level of DISPLAYED_CELL_SIZE_LEVELS) {
      if (level > displayedCellSize + 0.001) {
        return level;
      }
    }
    return DISPLAYED_CELL_SIZE_LEVELS[DISPLAYED_CELL_SIZE_LEVELS.length - 1];
  }

  for (let index = DISPLAYED_CELL_SIZE_LEVELS.length - 1; index >= 0; index -= 1) {
    const level = DISPLAYED_CELL_SIZE_LEVELS[index];
    if (level < displayedCellSize - 0.001) {
      return level;
    }
  }
  return DISPLAYED_CELL_SIZE_LEVELS[0];
}

export function renderAppShell(
  root: HTMLElement | null,
  state: EditorState,
  rerender?: () => void,
): void {
  if (!root) {
    throw new Error("Renderer root element '#app' was not found");
  }

  const activeDocument = state.document;
  const layerPanel = createLayerPanelViewModel(
    activeDocument?.coreLayers ?? [],
    activeDocument?.pluginLayers ?? [],
  );
  const preloadStatus = window.myverseEditor?.ping() ? "预加载已就绪" : "预加载未就绪";
  const platform = window.myverseEditor?.platform() ?? "unknown";
  const isMacOs = platform === "darwin";
  const mapKindLabel = activeDocument ? getMapKindLabel(activeDocument.meta.kind) : "未加载地图";
  const canvasWidth = activeDocument?.meta.canvas.width ?? 0;
  const canvasHeight = activeDocument?.meta.canvas.height ?? 0;
  const displayedCellSize = getDisplayedCellSize(state);
  const displayedCanvasWidth = canvasWidth * displayedCellSize;
  const displayedCanvasHeight = canvasHeight * displayedCellSize;
  const escapedDisplayName = escapeHtml(activeDocument?.meta.displayName ?? "未打开地图");
  const canvasBackground = activeDocument?.meta.canvas.backgroundColor ?? "#ffffff";
  const debugBadge = state.debug.overlayMode !== "off"
    ? `<span class="badge badge-debug">调试: ${DEBUG_OVERLAY_MODE_LABELS[state.debug.overlayMode]}</span>`
    : "";
  const menuButtons = MENU_ITEMS.map((item) => {
    const menuEntries = item.entries.map((entry) => {
      if (entry.type === "action") {
        return `
          <button type="button" class="menu-dropdown-item" data-menu-entry="${entry.label}">
            ${entry.label}
          </button>
        `;
      }

      const optionItems = entry.options.map((option) => {
        const isSelected = state.debug.overlayMode === option.mode;
        return `
          <button
            type="button"
            class="menu-dropdown-item menu-dropdown-item-suboption${isSelected ? " is-selected" : ""}"
            data-overlay-mode="${option.mode}"
            aria-pressed="${isSelected ? "true" : "false"}"
          >
            <span>${option.label}</span>
            <span class="menu-dropdown-check" aria-hidden="true">${isSelected ? "✓" : ""}</span>
          </button>
        `;
      }).join("");

      return `
        <div class="menu-dropdown-group" role="group" aria-label="${entry.label}">
          <div class="menu-dropdown-group-label">${entry.label}</div>
          <div class="menu-dropdown-group-items">
            ${optionItems}
          </div>
        </div>
      `;
    }).join("");

    return `
      <div class="menu-item">
        <button
          type="button"
          class="menu-button"
          data-menu-id="${item.id}"
          aria-haspopup="menu"
          aria-expanded="false"
        >
          ${item.label}
        </button>
        <div class="menu-dropdown" data-menu-dropdown="${item.id}" role="menu" hidden>
          ${menuEntries}
        </div>
      </div>
    `;
  }).join("");
  const quickActions = [
    {
      id: "select",
      label: "选择",
      icon: `
        <svg viewBox="0 0 16 16" aria-hidden="true" class="quick-tool-icon-svg">
          <path d="M3 2.5v10.8l2.7-2.6 1.9 3.3 1.7-.9-1.9-3.2H11L3 2.5Z" fill="currentColor" />
        </svg>
      `,
      kind: "mode",
      mode: "select",
    },
    { id: "pan", label: "拖拽", icon: "✋", kind: "mode", mode: "pan" },
    { id: "grid", label: "网格", icon: "#", kind: "toggle" },
    { id: "zoom_out", label: "缩小", icon: "－", kind: "action" },
    { id: "zoom_in", label: "放大", icon: "＋", kind: "action" },
    { id: "undo", label: "撤销", icon: "↶", kind: "action" },
    { id: "redo", label: "重做", icon: "↷", kind: "action" },
    { id: "cut", label: "剪切", icon: "✂", kind: "action" },
    { id: "copy", label: "复制", icon: "⧉", kind: "action" },
    { id: "paste", label: "粘贴", icon: "⎘", kind: "action" },
  ] as const;
  const quickToolbarButtons = quickActions.map((action) => {
    const isActive =
      (action.kind === "mode" && state.canvasView.interactionMode === action.mode) ||
      (action.kind === "toggle" && action.id === "grid" && state.canvasView.showGrid);
    const classes = [
      "quick-tool-button",
      action.kind === "mode" ? "tool-trigger" : "quick-action-trigger",
      isActive ? "is-active" : "",
    ].filter(Boolean).join(" ");

    return `
      <button
        type="button"
        class="${classes}"
        ${action.kind === "mode"
          ? `data-canvas-mode="${action.mode}"`
          : `data-action-id="${action.id}"`}
        aria-label="${action.label}"
        title="${action.label}"
        aria-pressed="${action.kind === "toggle" ? String(isActive) : "false"}"
      >
        <span class="quick-tool-icon" aria-hidden="true">${action.icon}</span>
      </button>
    `;
  }).join("");
  const activeSurfaceCatalog = activeDocument
    ? getSurfaceCatalogForMapKind(activeDocument.meta.kind)
    : [];
  const styleLookup = new Map<string, StyleCatalogItem>();
  for (const group of activeSurfaceCatalog) {
    for (const item of group.items) {
      styleLookup.set(item.id, item);
    }
  }
  const styleBrowserCatalogs: Record<string, StyleCatalogGroup[]> = {
    terrain: activeSurfaceCatalog,
  };
  const styleBrowserLabels: Record<string, string> = {
    terrain: "地表样式",
    height: "高度样式",
    collision: "阻挡样式",
    building: "建筑样式",
    character: "角色样式",
    other: "其他样式",
  };
  const toolPanelSections = TOOL_GROUPS.map((group) => {
    const items = group.items.map((item) => {
      const activeClass = item.toolId && item.toolId === state.activeToolId ? " is-active" : "";
      const triggerClass = item.toolId ? " tool-trigger" : "";
      const dataAttr = `${item.toolId ? `data-tool-id="${item.toolId}"` : ""} data-item-id="${item.id}"`;
      return `
        <li>
          <button
            type="button"
            class="tool-panel-button${triggerClass}${activeClass}"
            ${dataAttr}
          >
            ${item.label}
          </button>
        </li>
      `;
    }).join("");

    const content = items || '<li class="tool-panel-empty">暂无</li>';

    return `
      <section class="tool-panel-group" data-tool-group="${group.id}">
        <button
          type="button"
          class="tool-panel-group-toggle"
          data-tool-group-toggle="${group.id}"
          aria-expanded="false"
        >
          <span class="tool-panel-group-title">${group.label}</span>
          <span class="tool-panel-group-icon" aria-hidden="true">▸</span>
        </button>
        <ul class="tool-panel-list" data-tool-group-panel="${group.id}" hidden>${content}</ul>
      </section>
    `;
  }).join("");
  const canvasSizeOptions = CANVAS_SIZE_OPTIONS.map((option) => {
    return `
      <option value="${option.id}">
        ${option.width} x ${option.height}
      </option>
    `;
  }).join("");
  const newMapInitialSurfaceItems = getSurfaceCatalogForMapKind("world_map").flatMap((group) => group.items);
  const newMapInitialSurfaceItemsMarkup = newMapInitialSurfaceItems.map((item) => {
    const thumbnailImageSrc = getStyleThumbnailImageSrc(item);
    const thumbnailMarkup = thumbnailImageSrc
      ? `<img class="texture-picker-item-image" src="${thumbnailImageSrc}" alt="${item.label}" loading="lazy" />`
      : '<span class="texture-picker-item-swatch" aria-hidden="true"></span>';

    return `
      <button
        type="button"
        class="texture-picker-item"
        data-texture-style-id="${item.id}"
        data-texture-label="${escapeHtml(item.label)}"
      >
        <span class="texture-picker-item-thumb">${thumbnailMarkup}</span>
        <span class="texture-picker-item-name">${escapeHtml(item.label)}</span>
      </button>
    `;
  }).join("");
  const initialSurfaceLabel = newMapInitialSurfaceItems[0]?.label ?? "当前地图类型没有可用纹理";
  const initialSurfaceStyleId = newMapInitialSurfaceItems[0]?.id ?? "";

  root.innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <div class="topbar-leading">
          ${isMacOs ? '<div class="menu menu-system">macOS 系统菜单已接管</div>' : `
            <div class="menu" role="menubar" aria-label="编辑器菜单">
              ${menuButtons}
            </div>
          `}
          <div class="quick-toolbar" role="toolbar" aria-label="快速操作">
            ${quickToolbarButtons}
          </div>
        </div>
      </header>
      <main class="workspace">
        <aside class="tool-panel">
          <div class="tool-panel-content">
            <div class="tool-panel-header">
              <h2>工具</h2>
            </div>
            <div class="tool-panel-groups">${toolPanelSections}</div>
          </div>
          <button
            type="button"
            class="tool-panel-toggle tool-panel-toggle-expanded"
            aria-expanded="true"
            aria-label="折叠工具面板"
          >
            <span class="tool-panel-toggle-icon" aria-hidden="true">◂</span>
          </button>
          <button
            type="button"
            class="tool-panel-toggle tool-panel-toggle-collapsed"
            aria-expanded="false"
            aria-label="展开工具面板"
            hidden
          >
            <span class="tool-panel-toggle-icon" aria-hidden="true">▸</span>
          </button>
        </aside>
        <section class="canvas-panel">
          <div class="canvas-header">
            <strong>${escapedDisplayName}</strong>
            <span>${mapKindLabel}</span>
            <span>${activeDocument ? `${canvasWidth} x ${canvasHeight} 块` : "等待创建或打开地图"}</span>
            <span>${platform === "darwin" ? "macOS" : platform === "win32" ? "Windows" : platform}</span>
            <span class="badge">${preloadStatus}</span>
            ${debugBadge}
          </div>
          <div class="canvas-workspace">
            <div class="canvas-stage">
              <div class="canvas-stage-viewport">
                ${activeDocument ? `
                  <div
                    class="canvas-map-surface${state.debug.overlayMode === "transition" ? " is-debug-transition" : ""}"
                    style="--map-columns: ${canvasWidth}; --map-rows: ${canvasHeight}; --map-background: ${canvasBackground}; --map-cell-size: ${displayedCellSize}px; width: ${displayedCanvasWidth}px; height: ${displayedCanvasHeight}px;"
                  >
                    <div class="painted-tile-layer">
                      <canvas
                        class="painted-tile-canvas is-active"
                        data-buffer="a"
                        width="${displayedCanvasWidth}"
                        height="${displayedCanvasHeight}"
                      ></canvas>
                      <canvas
                        class="painted-tile-canvas"
                        data-buffer="b"
                        width="${displayedCanvasWidth}"
                        height="${displayedCanvasHeight}"
                      ></canvas>
                      <canvas
                        class="debug-mask-canvas${state.debug.overlayMode !== "off" ? " is-active" : ""}${state.debug.overlayMode === "transition" ? " is-mode-transition" : " is-mode-mask"}"
                        width="${displayedCanvasWidth}"
                        height="${displayedCanvasHeight}"
                      ></canvas>
                    </div>
                    <div class="paint-hover-overlay" hidden></div>
                  </div>
                ` : `
                  <div class="canvas-empty-state">
                    <strong>当前未进入地图编辑</strong>
                    <span>从“文件 / 新建地图”开始，或打开一个已有地图。</span>
                  </div>
                `}
              </div>
              <div class="canvas-stage-caption">
                ${activeDocument ? `
                  <span>1 pixel = 1 个样式块</span>
                  <span>${canvasWidth} x ${canvasHeight} 块画布</span>
                ` : `
                  <span>Canvas 当前不加载任何地图块</span>
                `}
              </div>
            </div>
            <aside class="selection-side" hidden>
              <div class="mini-map-card">
                <div class="mini-map-frame">
                  <canvas class="mini-map-canvas" width="${MINI_MAP_CANVAS_SIZE}" height="${MINI_MAP_CANVAS_SIZE}"></canvas>
                  <div class="mini-map-viewport-rect"></div>
                </div>
              </div>
              <div class="selection-browser">
                <div class="selection-browser-header">
                  <h3>样式选择</h3>
                  <button
                    type="button"
                    class="selection-browser-close"
                    aria-label="关闭样式选择界面"
                    title="关闭"
                  >
                    X
                  </button>
                </div>
                <div class="selection-browser-body"></div>
              </div>
            </aside>
          </div>
        </section>
      </main>
      <footer class="bottom-panels">
        <section class="panel">
          <h2>资源</h2>
          <p>资源浏览占位区</p>
        </section>
        <section class="panel">
          <h2>图层</h2>
          <p>核心层：${layerPanel.coreLayers.length}</p>
          <p>插件层：${layerPanel.pluginLayers.length}</p>
        </section>
        <section class="panel">
          <h2>检查器</h2>
          <div class="debug-inspector" data-debug-inspector>
            <p class="debug-inspector-empty">将鼠标移动到 tile 上查看混合调试信息</p>
          </div>
        </section>
      </footer>
      <div class="modal-backdrop" hidden>
        <div
          class="modal-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-map-dialog-title"
        >
          <div class="modal-card-header">
            <h2 id="new-map-dialog-title">新建地图</h2>
            <button
              type="button"
              class="modal-close"
              aria-label="关闭新建地图对话框"
              title="关闭"
            >
              X
            </button>
          </div>
          <form class="new-map-form">
            <label class="form-field">
              <span>地图名字</span>
              <input
                type="text"
                name="displayName"
                value="新世界地图"
                maxlength="80"
                required
              />
            </label>
            <label class="form-field">
              <span>地图类型</span>
              <select name="kind">
                ${MAP_KIND_OPTIONS.map((option) => `
                  <option value="${option.value}" ${option.value === "world_map" ? "selected" : ""}>
                    ${option.label}
                  </option>
                `).join("")}
              </select>
            </label>
            <label class="form-field">
              <span>画布大小</span>
              <select name="canvasSize">
                ${canvasSizeOptions}
              </select>
            </label>
            <div class="form-field">
              <span>默认地形纹理</span>
              <input type="hidden" name="defaultSurfaceStyleId" value="${initialSurfaceStyleId}" />
              <div class="texture-picker">
                <button
                  type="button"
                  class="texture-picker-trigger"
                  aria-expanded="false"
                >
                  <span class="texture-picker-trigger-label">${escapeHtml(initialSurfaceLabel)}</span>
                  <span class="texture-picker-trigger-icon" aria-hidden="true">▾</span>
                </button>
                <div class="texture-picker-dropdown" hidden>
                  <div class="texture-picker-list">
                    ${newMapInitialSurfaceItemsMarkup || '<div class="texture-picker-empty">当前地图类型没有可用纹理</div>'}
                  </div>
                </div>
              </div>
            </div>
            <p class="form-hint">每一个 pixel 代表样式中的一个块。</p>
            <div class="modal-actions">
              <button type="button" class="secondary-button modal-cancel">取消</button>
              <button type="submit" class="primary-button">创建地图</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;

  let selectedPanelItemId: string | undefined;

  const syncToolSelectionState = (toolId?: string, itemId?: string): void => {
    for (const item of Array.from(root.querySelectorAll<HTMLElement>(".quick-tool-button.tool-trigger"))) {
      item.classList.toggle(
        "is-active",
        item.dataset.canvasMode === state.canvasView.interactionMode,
      );
    }

    for (const item of Array.from(root.querySelectorAll<HTMLElement>(".tool-panel-button"))) {
      const currentItemId = item.dataset.itemId;
      const isActiveItem = !!itemId && currentItemId === itemId;
      item.classList.toggle("is-active", isActiveItem);
    }
  };

  const canvasWorkspace = root.querySelector<HTMLElement>(".canvas-workspace");
  const canvasStageViewport = root.querySelector<HTMLElement>(".canvas-stage-viewport");
  const canvasMapSurface = root.querySelector<HTMLElement>(".canvas-map-surface");
  const paintedTileCanvases = Array.from(
    root.querySelectorAll<HTMLCanvasElement>(".painted-tile-canvas"),
  );
  const debugMaskCanvas = root.querySelector<HTMLCanvasElement>(".debug-mask-canvas");
  const paintHoverOverlay = root.querySelector<HTMLElement>(".paint-hover-overlay");
  const selectionSide = root.querySelector<HTMLElement>(".selection-side");
  const selectionBrowser = root.querySelector<HTMLElement>(".selection-browser");
  const selectionBrowserHeader = root.querySelector<HTMLElement>(".selection-browser-header h3");
  const selectionBrowserBody = root.querySelector<HTMLElement>(".selection-browser-body");
  const selectionBrowserClose = root.querySelector<HTMLButtonElement>(".selection-browser-close");
  const miniMapFrame = root.querySelector<HTMLElement>(".mini-map-frame");
  const miniMapCanvas = root.querySelector<HTMLCanvasElement>(".mini-map-canvas");
  const miniMapViewportRect = root.querySelector<HTMLElement>(".mini-map-viewport-rect");
  const debugInspector = root.querySelector<HTMLElement>("[data-debug-inspector]");
  const modalBackdrop = root.querySelector<HTMLElement>(".modal-backdrop");
  const modalClose = root.querySelector<HTMLButtonElement>(".modal-close");
  const modalCancel = root.querySelector<HTMLButtonElement>(".modal-cancel");
  const newMapForm = root.querySelector<HTMLFormElement>(".new-map-form");
  const newMapKindSelect = root.querySelector<HTMLSelectElement>('select[name="kind"]');
  const newMapNameInput = root.querySelector<HTMLInputElement>('input[name="displayName"]');
  const defaultSurfaceStyleInput = root.querySelector<HTMLInputElement>('input[name="defaultSurfaceStyleId"]');
  const texturePickerTrigger = root.querySelector<HTMLButtonElement>(".texture-picker-trigger");
  const texturePickerTriggerLabel = root.querySelector<HTMLElement>(".texture-picker-trigger-label");
  const texturePickerDropdown = root.querySelector<HTMLElement>(".texture-picker-dropdown");
  const texturePickerList = root.querySelector<HTMLElement>(".texture-picker-list");
  const getCurrentDocument = () => state.document;

  if (miniMapCanvas) {
    state.renderCache.miniMapDirty = true;
  }
  if (paintedTileCanvases.length > 0) {
    state.renderCache.baseMapDirty = true;
  }

  let baseMapRenderScheduled = false;
  let miniMapRenderScheduled = false;

  const getNewMapSurfaceItems = (kind: MapKind): StyleCatalogItem[] => {
    return getSurfaceCatalogForMapKind(kind).flatMap((group) => group.items);
  };

  const syncTexturePickerSelectionState = (): void => {
    const currentStyleId = defaultSurfaceStyleInput?.value ?? "";
    for (const item of Array.from(root.querySelectorAll<HTMLElement>(".texture-picker-item"))) {
      item.classList.toggle("is-active", item.dataset.textureStyleId === currentStyleId);
    }
  };

  const setTexturePickerExpanded = (expanded: boolean): void => {
    if (!texturePickerTrigger || !texturePickerDropdown) {
      return;
    }
    texturePickerTrigger.setAttribute("aria-expanded", expanded ? "true" : "false");
    texturePickerDropdown.hidden = !expanded;
  };

  const setSelectedNewMapSurfaceStyle = (styleId: string, label: string): void => {
    if (defaultSurfaceStyleInput) {
      defaultSurfaceStyleInput.value = styleId;
    }
    if (texturePickerTriggerLabel) {
      texturePickerTriggerLabel.textContent = label;
    }
    syncTexturePickerSelectionState();
  };

  const renderTexturePickerItems = (kind: MapKind): void => {
    if (!texturePickerList) {
      return;
    }

    const items = getNewMapSurfaceItems(kind);
    if (items.length === 0) {
      texturePickerList.innerHTML = '<div class="texture-picker-empty">当前地图类型没有可用纹理</div>';
      if (defaultSurfaceStyleInput) {
        defaultSurfaceStyleInput.value = "";
      }
      if (texturePickerTriggerLabel) {
        texturePickerTriggerLabel.textContent = "当前地图类型没有可用纹理";
      }
      return;
    }

    texturePickerList.innerHTML = items.map((item) => {
      const thumbnailImageSrc = getStyleThumbnailImageSrc(item);
      const thumbnailMarkup = thumbnailImageSrc
        ? `<img class="texture-picker-item-image" src="${thumbnailImageSrc}" alt="${item.label}" loading="lazy" />`
        : '<span class="texture-picker-item-swatch" aria-hidden="true"></span>';

      return `
        <button
          type="button"
          class="texture-picker-item"
          data-texture-style-id="${item.id}"
          data-texture-label="${escapeHtml(item.label)}"
        >
          <span class="texture-picker-item-thumb">${thumbnailMarkup}</span>
          <span class="texture-picker-item-name">${escapeHtml(item.label)}</span>
        </button>
      `;
    }).join("");

    const currentStyleId = defaultSurfaceStyleInput?.value ?? "";
    const selectedItem = items.find((item) => item.id === currentStyleId) ?? items[0];
    setSelectedNewMapSurfaceStyle(selectedItem.id, selectedItem.label);
  };

  const syncSelectionTileState = (): void => {
    for (const tile of Array.from(root.querySelectorAll<HTMLElement>(".selection-tile"))) {
      tile.classList.toggle("is-active", tile.dataset.styleId === (state.selectedStyleId ?? ""));
    }
  };

  const getCanvasTileFromPointer = (
    clientX: number,
    clientY: number,
  ): { x: number; y: number } | null => {
    const currentDocument = getCurrentDocument();
    if (!canvasMapSurface || !currentDocument) {
      return null;
    }

    const rect = canvasMapSurface.getBoundingClientRect();
    if (
      clientX < rect.left ||
      clientX >= rect.right ||
      clientY < rect.top ||
      clientY >= rect.bottom
    ) {
      return null;
    }

    const x = Math.floor(((clientX - rect.left) / rect.width) * currentDocument.meta.canvas.width);
    const y = Math.floor(((clientY - rect.top) / rect.height) * currentDocument.meta.canvas.height);

    if (
      x < 0 ||
      y < 0 ||
      x >= currentDocument.meta.canvas.width ||
      y >= currentDocument.meta.canvas.height
    ) {
      return null;
    }

    return { x, y };
  };

  const getMiniMapDrawRegion = (): {
    left: number;
    top: number;
    width: number;
    height: number;
  } | null => {
    const currentDocument = getCurrentDocument();
    if (!miniMapCanvas || !currentDocument) {
      return null;
    }

    const canvasWidthPx = miniMapCanvas.width;
    const canvasHeightPx = miniMapCanvas.height;
    const mapAspect = currentDocument.meta.canvas.width / currentDocument.meta.canvas.height;

    if (mapAspect >= 1) {
      const drawWidth = canvasWidthPx;
      const drawHeight = drawWidth / mapAspect;
      return {
        left: 0,
        top: (canvasHeightPx - drawHeight) / 2,
        width: drawWidth,
        height: drawHeight,
      };
    }

    const drawHeight = canvasHeightPx;
    const drawWidth = drawHeight * mapAspect;
    return {
      left: (canvasWidthPx - drawWidth) / 2,
      top: 0,
      width: drawWidth,
      height: drawHeight,
    };
  };

  const renderMiniMap = (): void => {
    if (!miniMapCanvas) {
      return;
    }

    const currentDocument = getCurrentDocument();
    if (!currentDocument) {
      state.renderCache.lastMiniMapDocument = null;
      state.renderCache.miniMapDirty = false;
      return;
    }

    if (
      !state.renderCache.miniMapDirty &&
      state.renderCache.lastMiniMapDocument === currentDocument
    ) {
      return;
    }

    const context = miniMapCanvas.getContext("2d");
    if (!context) {
      return;
    }

    context.clearRect(0, 0, miniMapCanvas.width, miniMapCanvas.height);
    context.fillStyle = "#f6f2ea";
    context.fillRect(0, 0, miniMapCanvas.width, miniMapCanvas.height);

    const drawRegion = getMiniMapDrawRegion();
    if (!drawRegion) {
      return;
    }

    context.fillStyle = "#ffffff";
    context.fillRect(drawRegion.left, drawRegion.top, drawRegion.width, drawRegion.height);

    const cellWidth = drawRegion.width / currentDocument.meta.canvas.width;
    const cellHeight = drawRegion.height / currentDocument.meta.canvas.height;
    const baseMapTiles = getBaseMapLayer(currentDocument).data.tiles;

    for (const tile of baseMapTiles) {
      if (!tile.styleId) {
        continue;
      }
      const styleItem = styleLookup.get(tile.styleId);
      if (!styleItem) {
        continue;
      }

      const tileLeft = drawRegion.left + tile.x * cellWidth;
      const tileTop = drawRegion.top + tile.y * cellHeight;
      const tileWidth = Math.max(1, cellWidth);
      const tileHeight = Math.max(1, cellHeight);
      const renderVariant = getOrAssignTileRenderVariant(tile.x, tile.y, styleItem);
      context.fillStyle = styleItem.thumbnail.background ?? getMiniMapFillColor(styleItem);
      context.fillRect(tileLeft, tileTop, tileWidth, tileHeight);

      if (!renderVariant?.renderSource) {
        continue;
      }

      const image = getRenderSourceImage(renderVariant.renderSource, () => {
        state.renderCache.miniMapDirty = true;
        state.renderCache.baseMapDirty = true;
        scheduleRenderMiniMap();
        scheduleRenderBaseMapCanvas();
      });
      if (!image || !image.complete || image.naturalWidth === 0 || image.naturalHeight === 0) {
        continue;
      }

      context.save();
      context.translate(tileLeft + tileWidth / 2, tileTop + tileHeight / 2);
      if (renderVariant.mirrored) {
        context.scale(-1, 1);
      }
      context.rotate((renderVariant.rotationDeg * Math.PI) / 180);
      context.drawImage(image, -tileWidth / 2, -tileHeight / 2, tileWidth, tileHeight);
      context.restore();
    }

    context.strokeStyle = "#cfd8d5";
    context.lineWidth = 1;
    context.strokeRect(drawRegion.left + 0.5, drawRegion.top + 0.5, drawRegion.width - 1, drawRegion.height - 1);
    state.renderCache.lastMiniMapDocument = currentDocument;
    state.renderCache.miniMapDirty = false;
  };

  const scheduleRenderBaseMapCanvas = (): void => {
    if (baseMapRenderScheduled) {
      return;
    }
    baseMapRenderScheduled = true;
    requestAnimationFrame(() => {
      baseMapRenderScheduled = false;
      renderBaseMapCanvas();
      renderDebugMaskOverlay();
    });
  };

  const scheduleRenderMiniMap = (): void => {
    if (miniMapRenderScheduled) {
      return;
    }
    miniMapRenderScheduled = true;
    requestAnimationFrame(() => {
      miniMapRenderScheduled = false;
      renderMiniMap();
    });
  };

  const getBaseMapCanvasByBuffer = (buffer: "a" | "b"): HTMLCanvasElement | undefined => {
    return paintedTileCanvases.find((canvas) => canvas.dataset.buffer === buffer);
  };

  const syncBaseMapBufferVisibility = (): void => {
    for (const canvas of paintedTileCanvases) {
      canvas.classList.toggle(
        "is-active",
        canvas.dataset.buffer === state.renderCache.activeBaseMapBuffer,
      );
    }
  };

  syncBaseMapBufferVisibility();

  const syncMiniMapViewportRect = (): void => {
    const currentDocument = getCurrentDocument();
    if (!miniMapViewportRect || !canvasStageViewport || !currentDocument) {
      if (miniMapViewportRect) {
        miniMapViewportRect.hidden = true;
      }
      return;
    }

    const drawRegion = getMiniMapDrawRegion();
    if (!drawRegion) {
      miniMapViewportRect.hidden = true;
      return;
    }

    const displayedCellSize = getDisplayedCellSize(state);
    const mapPixelWidth = currentDocument.meta.canvas.width * displayedCellSize;
    const mapPixelHeight = currentDocument.meta.canvas.height * displayedCellSize;
    const visibleMapPixelWidth = Math.min(mapPixelWidth, canvasStageViewport.clientWidth);
    const visibleMapPixelHeight = Math.min(mapPixelHeight, canvasStageViewport.clientHeight);
    const mapLeft = Math.max(0, Math.min(mapPixelWidth - visibleMapPixelWidth, -state.canvasView.offsetX));
    const mapTop = Math.max(0, Math.min(mapPixelHeight - visibleMapPixelHeight, -state.canvasView.offsetY));

    miniMapViewportRect.hidden = false;
    miniMapViewportRect.style.left = `${(drawRegion.left + (mapLeft / mapPixelWidth) * drawRegion.width) / MINI_MAP_CANVAS_SIZE * 100}%`;
    miniMapViewportRect.style.top = `${(drawRegion.top + (mapTop / mapPixelHeight) * drawRegion.height) / MINI_MAP_CANVAS_SIZE * 100}%`;
    miniMapViewportRect.style.width = `${(visibleMapPixelWidth / mapPixelWidth) * (drawRegion.width / MINI_MAP_CANVAS_SIZE) * 100}%`;
    miniMapViewportRect.style.height = `${(visibleMapPixelHeight / mapPixelHeight) * (drawRegion.height / MINI_MAP_CANVAS_SIZE) * 100}%`;
  };

  const centerCanvasViewOnMapPixel = (mapPixelX: number, mapPixelY: number): void => {
    if (!canvasStageViewport || !getCurrentDocument()) {
      return;
    }

    state.canvasView.offsetX = canvasStageViewport.clientWidth / 2 - mapPixelX;
    state.canvasView.offsetY = canvasStageViewport.clientHeight / 2 - mapPixelY;
    clampCanvasOffset();
    applyCanvasTransform();
  };

  const getMiniMapMapPixelFromPointer = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const currentDocument = getCurrentDocument();
    if (!miniMapFrame || !currentDocument) {
      return null;
    }

    const rect = miniMapFrame.getBoundingClientRect();
    const localX = ((clientX - rect.left) / rect.width) * MINI_MAP_CANVAS_SIZE;
    const localY = ((clientY - rect.top) / rect.height) * MINI_MAP_CANVAS_SIZE;
    const drawRegion = getMiniMapDrawRegion();
    if (!drawRegion) {
      return null;
    }

    const clampedX = Math.min(drawRegion.left + drawRegion.width, Math.max(drawRegion.left, localX));
    const clampedY = Math.min(drawRegion.top + drawRegion.height, Math.max(drawRegion.top, localY));
    const normalizedX = (clampedX - drawRegion.left) / drawRegion.width;
    const normalizedY = (clampedY - drawRegion.top) / drawRegion.height;

    return {
      x: normalizedX * currentDocument.meta.canvas.width * getDisplayedCellSize(state),
      y: normalizedY * currentDocument.meta.canvas.height * getDisplayedCellSize(state),
    };
  };

  const canPaintTerrain = (): boolean => {
    return (
      !!getCurrentDocument() &&
      (state.activeToolId === "terrain" || selectedPanelItemId === "terrain") &&
      state.canvasView.interactionMode === "select" &&
      !!state.selectedStyleId
    );
  };

  const hidePaintHoverOverlay = (): void => {
    if (paintHoverOverlay) {
      paintHoverOverlay.hidden = true;
    }
    state.debug.hoveredTile = null;
    syncDebugInspector();
  };

  const showPaintHoverOverlay = (tileX: number, tileY: number): void => {
    if (!paintHoverOverlay) {
      return;
    }

    paintHoverOverlay.hidden = false;
    const displayedCellSize = getDisplayedCellSize(state);
    paintHoverOverlay.style.left = `${tileX * displayedCellSize}px`;
    paintHoverOverlay.style.top = `${tileY * displayedCellSize}px`;
    paintHoverOverlay.style.width = `${displayedCellSize}px`;
    paintHoverOverlay.style.height = `${displayedCellSize}px`;
    state.debug.hoveredTile = { x: tileX, y: tileY };
    syncDebugInspector();
  };

  const transitionMaskTileCanvas = document.createElement("canvas");
  const transitionMaskTileContext = transitionMaskTileCanvas.getContext("2d");
  const transitionMaskAlphaCanvas = document.createElement("canvas");
  const transitionMaskAlphaContext = transitionMaskAlphaCanvas.getContext("2d");
  const tileCompositeCanvas = document.createElement("canvas");
  const tileCompositeContext = tileCompositeCanvas.getContext("2d");

  const getBaseMapRenderTileKey = (tileX: number, tileY: number): string => {
    return `${tileX},${tileY}`;
  };

  const getStyleSamplePadding = (
    tileSize: number,
    overdraw: number,
    sourceTileOffsetX = 0,
    sourceTileOffsetY = 0,
  ): number => {
    const sourceOffsetPadding = Math.max(
      Math.abs(sourceTileOffsetX),
      Math.abs(sourceTileOffsetY),
    ) * tileSize;
    return Math.max(
      2,
      Math.ceil(overdraw / 2 + sourceOffsetPadding) + CANVAS_EDGE_BLEED * 2,
    );
  };

  const createBaseMapRenderLookups = (
    document: NonNullable<EditorState["document"]>,
  ): {
    tileByKey: Map<string, BaseMapTilePaint>;
    transitionMaskByKey: Map<string, BaseMapTransitionMaskTile>;
  } => {
    const baseMapLayer = getBaseMapLayer(document);
    return {
      tileByKey: new Map(
        baseMapLayer.data.tiles.map((tile) => [getBaseMapRenderTileKey(tile.x, tile.y), tile]),
      ),
      transitionMaskByKey: new Map(
        baseMapLayer.data.transitionMasks.map((tile) => [getBaseMapRenderTileKey(tile.x, tile.y), tile]),
      ),
    };
  };

  const clamp01 = (value: number): number => {
    return Math.max(0, Math.min(1, value));
  };

  const smoothstep = (edge0: number, edge1: number, value: number): number => {
    if (edge0 === edge1) {
      return value < edge0 ? 0 : 1;
    }
    const t = clamp01((value - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  };

  const hashNoise2d = (x: number, y: number, seed: number): number => {
    const value = Math.sin(x * 127.1 + y * 311.7 + seed * 0.013) * 43758.5453123;
    return value - Math.floor(value);
  };

  const valueNoise2d = (x: number, y: number, seed: number): number => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const x1 = x0 + 1;
    const y1 = y0 + 1;
    const tx = x - x0;
    const ty = y - y0;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const n00 = hashNoise2d(x0, y0, seed);
    const n10 = hashNoise2d(x1, y0, seed);
    const n01 = hashNoise2d(x0, y1, seed);
    const n11 = hashNoise2d(x1, y1, seed);
    const nx0 = n00 + (n10 - n00) * sx;
    const nx1 = n01 + (n11 - n01) * sx;
    return nx0 + (nx1 - nx0) * sy;
  };

  const fractalNoise2d = (x: number, y: number, seed: number): number => {
    let amplitude = 0.6;
    let frequency = 1;
    let sum = 0;
    let totalAmplitude = 0;
    for (let octave = 0; octave < 3; octave += 1) {
      sum += valueNoise2d(x * frequency, y * frequency, seed + octave * 101) * amplitude;
      totalAmplitude += amplitude;
      amplitude *= 0.5;
      frequency *= 2.1;
    }
    return totalAmplitude === 0 ? 0.5 : sum / totalAmplitude;
  };

  const getDirectionalAnchorWeight = (
    maskKind: BaseMapTransitionMaskRegion["maskKind"],
    x: number,
    y: number,
  ): number => {
    switch (maskKind) {
      case "edge_left":
        return 1 - x;
      case "edge_right":
        return x;
      case "edge_top":
        return 1 - y;
      case "edge_bottom":
        return y;
      case "corner_top_left":
        return (1 - x) * (1 - y);
      case "corner_top_right":
        return x * (1 - y);
      case "corner_bottom_left":
        return (1 - x) * y;
      case "corner_bottom_right":
        return x * y;
    }
  };

  const getSourceFieldInfluence = (
    region: BaseMapTransitionMaskRegion,
    x: number,
    y: number,
    targetTileX: number,
    targetTileY: number,
  ): number => {
    const sourceCenterX = region.sourceTile.x - targetTileX + 0.5;
    const sourceCenterY = region.sourceTile.y - targetTileY + 0.5;
    const distance = Math.hypot(x - sourceCenterX, y - sourceCenterY);
    const isCorner = region.maskKind.startsWith("corner_");
    const radius = isCorner ? 1.95 : 1.75;
    return clamp01(1 - distance / radius);
  };

  const getDistanceToSegment = (
    pointX: number,
    pointY: number,
    start: XY,
    end: XY,
  ): number => {
    const deltaX = end.x - start.x;
    const deltaY = end.y - start.y;
    const segmentLengthSquared = deltaX * deltaX + deltaY * deltaY;
    if (segmentLengthSquared === 0) {
      return Math.hypot(pointX - start.x, pointY - start.y);
    }
    const projection = clamp01(
      ((pointX - start.x) * deltaX + (pointY - start.y) * deltaY) / segmentLengthSquared,
    );
    const closestX = start.x + projection * deltaX;
    const closestY = start.y + projection * deltaY;
    return Math.hypot(pointX - closestX, pointY - closestY);
  };

  const isNearlyEqual = (left: number, right: number): boolean => {
    return Math.abs(left - right) < 0.000001;
  };

  const isPointInsidePolygon = (pointX: number, pointY: number, points: XY[]): boolean => {
    let inside = false;
    for (let currentIndex = 0, previousIndex = points.length - 1; currentIndex < points.length; previousIndex = currentIndex, currentIndex += 1) {
      const current = points[currentIndex];
      const previous = points[previousIndex];
      if (getDistanceToSegment(pointX, pointY, previous, current) < 0.000001) {
        return true;
      }
      const intersects = (
        (current.y > pointY) !== (previous.y > pointY) &&
        pointX < ((previous.x - current.x) * (pointY - current.y)) / ((previous.y - current.y) || Number.EPSILON) + current.x
      );
      if (intersects) {
        inside = !inside;
      }
    }
    return inside;
  };

  const isPointOnTileBoundary = (point: XY, boundary: "left" | "right" | "top" | "bottom"): boolean => {
    switch (boundary) {
      case "left":
        return isNearlyEqual(point.x, 0);
      case "right":
        return isNearlyEqual(point.x, 1);
      case "top":
        return isNearlyEqual(point.y, 0);
      case "bottom":
        return isNearlyEqual(point.y, 1);
    }
  };

  const isMaskOuterBoundarySegment = (
    maskKind: BaseMapTransitionMaskRegion["maskKind"],
    start: XY,
    end: XY,
  ): boolean => {
    const boundarySegmentsByMaskKind: Record<BaseMapTransitionMaskRegion["maskKind"], Array<"left" | "right" | "top" | "bottom">> = {
      edge_left: ["left"],
      edge_right: ["right"],
      edge_top: ["top"],
      edge_bottom: ["bottom"],
      corner_top_left: ["top", "left"],
      corner_top_right: ["top", "right"],
      corner_bottom_left: ["bottom", "left"],
      corner_bottom_right: ["bottom", "right"],
    };

    return boundarySegmentsByMaskKind[maskKind].some((boundary) => {
      return isPointOnTileBoundary(start, boundary) && isPointOnTileBoundary(end, boundary);
    });
  };

  const isPointOnMaskOuterBoundary = (
    maskKind: BaseMapTransitionMaskRegion["maskKind"],
    x: number,
    y: number,
  ): boolean => {
    switch (maskKind) {
      case "edge_left":
        return isNearlyEqual(x, 0);
      case "edge_right":
        return isNearlyEqual(x, 1);
      case "edge_top":
        return isNearlyEqual(y, 0);
      case "edge_bottom":
        return isNearlyEqual(y, 1);
      case "corner_top_left":
        return isNearlyEqual(x, 0) || isNearlyEqual(y, 0);
      case "corner_top_right":
        return isNearlyEqual(x, 1) || isNearlyEqual(y, 0);
      case "corner_bottom_left":
        return isNearlyEqual(x, 0) || isNearlyEqual(y, 1);
      case "corner_bottom_right":
        return isNearlyEqual(x, 1) || isNearlyEqual(y, 1);
    }
  };

  const getPolygonMaskWeight = (
    region: BaseMapTransitionMaskRegion,
    x: number,
    y: number,
    featherScale: number,
  ): number => {
    if (region.points.length < 3) {
      return 1;
    }
    if (!isPointInsidePolygon(x, y, region.points)) {
      return 0;
    }

    let minDistance = Number.POSITIVE_INFINITY;
    for (let index = 0; index < region.points.length; index += 1) {
      const current = region.points[index];
      const next = region.points[(index + 1) % region.points.length];
      if (isMaskOuterBoundarySegment(region.maskKind, current, next)) {
        continue;
      }
      minDistance = Math.min(minDistance, getDistanceToSegment(x, y, current, next));
    }

    if (minDistance === Number.POSITIVE_INFINITY) {
      return 1;
    }

    const feather = Math.max(0.04, featherScale);
    return smoothstep(0, feather, minDistance);
  };

  const paintOrganicTransitionAlpha = (
    context: CanvasRenderingContext2D,
    tileSize: number,
    regions: BaseMapTransitionMaskRegion[],
    seedKey: string,
    targetTileX: number,
    targetTileY: number,
    originOffsetX = 0,
    originOffsetY = 0,
    canvasWidth = tileSize,
    canvasHeight = tileSize,
  ): void => {
    const imageData = context.createImageData(canvasWidth, canvasHeight);
    const data = imageData.data;
    const seed = stableHash(seedKey);
    const turbulenceScale = Math.max(1.8, tileSize / 9);

    for (let pixelY = 0; pixelY < canvasHeight; pixelY += 1) {
      for (let pixelX = 0; pixelX < canvasWidth; pixelX += 1) {
        const normalizedX = tileSize <= 1 ? 0.5 : (pixelX - originOffsetX) / (tileSize - 1);
        const normalizedY = tileSize <= 1 ? 0.5 : (pixelY - originOffsetY) / (tileSize - 1);
        const warpNoiseX = fractalNoise2d(pixelX / turbulenceScale, pixelY / turbulenceScale, seed + 17);
        const warpNoiseY = fractalNoise2d(pixelX / turbulenceScale, pixelY / turbulenceScale, seed + 53);
        const warpedX = normalizedX + (warpNoiseX - 0.5) * 0.24;
        const warpedY = normalizedY + (warpNoiseY - 0.5) * 0.24;

        let alpha = 0;
        for (const region of regions) {
          const directionalAnchor = getDirectionalAnchorWeight(region.maskKind, normalizedX, normalizedY);
          const sourceField = getSourceFieldInfluence(
            region,
            warpedX,
            warpedY,
            targetTileX,
            targetTileY,
          );
          const baseInfluence = clamp01(sourceField * 0.82 + directionalAnchor * 0.38);
          const regionNoise = fractalNoise2d(
            pixelX / Math.max(1.2, tileSize / 7),
            pixelY / Math.max(1.2, tileSize / 7),
            seed + stableHash(`${region.maskKind}:${region.sourceTile.x},${region.sourceTile.y}`),
          );
          const feather = Math.max(0.08, Math.min(0.95, region.featherWidth));
          const thresholdStart = Math.max(0, 1 - feather);
          const noiseOffset = (regionNoise - 0.5) * 0.34;
          const polygonMask = getPolygonMaskWeight(region, normalizedX, normalizedY, feather * 0.28);
          const outerBoundaryMask = (
            isPointOnMaskOuterBoundary(region.maskKind, normalizedX, normalizedY) &&
            getPolygonMaskWeight(region, normalizedX, normalizedY, feather * 0.28) > 0
          ) ? 1 : 0;
          const regionAlpha = outerBoundaryMask || (
            smoothstep(
              thresholdStart,
              1,
              clamp01(baseInfluence + noiseOffset),
            ) * polygonMask
          );
          alpha = Math.max(alpha, regionAlpha);
        }

        const index = (pixelY * canvasWidth + pixelX) * 4;
        data[index] = 0;
        data[index + 1] = 0;
        data[index + 2] = 0;
        data[index + 3] = Math.round(alpha * 255);
      }
    }

    context.putImageData(imageData, 0, 0);
  };

  const paintBaseCutoutAlpha = (
    context: CanvasRenderingContext2D,
    tileSize: number,
    regions: BaseMapTransitionMaskRegion[],
    seedKey: string,
    originOffsetX = 0,
    originOffsetY = 0,
    canvasWidth = tileSize,
    canvasHeight = tileSize,
  ): void => {
    const imageData = context.createImageData(canvasWidth, canvasHeight);
    const data = imageData.data;
    const seed = stableHash(seedKey);
    const noiseScale = Math.max(2.4, tileSize / 8);

    for (let pixelY = 0; pixelY < canvasHeight; pixelY += 1) {
      for (let pixelX = 0; pixelX < canvasWidth; pixelX += 1) {
        const normalizedX = tileSize <= 1 ? 0.5 : (pixelX - originOffsetX) / (tileSize - 1);
        const normalizedY = tileSize <= 1 ? 0.5 : (pixelY - originOffsetY) / (tileSize - 1);
        let alpha = 0;

        for (const region of regions) {
          const directionalAnchor = getDirectionalAnchorWeight(region.maskKind, normalizedX, normalizedY);
          const feather = Math.max(0.16, Math.min(0.42, region.featherWidth * 0.55));
          const thresholdStart = Math.max(0.58, 1 - feather);
          const noiseOffset = (fractalNoise2d(pixelX / noiseScale, pixelY / noiseScale, seed) - 0.5) * 0.12;
          const polygonMask = getPolygonMaskWeight(region, normalizedX, normalizedY, feather * 0.22);
          const regionAlpha = smoothstep(
            thresholdStart,
            1,
            clamp01(directionalAnchor + noiseOffset),
          ) * polygonMask;
          alpha = Math.max(alpha, regionAlpha);
        }

        const index = (pixelY * canvasWidth + pixelX) * 4;
        data[index] = 0;
        data[index + 1] = 0;
        data[index + 2] = 0;
        data[index + 3] = Math.round(alpha * 255);
      }
    }

    context.putImageData(imageData, 0, 0);
  };

  const getStyleSampleCanvasCacheKey = (
    tileSize: number,
    padding: number,
    styleItem: StyleCatalogItem,
    renderVariant: PaintedTileRenderVariant | undefined,
    fillBackground: boolean,
    overdrawMultiplier: number,
    sourceTileOffsetX: number,
    sourceTileOffsetY: number,
  ): string | null => {
    if (!renderVariant?.renderSource) {
      return null;
    }
    return [
      tileSize,
      padding,
      styleItem.id,
      renderVariant.renderSource,
      renderVariant.rotationDeg,
      renderVariant.mirrored ? "m1" : "m0",
      fillBackground ? "bg1" : "bg0",
      overdrawMultiplier,
      sourceTileOffsetX,
      sourceTileOffsetY,
      styleItem.thumbnail.background ?? "",
    ].join("|");
  };

  const getOrCreateStyleSampleCanvas = (
    tileSize: number,
    padding: number,
    styleItem: StyleCatalogItem,
    renderVariant: PaintedTileRenderVariant | undefined,
    options?: {
      fillBackground?: boolean;
      overdrawMultiplier?: number;
      sourceTileOffsetX?: number;
      sourceTileOffsetY?: number;
    },
  ): HTMLCanvasElement | null => {
    const fillBackground = options?.fillBackground ?? true;
    const overdrawMultiplier = options?.overdrawMultiplier ?? 1;
    const sourceTileOffsetX = options?.sourceTileOffsetX ?? 0;
    const sourceTileOffsetY = options?.sourceTileOffsetY ?? 0;
    const renderSource = renderVariant?.renderSource;
    if (!renderSource) {
      return null;
    }
    const cacheKey = getStyleSampleCanvasCacheKey(
      tileSize,
      padding,
      styleItem,
      renderVariant,
      fillBackground,
      overdrawMultiplier,
      sourceTileOffsetX,
      sourceTileOffsetY,
    );
    if (!cacheKey) {
      return null;
    }

    const cachedCanvas = styleSampleCanvasCache.get(cacheKey);
    if (cachedCanvas) {
      return cachedCanvas;
    }

    const image = getRenderSourceImage(renderSource, () => {
      styleSampleCanvasCache.clear();
      state.renderCache.baseMapDirty = true;
      state.renderCache.miniMapDirty = true;
      scheduleRenderBaseMapCanvas();
      scheduleRenderMiniMap();
    });
    if (!image || !image.complete || image.naturalWidth === 0 || image.naturalHeight === 0) {
      return null;
    }

    const overdraw = tileSize * TILE_OVERDRAW * overdrawMultiplier;
    const offscreenSize = tileSize + padding * 2;
    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = offscreenSize;
    sampleCanvas.height = offscreenSize;
    const sampleContext = sampleCanvas.getContext("2d");
    if (!sampleContext) {
      return null;
    }
    sampleContext.imageSmoothingEnabled = false;
    if (fillBackground) {
      sampleContext.fillStyle = styleItem.thumbnail.background ?? getMiniMapFillColor(styleItem);
      sampleContext.fillRect(padding, padding, tileSize, tileSize);
    }

    sampleContext.save();
    sampleContext.translate(
      padding + (sourceTileOffsetX + 0.5) * tileSize,
      padding + (sourceTileOffsetY + 0.5) * tileSize,
    );
    if (renderVariant.mirrored) {
      sampleContext.scale(-1, 1);
    }
    sampleContext.rotate((renderVariant.rotationDeg * Math.PI) / 180);
    sampleContext.drawImage(
      image,
      -tileSize / 2 - overdraw / 2,
      -tileSize / 2 - overdraw / 2,
      tileSize + overdraw,
      tileSize + overdraw,
    );
    sampleContext.restore();

    styleSampleCanvasCache.set(cacheKey, sampleCanvas);
    return sampleCanvas;
  };

  const drawStyleSampleToOffscreenContext = (
    context: CanvasRenderingContext2D,
    tileSize: number,
    padding: number,
    styleItem: StyleCatalogItem,
    renderVariant: PaintedTileRenderVariant | undefined,
    options?: {
      fillBackground?: boolean;
      overdrawMultiplier?: number;
      sourceTileOffsetX?: number;
      sourceTileOffsetY?: number;
    },
  ): void => {
    const fillBackground = options?.fillBackground ?? true;
    const overdrawMultiplier = options?.overdrawMultiplier ?? 1;
    const sampleCanvas = getOrCreateStyleSampleCanvas(
      tileSize,
      padding,
      styleItem,
      renderVariant,
      {
        fillBackground,
        overdrawMultiplier,
        sourceTileOffsetX: options?.sourceTileOffsetX ?? 0,
        sourceTileOffsetY: options?.sourceTileOffsetY ?? 0,
      },
    );
    if (!sampleCanvas) {
      if (fillBackground) {
        context.fillStyle = styleItem.thumbnail.background ?? getMiniMapFillColor(styleItem);
        context.fillRect(padding, padding, tileSize, tileSize);
      }
      return;
    }
    context.drawImage(sampleCanvas, 0, 0);
  };

  const drawStyleSampleToContext = (
    context: CanvasRenderingContext2D,
    targetTileX: number,
    targetTileY: number,
    sourceTileX: number,
    sourceTileY: number,
    styleItem: StyleCatalogItem,
    renderVariant: PaintedTileRenderVariant | undefined,
    options?: {
      fillBackground?: boolean;
      overdrawMultiplier?: number;
    },
  ): void => {
    const fillBackground = options?.fillBackground ?? true;
    const overdrawMultiplier = options?.overdrawMultiplier ?? 1;
    const sourceTileOffsetX = sourceTileX - targetTileX;
    const sourceTileOffsetY = sourceTileY - targetTileY;
    const displayedCellSize = getDisplayedCellSize(state);
    const targetTileLeft = targetTileX * displayedCellSize;
    const targetTileTop = targetTileY * displayedCellSize;
    const tileSize = displayedCellSize;
    const overdraw = tileSize * TILE_OVERDRAW * overdrawMultiplier;
    const padding = getStyleSamplePadding(
      tileSize,
      overdraw,
      sourceTileOffsetX,
      sourceTileOffsetY,
    );
    const offscreenSize = tileSize + padding * 2;

    if (!transitionMaskTileContext) {
      context.save();
      if (fillBackground) {
        context.fillStyle = styleItem.thumbnail.background ?? getMiniMapFillColor(styleItem);
        context.fillRect(targetTileLeft, targetTileTop, tileSize, tileSize);
      }
      context.restore();
      return;
    }

    if (
      transitionMaskTileCanvas.width !== offscreenSize ||
      transitionMaskTileCanvas.height !== offscreenSize
    ) {
      transitionMaskTileCanvas.width = offscreenSize;
      transitionMaskTileCanvas.height = offscreenSize;
    }

    const sampleCanvas = getOrCreateStyleSampleCanvas(
      tileSize,
      padding,
      styleItem,
      renderVariant,
      {
        fillBackground,
        overdrawMultiplier,
        sourceTileOffsetX,
        sourceTileOffsetY,
      },
    );
    if (!sampleCanvas) {
      if (fillBackground) {
        context.fillStyle = styleItem.thumbnail.background ?? getMiniMapFillColor(styleItem);
        context.fillRect(targetTileLeft, targetTileTop, tileSize, tileSize);
      }
      return;
    }

    context.drawImage(
      sampleCanvas,
      padding,
      padding,
      tileSize,
      tileSize,
      targetTileLeft,
      targetTileTop,
      tileSize,
      tileSize,
    );
  };

  const drawFeatheredTransitionRegionToContext = (
    context: CanvasRenderingContext2D,
    targetTileX: number,
    targetTileY: number,
    styleItem: StyleCatalogItem,
    renderVariant: PaintedTileRenderVariant | undefined,
    regions: BaseMapTransitionMaskRegion[],
    sourceTile: XY,
  ): void => {
    if (!transitionMaskTileContext || !transitionMaskAlphaContext) {
      return;
    }

    const displayedCellSize = getDisplayedCellSize(state);
    const tileLeft = targetTileX * displayedCellSize;
    const tileTop = targetTileY * displayedCellSize;
    const tileSize = displayedCellSize;
    const overdrawMultiplier = 2.2;
    const overdraw = tileSize * TILE_OVERDRAW * overdrawMultiplier;
    const padding = getStyleSamplePadding(tileSize, overdraw);
    const offscreenSize = tileSize + padding * 2;
    if (
      transitionMaskTileCanvas.width !== offscreenSize ||
      transitionMaskTileCanvas.height !== offscreenSize
    ) {
      transitionMaskTileCanvas.width = offscreenSize;
      transitionMaskTileCanvas.height = offscreenSize;
    }
    if (
      transitionMaskAlphaCanvas.width !== offscreenSize ||
      transitionMaskAlphaCanvas.height !== offscreenSize
    ) {
      transitionMaskAlphaCanvas.width = offscreenSize;
      transitionMaskAlphaCanvas.height = offscreenSize;
    }

    transitionMaskTileContext.clearRect(0, 0, offscreenSize, offscreenSize);
    transitionMaskTileContext.globalAlpha = 1;
    transitionMaskTileContext.globalCompositeOperation = "source-over";
    transitionMaskTileContext.imageSmoothingEnabled = false;
    drawStyleSampleToOffscreenContext(
      transitionMaskTileContext,
      tileSize,
      padding,
      styleItem,
      renderVariant,
      {
        fillBackground: false,
        overdrawMultiplier,
      },
    );

    transitionMaskAlphaContext.clearRect(0, 0, offscreenSize, offscreenSize);
    transitionMaskAlphaContext.globalAlpha = 1;
    transitionMaskAlphaContext.globalCompositeOperation = "source-over";
    paintOrganicTransitionAlpha(
      transitionMaskAlphaContext,
      tileSize,
      regions,
      `${targetTileX},${targetTileY}:${styleItem.id}`,
      targetTileX,
      targetTileY,
      padding,
      padding,
      offscreenSize,
      offscreenSize,
    );

    transitionMaskTileContext.save();
    transitionMaskTileContext.globalCompositeOperation = "destination-in";
    transitionMaskTileContext.drawImage(transitionMaskAlphaCanvas, 0, 0);
    transitionMaskTileContext.restore();

    context.drawImage(
      transitionMaskTileCanvas,
      padding,
      padding,
      tileSize,
      tileSize,
      tileLeft,
      tileTop,
      tileSize,
      tileSize,
    );
  };

  const drawBaseTileWithTransitionCutout = (
    context: CanvasRenderingContext2D,
    tileX: number,
    tileY: number,
    styleItem: StyleCatalogItem,
    renderVariant: PaintedTileRenderVariant | undefined,
    transitionRegions: BaseMapTransitionMaskRegion[],
  ): void => {
    if (!transitionMaskTileContext || !transitionMaskAlphaContext) {
      drawStyleSampleToContext(context, tileX, tileY, tileX, tileY, styleItem, renderVariant);
      return;
    }

    const displayedCellSize = getDisplayedCellSize(state);
    const tileLeft = tileX * displayedCellSize;
    const tileTop = tileY * displayedCellSize;
    const tileSize = displayedCellSize;
    const padding = Math.max(2, Math.ceil(tileSize * TILE_OVERDRAW * 1.6));
    const offscreenSize = tileSize + padding * 2;
    const cutoutRegions = transitionRegions.filter((region) => region.maskKind.startsWith("edge_"));

    if (
      transitionMaskTileCanvas.width !== offscreenSize ||
      transitionMaskTileCanvas.height !== offscreenSize
    ) {
      transitionMaskTileCanvas.width = offscreenSize;
      transitionMaskTileCanvas.height = offscreenSize;
    }
    if (
      transitionMaskAlphaCanvas.width !== offscreenSize ||
      transitionMaskAlphaCanvas.height !== offscreenSize
    ) {
      transitionMaskAlphaCanvas.width = offscreenSize;
      transitionMaskAlphaCanvas.height = offscreenSize;
    }

    transitionMaskTileContext.clearRect(0, 0, offscreenSize, offscreenSize);
    transitionMaskTileContext.globalAlpha = 1;
    transitionMaskTileContext.globalCompositeOperation = "source-over";
    transitionMaskTileContext.imageSmoothingEnabled = false;
    drawStyleSampleToOffscreenContext(
      transitionMaskTileContext,
      tileSize,
      padding,
      styleItem,
      renderVariant,
    );

    transitionMaskAlphaContext.clearRect(0, 0, offscreenSize, offscreenSize);
    transitionMaskAlphaContext.globalAlpha = 1;
    transitionMaskAlphaContext.globalCompositeOperation = "source-over";
    if (cutoutRegions.length > 0) {
      paintBaseCutoutAlpha(
        transitionMaskAlphaContext,
        tileSize,
        cutoutRegions,
        `${tileX},${tileY}:__base_cutout__`,
        padding,
        padding,
        offscreenSize,
        offscreenSize,
      );

      transitionMaskTileContext.save();
      transitionMaskTileContext.globalAlpha = 0.82;
      transitionMaskTileContext.globalCompositeOperation = "destination-out";
      transitionMaskTileContext.drawImage(transitionMaskAlphaCanvas, 0, 0);
      transitionMaskTileContext.restore();
    }

    context.drawImage(
      transitionMaskTileCanvas,
      padding,
      padding,
      tileSize,
      tileSize,
      tileLeft,
      tileTop,
      tileSize,
      tileSize,
    );
  };

  const drawTileBaseToContext = (
    context: CanvasRenderingContext2D,
    tileX: number,
    tileY: number,
    lookups: ReturnType<typeof createBaseMapRenderLookups>,
  ): void => {
    const displayedCellSize = getDisplayedCellSize(state);
    const tileLeft = tileX * displayedCellSize;
    const tileTop = tileY * displayedCellSize;
    const tileSize = displayedCellSize;
    const tile = lookups.tileByKey.get(getBaseMapRenderTileKey(tileX, tileY));
    context.clearRect(tileLeft, tileTop, tileSize, tileSize);
    const transitionMaskTile = lookups.transitionMaskByKey.get(getBaseMapRenderTileKey(tileX, tileY));
    if (tile?.styleId) {
      const styleItem = styleLookup.get(tile.styleId);
      if (styleItem) {
        const renderVariant = getOrAssignTileRenderVariant(tileX, tileY, styleItem);
        drawStyleSampleToContext(context, tileX, tileY, tileX, tileY, styleItem, renderVariant);
      }
    }
  };

  const drawTileTransitionsToContext = (
    context: CanvasRenderingContext2D,
    tileX: number,
    tileY: number,
    lookups: ReturnType<typeof createBaseMapRenderLookups>,
    options?: {
      debugTint?: boolean;
      clipToTargetTile?: boolean;
    },
  ): void => {
    const displayedCellSize = getDisplayedCellSize(state);
    const tileLeft = tileX * displayedCellSize;
    const tileTop = tileY * displayedCellSize;
    const tileSize = displayedCellSize;
    const transitionMaskTile = lookups.transitionMaskByKey.get(getBaseMapRenderTileKey(tileX, tileY));
    if (!transitionMaskTile?.regions.length || !transitionMaskTileContext || !transitionMaskAlphaContext) {
      return;
    }

    const regionsByStyleId = new Map<string, BaseMapTransitionMaskRegion[]>();
    for (const region of transitionMaskTile.regions) {
      const grouped = regionsByStyleId.get(region.styleId) ?? [];
      grouped.push(region);
      regionsByStyleId.set(region.styleId, grouped);
    }

    for (const [styleId, regions] of regionsByStyleId) {
      const styleItem = styleLookup.get(styleId);
      if (!styleItem) {
        continue;
      }
      const sourceTile = [...regions]
        .sort((left, right) => {
          const leftDistance = Math.abs(left.sourceTile.x - tileX) + Math.abs(left.sourceTile.y - tileY);
          const rightDistance = Math.abs(right.sourceTile.x - tileX) + Math.abs(right.sourceTile.y - tileY);
          if (leftDistance !== rightDistance) {
            return leftDistance - rightDistance;
          }
          if (left.sourceTile.y !== right.sourceTile.y) {
            return left.sourceTile.y - right.sourceTile.y;
          }
          return left.sourceTile.x - right.sourceTile.x;
        })[0]?.sourceTile;
      if (!sourceTile) {
        continue;
      }
      const overdrawMultiplier = 2.2;
      const overdraw = tileSize * TILE_OVERDRAW * overdrawMultiplier;
      const padding = getStyleSamplePadding(tileSize, overdraw);
      const offscreenSize = tileSize + padding * 2;
      if (
        transitionMaskTileCanvas.width !== offscreenSize ||
        transitionMaskTileCanvas.height !== offscreenSize
      ) {
        transitionMaskTileCanvas.width = offscreenSize;
        transitionMaskTileCanvas.height = offscreenSize;
      }
      if (
        transitionMaskAlphaCanvas.width !== offscreenSize ||
        transitionMaskAlphaCanvas.height !== offscreenSize
      ) {
        transitionMaskAlphaCanvas.width = offscreenSize;
        transitionMaskAlphaCanvas.height = offscreenSize;
      }
      const renderVariant = getOrAssignTileRenderVariant(
        sourceTile.x,
        sourceTile.y,
        styleItem,
      );
      transitionMaskTileContext.clearRect(0, 0, offscreenSize, offscreenSize);
      transitionMaskTileContext.globalAlpha = 1;
      transitionMaskTileContext.globalCompositeOperation = "source-over";
      transitionMaskTileContext.imageSmoothingEnabled = false;
      drawStyleSampleToOffscreenContext(
        transitionMaskTileContext,
        tileSize,
        padding,
        styleItem,
        renderVariant,
        {
          fillBackground: false,
          overdrawMultiplier,
        },
      );
      transitionMaskAlphaContext.clearRect(0, 0, offscreenSize, offscreenSize);
      transitionMaskAlphaContext.globalAlpha = 1;
      transitionMaskAlphaContext.globalCompositeOperation = "source-over";
      paintOrganicTransitionAlpha(
        transitionMaskAlphaContext,
        tileSize,
        regions,
        `${tileX},${tileY}:${styleId}`,
        tileX,
        tileY,
        padding,
        padding,
        offscreenSize,
        offscreenSize,
      );
      transitionMaskTileContext.save();
      transitionMaskTileContext.globalCompositeOperation = "destination-in";
      transitionMaskTileContext.drawImage(transitionMaskAlphaCanvas, 0, 0);
      transitionMaskTileContext.restore();
      if (options?.debugTint) {
        transitionMaskTileContext.save();
        transitionMaskTileContext.globalCompositeOperation = "source-in";
        transitionMaskTileContext.fillStyle = styleItem.thumbnail.borderColor
          ?? styleItem.thumbnail.background
          ?? getMiniMapFillColor(styleItem);
        transitionMaskTileContext.fillRect(0, 0, offscreenSize, offscreenSize);
        transitionMaskTileContext.restore();
      }
      if (options?.clipToTargetTile) {
        context.drawImage(
          transitionMaskTileCanvas,
          padding,
          padding,
          tileSize,
          tileSize,
          tileLeft,
          tileTop,
          tileSize,
          tileSize,
        );
      } else {
        context.drawImage(
          transitionMaskTileCanvas,
          tileLeft - padding,
          tileTop - padding,
          offscreenSize,
          offscreenSize,
        );
      }
    }
  };

  const canIncrementallyDrawBaseMap = (): boolean => {
    const currentDocument = getCurrentDocument();
    const displayedCellSize = getDisplayedCellSize(state);
    return (
      !!currentDocument &&
      !state.renderCache.baseMapDirty &&
      state.renderCache.lastRenderedDocument === currentDocument &&
      state.renderCache.lastRenderedDisplayedCellSize === displayedCellSize &&
      paintedTileCanvases.length > 0 &&
      paintedTileCanvases.every((canvas) => {
        return (
          canvas.width === currentDocument.meta.canvas.width * displayedCellSize &&
          canvas.height === currentDocument.meta.canvas.height * displayedCellSize
        );
      })
    );
  };

  const drawTileOnBaseMapBuffers = (
    tiles: XY[],
  ): boolean => {
    const currentDocument = getCurrentDocument();
    if (!currentDocument || !canIncrementallyDrawBaseMap()) {
      return false;
    }
    if (getBaseMapLayer(currentDocument).data.transitionMasks.length > 0) {
      return false;
    }
    const lookups = createBaseMapRenderLookups(currentDocument);

    for (const canvas of paintedTileCanvases) {
      const context = canvas.getContext("2d");
      if (!context) {
        return false;
      }
      context.imageSmoothingEnabled = false;
      for (const tile of tiles) {
        drawTileBaseToContext(context, tile.x, tile.y, lookups);
      }
    }

    syncBaseMapBufferVisibility();
    return true;
  };

  const renderBaseMapCanvas = (): void => {
    const currentDocument = getCurrentDocument();
    if (!currentDocument || paintedTileCanvases.length === 0) {
      return;
    }

    const displayedCellSize = getDisplayedCellSize(state);
    if (
      !state.renderCache.baseMapDirty &&
      state.renderCache.lastRenderedDocument === currentDocument &&
      state.renderCache.lastRenderedDisplayedCellSize === displayedCellSize
    ) {
      syncBaseMapBufferVisibility();
      return;
    }

    const nextBuffer = state.renderCache.activeBaseMapBuffer === "a" ? "b" : "a";
    const targetCanvas = getBaseMapCanvasByBuffer(nextBuffer) ?? paintedTileCanvases[0];
    const context = targetCanvas.getContext("2d");
    if (!context) {
      return;
    }

    const expectedWidth = currentDocument.meta.canvas.width * displayedCellSize;
    const expectedHeight = currentDocument.meta.canvas.height * displayedCellSize;
    if (targetCanvas.width !== expectedWidth) {
      targetCanvas.width = expectedWidth;
    }
    if (targetCanvas.height !== expectedHeight) {
      targetCanvas.height = expectedHeight;
    }

    context.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    context.imageSmoothingEnabled = false;
    const lookups = createBaseMapRenderLookups(currentDocument);

    for (const tile of getBaseMapLayer(currentDocument).data.tiles) {
      drawTileBaseToContext(context, tile.x, tile.y, lookups);
    }
    for (const tile of getBaseMapLayer(currentDocument).data.tiles) {
      drawTileTransitionsToContext(context, tile.x, tile.y, lookups);
    }

    state.renderCache.activeBaseMapBuffer = targetCanvas.dataset.buffer === "b" ? "b" : "a";
    state.renderCache.lastRenderedDocument = currentDocument;
    state.renderCache.lastRenderedDisplayedCellSize = displayedCellSize;
    state.renderCache.baseMapDirty = false;
    syncBaseMapBufferVisibility();
    renderDebugMaskOverlay();
  };

  const renderDebugMaskOverlay = (): void => {
    if (!debugMaskCanvas) {
      return;
    }

    debugMaskCanvas.classList.toggle("is-active", state.debug.overlayMode !== "off");
    debugMaskCanvas.classList.toggle("is-mode-mask", state.debug.overlayMode === "mask");
    debugMaskCanvas.classList.toggle("is-mode-transition", state.debug.overlayMode === "transition");
    if (state.debug.overlayMode === "off") {
      const overlayContext = debugMaskCanvas.getContext("2d");
      overlayContext?.clearRect(0, 0, debugMaskCanvas.width, debugMaskCanvas.height);
      return;
    }

    const currentDocument = getCurrentDocument();
    if (!currentDocument || !transitionMaskAlphaContext) {
      return;
    }

    const displayedCellSize = getDisplayedCellSize(state);
    const expectedWidth = currentDocument.meta.canvas.width * displayedCellSize;
    const expectedHeight = currentDocument.meta.canvas.height * displayedCellSize;
    if (debugMaskCanvas.width !== expectedWidth) {
      debugMaskCanvas.width = expectedWidth;
    }
    if (debugMaskCanvas.height !== expectedHeight) {
      debugMaskCanvas.height = expectedHeight;
    }

    const overlayContext = debugMaskCanvas.getContext("2d");
    if (!overlayContext) {
      return;
    }
    overlayContext.clearRect(0, 0, debugMaskCanvas.width, debugMaskCanvas.height);

    const lookups = createBaseMapRenderLookups(currentDocument);
    if (state.debug.overlayMode === "transition") {
      overlayContext.imageSmoothingEnabled = false;
      for (const tile of getBaseMapLayer(currentDocument).data.tiles) {
        drawTileTransitionsToContext(overlayContext, tile.x, tile.y, lookups, {
          debugTint: true,
          clipToTargetTile: true,
        });
      }
      return;
    }

    for (const transitionMaskTile of lookups.transitionMaskByKey.values()) {
      const groups = new Map<string, BaseMapTransitionMaskRegion[]>();
      for (const region of transitionMaskTile.regions) {
        const list = groups.get(region.styleId) ?? [];
        list.push(region);
        groups.set(region.styleId, list);
      }

      const tileLeft = transitionMaskTile.x * displayedCellSize;
      const tileTop = transitionMaskTile.y * displayedCellSize;
      const tileSize = displayedCellSize;
      if (
        transitionMaskAlphaCanvas.width !== tileSize ||
        transitionMaskAlphaCanvas.height !== tileSize
      ) {
        transitionMaskAlphaCanvas.width = tileSize;
        transitionMaskAlphaCanvas.height = tileSize;
      }

      for (const [styleId, regions] of groups) {
        const styleItem = styleLookup.get(styleId);
        transitionMaskAlphaContext.clearRect(0, 0, tileSize, tileSize);
        paintOrganicTransitionAlpha(
          transitionMaskAlphaContext,
          tileSize,
          regions,
          `${transitionMaskTile.x},${transitionMaskTile.y}:${styleId}`,
          transitionMaskTile.x,
          transitionMaskTile.y,
        );

        if (styleItem) {
          transitionMaskAlphaContext.save();
          transitionMaskAlphaContext.globalCompositeOperation = "source-in";
          transitionMaskAlphaContext.fillStyle = styleItem.thumbnail.borderColor
            ?? styleItem.thumbnail.background
            ?? getMiniMapFillColor(styleItem);
          transitionMaskAlphaContext.fillRect(0, 0, tileSize, tileSize);
          transitionMaskAlphaContext.restore();
        }

        overlayContext.globalAlpha = 0.55;
        overlayContext.drawImage(transitionMaskAlphaCanvas, tileLeft, tileTop);
        overlayContext.globalAlpha = 1;
      }
    }
  };

  const syncDebugInspector = (): void => {
    if (!debugInspector) {
      return;
    }

    const currentDocument = getCurrentDocument();
    const hoveredTile = state.debug.hoveredTile;
    if (!currentDocument || !hoveredTile) {
      debugInspector.innerHTML = '<p class="debug-inspector-empty">将鼠标移动到 tile 上查看混合调试信息</p>';
      return;
    }

    const lookups = createBaseMapRenderLookups(currentDocument);
    const tile = lookups.tileByKey.get(getBaseMapRenderTileKey(hoveredTile.x, hoveredTile.y));
    const transitionMaskTile = lookups.transitionMaskByKey.get(
      getBaseMapRenderTileKey(hoveredTile.x, hoveredTile.y),
    );
    const regionLines = transitionMaskTile
      ? transitionMaskTile.regions.map((region) => {
        return `<li><code>${escapeHtml(region.styleId)}</code> · ${escapeHtml(region.maskKind)} · source (${region.sourceTile.x}, ${region.sourceTile.y}) · feather ${region.featherWidth.toFixed(2)}</li>`;
      }).join("")
      : "";

    debugInspector.innerHTML = `
      <p><strong>Overlay Mode</strong> ${escapeHtml(DEBUG_OVERLAY_MODE_LABELS[state.debug.overlayMode])}</p>
      <p><strong>Tile</strong> (${hoveredTile.x}, ${hoveredTile.y})</p>
      <p><strong>Base Style</strong> ${escapeHtml(tile?.styleId ?? "(none)")}</p>
      <p><strong>Transition Regions</strong> ${transitionMaskTile?.regions.length ?? 0}</p>
      <p><strong>Boundary Signature</strong> <code>${escapeHtml(transitionMaskTile?.boundarySignature ?? "(none)")}</code></p>
      ${regionLines ? `<ul class="debug-inspector-list">${regionLines}</ul>` : '<p class="debug-inspector-empty">当前 tile 没有 transition mask</p>'}
    `;
  };

  function getTileRenderVariantKey(tileX: number, tileY: number): string {
    return `${tileX},${tileY}`;
  }

  function getOrAssignTileRenderVariant(
    tileX: number,
    tileY: number,
    styleItem: StyleCatalogItem,
    forceRandom = false,
  ): PaintedTileRenderVariant | undefined {
    const tileKey = getTileRenderVariantKey(tileX, tileY);
    const storedVariant = state.paintedTileRenderVariantByTileKey[tileKey];
    const availableSources = styleItem.renderSources?.filter(Boolean) ?? [];

    if (
      !forceRandom &&
      storedVariant &&
      (
        availableSources.length === 0 ||
        !storedVariant.renderSource ||
        availableSources.includes(storedVariant.renderSource)
      )
    ) {
      return storedVariant;
    }

    const nextRenderSource = pickRandomStyleRenderSource(styleItem);
    const nextVariant: PaintedTileRenderVariant = {
      rotationDeg: pickRandomTileRotation(),
      mirrored: Math.random() >= 0.5,
    };
    if (nextRenderSource) {
      nextVariant.renderSource = nextRenderSource;
    }
    state.paintedTileRenderVariantByTileKey[tileKey] = nextVariant;
    return nextVariant;
  }

  const paintTerrainAtClientPoint = (clientX: number, clientY: number): boolean => {
    const currentDocument = getCurrentDocument();
    if (!currentDocument || !state.selectedStyleId || !canPaintTerrain()) {
      return false;
    }

    const tile = getCanvasTileFromPointer(clientX, clientY);
    if (!tile) {
      return false;
    }

    const paintResult = paintBaseMapTile(currentDocument, tile.x, tile.y, state.selectedStyleId);
    state.document = paintResult.document;
    if (paintResult.changedTiles.length === 0) {
      showPaintHoverOverlay(tile.x, tile.y);
      return false;
    }

    const styleItem = styleLookup.get(state.selectedStyleId);
    if (styleItem) {
      getOrAssignTileRenderVariant(tile.x, tile.y, styleItem, true);
      const updatedIncrementally = drawTileOnBaseMapBuffers(paintResult.changedTiles);
      if (!updatedIncrementally) {
        state.renderCache.baseMapDirty = true;
        scheduleRenderBaseMapCanvas();
      }
    } else {
      state.renderCache.baseMapDirty = true;
      scheduleRenderBaseMapCanvas();
    }
    state.renderCache.miniMapDirty = true;
    showPaintHoverOverlay(tile.x, tile.y);
    return true;
  };

  const getScaledCanvasSize = (): { width: number; height: number } => {
    if (!activeDocument) {
      return { width: 0, height: 0 };
    }
    const displayedCellSize = getDisplayedCellSize(state);
    return {
      width: getCurrentDocument()!.meta.canvas.width * displayedCellSize,
      height: getCurrentDocument()!.meta.canvas.height * displayedCellSize,
    };
  };

  const clampCanvasOffset = (): void => {
    if (!canvasStageViewport || !getCurrentDocument()) {
      return;
    }

    const viewportWidth = canvasStageViewport.clientWidth;
    const viewportHeight = canvasStageViewport.clientHeight;
    const scaled = getScaledCanvasSize();
    const minOffsetX = scaled.width <= viewportWidth
      ? (viewportWidth - scaled.width) / 2
      : viewportWidth - scaled.width - CANVAS_EDGE_BLEED;
    const minOffsetY = scaled.height <= viewportHeight
      ? (viewportHeight - scaled.height) / 2
      : viewportHeight - scaled.height - CANVAS_EDGE_BLEED;
    const maxOffsetX = scaled.width <= viewportWidth
      ? (viewportWidth - scaled.width) / 2
      : CANVAS_EDGE_BLEED;
    const maxOffsetY = scaled.height <= viewportHeight
      ? (viewportHeight - scaled.height) / 2
      : CANVAS_EDGE_BLEED;

    state.canvasView.offsetX = Math.min(maxOffsetX, Math.max(minOffsetX, state.canvasView.offsetX));
    state.canvasView.offsetY = Math.min(maxOffsetY, Math.max(minOffsetY, state.canvasView.offsetY));
  };

  const applyCanvasTransform = (): void => {
    const currentDocument = getCurrentDocument();
    if (!canvasMapSurface || !canvasStageViewport || !currentDocument) {
      return;
    }

    const displayedCellSize = getDisplayedCellSize(state);
    canvasMapSurface.style.setProperty("--map-cell-size", `${displayedCellSize}px`);
    canvasMapSurface.style.width = `${currentDocument.meta.canvas.width * displayedCellSize}px`;
    canvasMapSurface.style.height = `${currentDocument.meta.canvas.height * displayedCellSize}px`;
    canvasMapSurface.style.transform = `translate(${state.canvasView.offsetX}px, ${state.canvasView.offsetY}px)`;
    canvasMapSurface.style.transformOrigin = "top left";
    canvasMapSurface.dataset.interactionMode = state.canvasView.interactionMode;
    canvasMapSurface.classList.toggle("is-grid-hidden", !state.canvasView.showGrid);
    canvasStageViewport.classList.toggle("is-grid-hidden", !state.canvasView.showGrid);
    canvasStageViewport.classList.toggle("is-pan-mode", state.canvasView.interactionMode === "pan");
    syncMiniMapViewportRect();
  };

  const resetCanvasView = (): void => {
    const currentDocument = getCurrentDocument();
    if (!currentDocument) {
      return;
    }
    const viewportWidth = canvasStageViewport?.clientWidth ?? 0;
    const viewportHeight = canvasStageViewport?.clientHeight ?? 0;
    const fitDisplayedCellSize = viewportWidth > 0 && viewportHeight > 0
      ? Math.min(
        (viewportWidth - 48) / currentDocument.meta.canvas.width,
        (viewportHeight - 48) / currentDocument.meta.canvas.height,
      )
      : state.canvasView.baseCellSize;
    state.canvasView.zoom = clampZoom(
      state,
      getNearestDisplayedCellSizeLevel(fitDisplayedCellSize) / state.canvasView.baseCellSize,
    );
    state.canvasView.offsetX = 0;
    state.canvasView.offsetY = 0;
    clampCanvasOffset();
    applyCanvasTransform();
    scheduleRenderBaseMapCanvas();
    scheduleRenderMiniMap();
    state.canvasView.needsReset = false;
  };

  const zoomCanvas = (direction: "in" | "out"): void => {
    if (!canvasStageViewport || !getCurrentDocument()) {
      return;
    }

    const previousZoom = state.canvasView.zoom;
    const previousDisplayedCellSize = getDisplayedCellSize(state);
    const nextDisplayedCellSize = getNextDisplayedCellSizeLevel(
      previousDisplayedCellSize,
      direction,
    );
    const nextZoom = clampZoom(
      state,
      nextDisplayedCellSize / state.canvasView.baseCellSize,
    );

    if (nextZoom === previousZoom) {
      return;
    }

    const viewportCenterX = canvasStageViewport.clientWidth / 2;
    const viewportCenterY = canvasStageViewport.clientHeight / 2;
    const mapPointTileX = (viewportCenterX - state.canvasView.offsetX) / previousDisplayedCellSize;
    const mapPointTileY = (viewportCenterY - state.canvasView.offsetY) / previousDisplayedCellSize;

    state.canvasView.zoom = nextZoom;
    state.canvasView.offsetX = viewportCenterX - mapPointTileX * nextDisplayedCellSize;
    state.canvasView.offsetY = viewportCenterY - mapPointTileY * nextDisplayedCellSize;
    clampCanvasOffset();
    applyCanvasTransform();
    scheduleRenderBaseMapCanvas();
    scheduleRenderMiniMap();
  };

  const openNewMapDialog = (): void => {
    if (!modalBackdrop) {
      return;
    }
    renderTexturePickerItems((newMapKindSelect?.value as MapKind | null) ?? "world_map");
    setTexturePickerExpanded(false);
    modalBackdrop.hidden = false;
    newMapNameInput?.focus();
    newMapNameInput?.select();
  };

  const closeNewMapDialog = (): void => {
    if (!modalBackdrop) {
      return;
    }
    modalBackdrop.hidden = true;
  };

  const syncNewMapNameByKind = (): void => {
    if (!newMapKindSelect || !newMapNameInput) {
      return;
    }

    if (
      newMapNameInput.value === "新世界地图" ||
      newMapNameInput.value === "新场景地图" ||
      !newMapNameInput.value.trim()
    ) {
      newMapNameInput.value = newMapKindSelect.value === "scene_map" ? "新场景地图" : "新世界地图";
    }
  };

  const renderSelectionBrowser = (itemId?: string): void => {
    if (!canvasWorkspace || !selectionSide || !selectionBrowser || !selectionBrowserBody || !selectionBrowserHeader) {
      return;
    }

    if (!itemId) {
      canvasWorkspace.classList.remove("has-selection-browser");
      selectionSide.hidden = true;
      selectionBrowserHeader.textContent = "样式选择";
      selectionBrowserBody.innerHTML = "";
      syncMiniMapViewportRect();
      return;
    }

    const groups = styleBrowserCatalogs[itemId] ?? [];
    selectionBrowserHeader.textContent = styleBrowserLabels[itemId] ?? "样式选择";

    if (groups.length === 0) {
      selectionBrowserBody.innerHTML = "";
    } else {
      const items = groups.flatMap((group) => group.items);
      selectionBrowserBody.innerHTML = `
        <div class="selection-grid">
          ${items.map((item) => {
            const borderColor = item.thumbnail.borderColor ?? "#d6ddd8";
            const styleParts = [
              `--tile-border: ${borderColor};`,
            ];
            const activeClass = state.selectedStyleId === item.id ? " is-active" : "";
            const thumbnailImageSrc = getStyleThumbnailImageSrc(item);
            const thumbnailContent = thumbnailImageSrc
              ? `
                <img
                  class="selection-tile-image"
                  src="${thumbnailImageSrc}"
                  alt="${item.label}"
                  loading="lazy"
                />
              `
              : '<span class="selection-tile-swatch" aria-hidden="true"></span>';

            if (item.thumbnail.background) {
              styleParts.push(`--tile-background: ${item.thumbnail.background};`);
            }

            return `
              <button
                type="button"
                class="selection-tile${activeClass}"
                data-style-id="${item.id}"
                data-label="${item.label}"
                aria-label="${item.label}"
                style="${styleParts.join(" ")}"
              >
                ${thumbnailContent}
              </button>
            `;
          }).join("")}
        </div>
      `;
    }

    canvasWorkspace.classList.add("has-selection-browser");
    selectionSide.hidden = false;
    syncSelectionTileState();
    requestAnimationFrame(() => {
      scheduleRenderMiniMap();
      syncMiniMapViewportRect();
    });
  };

  if (activeDocument && state.canvasView.needsReset) {
    requestAnimationFrame(() => {
      resetCanvasView();
      scheduleRenderBaseMapCanvas();
      scheduleRenderMiniMap();
    });
  } else if (activeDocument) {
    requestAnimationFrame(() => {
      clampCanvasOffset();
      applyCanvasTransform();
      scheduleRenderBaseMapCanvas();
      scheduleRenderMiniMap();
    });
  } else {
    requestAnimationFrame(() => {
      scheduleRenderMiniMap();
    });
  }

  for (const button of Array.from(root.querySelectorAll<HTMLButtonElement>(".tool-panel-button"))) {
    button.addEventListener("click", () => {
      const toolId = button.dataset.toolId;
      const itemId = button.dataset.itemId;

      if (toolId) {
        if (!activeDocument) {
          return;
        }
        state.activeToolId = toolId;
        selectedPanelItemId = itemId;
        syncToolSelectionState(toolId, selectedPanelItemId);
        renderSelectionBrowser(itemId);
        return;
      }

      if (itemId) {
        if (!activeDocument) {
          return;
        }
        selectedPanelItemId = itemId;
        syncToolSelectionState(state.activeToolId, selectedPanelItemId);
        renderSelectionBrowser(itemId);
      }
    });
  }

  for (const button of Array.from(root.querySelectorAll<HTMLButtonElement>(".quick-tool-button.tool-trigger"))) {
    button.addEventListener("click", () => {
      const canvasMode = button.dataset.canvasMode as "select" | "pan" | undefined;
      if (!canvasMode) {
        return;
      }

      if (!activeDocument && canvasMode === "pan") {
        return;
      }
      state.canvasView.interactionMode = canvasMode;
      if (canvasMode === "select") {
        if (selectedPanelItemId !== "terrain" && state.activeToolId !== "terrain") {
          state.activeToolId = "select";
          selectedPanelItemId = undefined;
          renderSelectionBrowser(undefined);
        }
      }
      if (canvasMode === "pan") {
        hidePaintHoverOverlay();
      }
      syncToolSelectionState(state.activeToolId, selectedPanelItemId);
    });
  }

  for (const button of Array.from(root.querySelectorAll<HTMLButtonElement>(".tool-panel-group-toggle"))) {
    button.addEventListener("click", () => {
      const groupId = button.dataset.toolGroupToggle;
      if (!groupId) {
        return;
      }

      const panel = root.querySelector<HTMLElement>(`[data-tool-group-panel="${groupId}"]`);
      const icon = button.querySelector<HTMLElement>(".tool-panel-group-icon");
      const isExpanded = button.getAttribute("aria-expanded") === "true";
      const nextExpanded = !isExpanded;

      button.setAttribute("aria-expanded", nextExpanded ? "true" : "false");
      if (panel) {
        panel.hidden = !nextExpanded;
      }
      if (icon) {
        icon.textContent = nextExpanded ? "▾" : "▸";
      }
    });
  }

  for (const button of Array.from(root.querySelectorAll<HTMLButtonElement>(".quick-action-trigger"))) {
    button.addEventListener("click", () => {
      const actionId = button.dataset.actionId;
      if (actionId === "grid") {
        state.canvasView.showGrid = !state.canvasView.showGrid;
        button.classList.toggle("is-active", state.canvasView.showGrid);
        button.setAttribute("aria-pressed", String(state.canvasView.showGrid));
        applyCanvasTransform();
        return;
      }
      if (actionId === "zoom_in") {
        if (!activeDocument) {
          return;
        }
        zoomCanvas("in");
        return;
      }
      if (actionId === "zoom_out") {
        if (!activeDocument) {
          return;
        }
        zoomCanvas("out");
        return;
      }
      syncToolSelectionState(state.activeToolId, selectedPanelItemId);
    });
  }

  selectionBrowserClose?.addEventListener("click", () => {
    selectedPanelItemId = undefined;
    syncToolSelectionState(state.activeToolId, undefined);
    renderSelectionBrowser(undefined);
    hidePaintHoverOverlay();
  });

  selectionBrowserBody?.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }

    const tile = target.closest<HTMLButtonElement>(".selection-tile");
    if (!tile) {
      return;
    }

    const styleId = tile.dataset.styleId;
    if (!styleId) {
      return;
    }

    state.selectedStyleId = styleId;
    state.activeToolId = "terrain";
    selectedPanelItemId = "terrain";
    state.canvasView.interactionMode = "select";
    syncSelectionTileState();
    syncToolSelectionState(state.activeToolId, selectedPanelItemId);
  });

  const closeMenus = (): void => {
    for (const button of Array.from(root.querySelectorAll<HTMLButtonElement>(".menu-button"))) {
      button.setAttribute("aria-expanded", "false");
    }
    for (const dropdown of Array.from(root.querySelectorAll<HTMLElement>(".menu-dropdown"))) {
      dropdown.hidden = true;
    }
  };

  for (const button of Array.from(root.querySelectorAll<HTMLButtonElement>(".menu-button"))) {
    button.addEventListener("click", (event) => {
      event.stopPropagation();

      const menuId = button.dataset.menuId;
      if (!menuId) {
        return;
      }

      const dropdown = root.querySelector<HTMLElement>(`[data-menu-dropdown="${menuId}"]`);
      const isOpen = button.getAttribute("aria-expanded") === "true";

      closeMenus();

      if (!isOpen && dropdown) {
        button.setAttribute("aria-expanded", "true");
        dropdown.hidden = false;
      }
    });
  }

  for (const item of Array.from(root.querySelectorAll<HTMLButtonElement>(".menu-dropdown-item"))) {
    item.addEventListener("click", () => {
      const overlayMode = item.dataset.overlayMode as EditorState["debug"]["overlayMode"] | undefined;
      if (overlayMode) {
        state.debug.overlayMode = overlayMode;
        renderDebugMaskOverlay();
        syncDebugInspector();
        rerender?.();
        closeMenus();
        return;
      }
      if (item.dataset.menuEntry === "新建地图") {
        openNewMapDialog();
      }
      closeMenus();
    });
  }

  const workspace = root.querySelector<HTMLElement>(".workspace");
  const expandedToggle = root.querySelector<HTMLButtonElement>(".tool-panel-toggle-expanded");
  const collapsedToggle = root.querySelector<HTMLButtonElement>(".tool-panel-toggle-collapsed");

  const syncToolPanelState = (isCollapsed: boolean): void => {
    if (!workspace || !expandedToggle || !collapsedToggle) {
      return;
    }

    workspace.classList.toggle("is-tools-collapsed", isCollapsed);
    expandedToggle.hidden = isCollapsed;
    collapsedToggle.hidden = !isCollapsed;
    expandedToggle.setAttribute("aria-expanded", isCollapsed ? "false" : "true");
    collapsedToggle.setAttribute("aria-expanded", isCollapsed ? "false" : "true");
  };

  expandedToggle?.addEventListener("click", () => {
    syncToolPanelState(true);
  });

  collapsedToggle?.addEventListener("click", () => {
    syncToolPanelState(false);
  });

  newMapKindSelect?.addEventListener("change", syncNewMapNameByKind);
  newMapKindSelect?.addEventListener("change", () => {
    renderTexturePickerItems((newMapKindSelect.value as MapKind) ?? "world_map");
    setTexturePickerExpanded(false);
  });

  texturePickerTrigger?.addEventListener("click", (event) => {
    event.stopPropagation();
    const expanded = texturePickerTrigger.getAttribute("aria-expanded") === "true";
    setTexturePickerExpanded(!expanded);
  });

  texturePickerList?.addEventListener("click", (event) => {
    event.stopPropagation();
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }

    const item = target.closest<HTMLButtonElement>(".texture-picker-item");
    if (!item) {
      return;
    }

    const styleId = item.dataset.textureStyleId;
    const label = item.dataset.textureLabel;
    if (!styleId || !label) {
      return;
    }

    setSelectedNewMapSurfaceStyle(styleId, label);
    setTexturePickerExpanded(false);
  });

  modalClose?.addEventListener("click", closeNewMapDialog);
  modalCancel?.addEventListener("click", closeNewMapDialog);
  modalBackdrop?.addEventListener("click", (event) => {
    if (event.target === modalBackdrop) {
      closeNewMapDialog();
    }
  });
  texturePickerDropdown?.addEventListener("click", (event) => {
    event.stopPropagation();
  });

  newMapForm?.addEventListener("submit", (event) => {
    event.preventDefault();

    const formData = new FormData(newMapForm);
    const kind = (formData.get("kind") as MapKind | null) ?? "world_map";
    const displayName = (formData.get("displayName") as string | null)?.trim() || "新地图";
    const canvasSizeId = (formData.get("canvasSize") as string | null) ?? CANVAS_SIZE_OPTIONS[0].id;
    const requestedDefaultSurfaceStyleId = (formData.get("defaultSurfaceStyleId") as string | null)?.trim() || "";
    const size = CANVAS_SIZE_OPTIONS.find((option) => option.id === canvasSizeId) ?? CANVAS_SIZE_OPTIONS[0];
    const fallbackSurfaceStyleId = getNewMapSurfaceItems(kind)[0]?.id ?? "";
    const defaultSurfaceStyleId = requestedDefaultSurfaceStyleId || fallbackSurfaceStyleId;

    let nextDocument = createEmptyMapDocument({
      id: `${kind}_${Date.now()}`,
      kind,
      displayName,
      canvas: {
        width: size.width,
        height: size.height,
        backgroundColor: "#ffffff",
      },
      grid: {
        enabled: true,
        cellWidth: 1,
        cellHeight: 1,
      },
    });
    if (defaultSurfaceStyleId) {
      nextDocument = fillBaseMapTiles(
        nextDocument,
        size.width,
        size.height,
        defaultSurfaceStyleId,
      );
    }
    state.document = nextDocument;
    state.activeToolId = "select";
    state.selectedStyleId = null;
    state.paintedTileRenderVariantByTileKey = {};
    styleSampleCanvasCache.clear();
    state.canvasView.interactionMode = "select";
    state.canvasView.zoom = 1;
    state.canvasView.offsetX = 0;
    state.canvasView.offsetY = 0;
    state.canvasView.baseCellSize = 16;
    state.canvasView.needsReset = true;
    state.renderCache.baseMapDirty = true;
    state.renderCache.miniMapDirty = true;
    state.renderCache.lastRenderedDocument = null;
    state.renderCache.lastMiniMapDocument = null;
    closeNewMapDialog();
    rerender?.();
  });

  let isDraggingCanvas = false;
  let isPaintingTerrain = false;
  let lastPaintedTileKey: string | null = null;
  let dragStartPointerX = 0;
  let dragStartPointerY = 0;
  let dragStartOffsetX = 0;
  let dragStartOffsetY = 0;

  const beginCanvasDrag = (clientX: number, clientY: number): void => {
    isDraggingCanvas = true;
    dragStartPointerX = clientX;
    dragStartPointerY = clientY;
    dragStartOffsetX = state.canvasView.offsetX;
    dragStartOffsetY = state.canvasView.offsetY;
    canvasStageViewport?.classList.add("is-dragging");
  };

  const updateCanvasDrag = (clientX: number, clientY: number): void => {
    if (!isDraggingCanvas) {
      return;
    }
    state.canvasView.offsetX = dragStartOffsetX + (clientX - dragStartPointerX);
    state.canvasView.offsetY = dragStartOffsetY + (clientY - dragStartPointerY);
    clampCanvasOffset();
    applyCanvasTransform();
  };

  const autoPanCanvasAtViewportEdge = (clientX: number, clientY: number): boolean => {
    if (!canvasStageViewport || !activeDocument) {
      return false;
    }

    const rect = canvasStageViewport.getBoundingClientRect();
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      return false;
    }

    let deltaX = 0;
    let deltaY = 0;

    if (clientX - rect.left <= EDGE_AUTO_PAN_THRESHOLD) {
      deltaX = EDGE_AUTO_PAN_STEP;
    } else if (rect.right - clientX <= EDGE_AUTO_PAN_THRESHOLD) {
      deltaX = -EDGE_AUTO_PAN_STEP;
    }

    if (clientY - rect.top <= EDGE_AUTO_PAN_THRESHOLD) {
      deltaY = EDGE_AUTO_PAN_STEP;
    } else if (rect.bottom - clientY <= EDGE_AUTO_PAN_THRESHOLD) {
      deltaY = -EDGE_AUTO_PAN_STEP;
    }

    if (deltaX === 0 && deltaY === 0) {
      return false;
    }

    const previousOffsetX = state.canvasView.offsetX;
    const previousOffsetY = state.canvasView.offsetY;
    state.canvasView.offsetX += deltaX;
    state.canvasView.offsetY += deltaY;
    clampCanvasOffset();

    if (
      previousOffsetX === state.canvasView.offsetX &&
      previousOffsetY === state.canvasView.offsetY
    ) {
      return false;
    }

    applyCanvasTransform();
    return true;
  };

  const endCanvasDrag = (): void => {
    isDraggingCanvas = false;
    canvasStageViewport?.classList.remove("is-dragging");
  };

  let isDraggingMiniMap = false;

  const beginMiniMapDrag = (clientX: number, clientY: number): void => {
    isDraggingMiniMap = true;
    const mapPixel = getMiniMapMapPixelFromPointer(clientX, clientY);
    if (mapPixel) {
      centerCanvasViewOnMapPixel(mapPixel.x, mapPixel.y);
    }
  };

  const updateMiniMapDrag = (clientX: number, clientY: number): void => {
    if (!isDraggingMiniMap) {
      return;
    }
    const mapPixel = getMiniMapMapPixelFromPointer(clientX, clientY);
    if (mapPixel) {
      centerCanvasViewOnMapPixel(mapPixel.x, mapPixel.y);
    }
  };

  const endMiniMapDrag = (): void => {
    isDraggingMiniMap = false;
  };

  const beginTerrainPaint = (): void => {
    isPaintingTerrain = true;
    lastPaintedTileKey = null;
  };

  const endTerrainPaint = (): void => {
    isPaintingTerrain = false;
    lastPaintedTileKey = null;
    scheduleRenderMiniMap();
  };

  const handleTerrainPointerMove = (clientX: number, clientY: number): void => {
    const tile = getCanvasTileFromPointer(clientX, clientY);
    if (!tile) {
      hidePaintHoverOverlay();
      return;
    }

    state.debug.hoveredTile = { x: tile.x, y: tile.y };
    syncDebugInspector();

    if (!canPaintTerrain()) {
      if (paintHoverOverlay) {
        paintHoverOverlay.hidden = true;
      }
      return;
    }

    if (isPaintingTerrain) {
      autoPanCanvasAtViewportEdge(clientX, clientY);
    }

    showPaintHoverOverlay(tile.x, tile.y);

    if (!isPaintingTerrain || !state.selectedStyleId) {
      return;
    }

    const tileKey = `${tile.x},${tile.y},${state.selectedStyleId}`;
    if (tileKey === lastPaintedTileKey) {
      return;
    }

    if (paintTerrainAtClientPoint(clientX, clientY)) {
      lastPaintedTileKey = tileKey;
    }
  };

  canvasStageViewport?.addEventListener("mousedown", (event) => {
    const shouldDrag = activeDocument && (state.canvasView.interactionMode === "pan" || event.button === 1);
    if (!shouldDrag) {
      return;
    }

    event.preventDefault();
    beginCanvasDrag(event.clientX, event.clientY);
  });

  miniMapFrame?.addEventListener("mousedown", (event) => {
    if (event.button !== 0 || !activeDocument) {
      return;
    }

    event.preventDefault();
    beginMiniMapDrag(event.clientX, event.clientY);
  });

  canvasMapSurface?.addEventListener("mousemove", (event) => {
    handleTerrainPointerMove(event.clientX, event.clientY);
  });

  canvasMapSurface?.addEventListener("mouseleave", () => {
    hidePaintHoverOverlay();
  });

  canvasMapSurface?.addEventListener("mousedown", (event) => {
    if (event.button !== 0 || !activeDocument || !state.selectedStyleId || !canPaintTerrain()) {
      return;
    }

    event.preventDefault();
    beginTerrainPaint();
    if (paintTerrainAtClientPoint(event.clientX, event.clientY)) {
      const tile = getCanvasTileFromPointer(event.clientX, event.clientY);
      if (tile) {
        lastPaintedTileKey = `${tile.x},${tile.y},${state.selectedStyleId}`;
      }
    }
  });

  canvasStageViewport?.addEventListener("wheel", (event) => {
    if (!activeDocument || !event.ctrlKey) {
      return;
    }

    event.preventDefault();
    if (event.deltaY < 0) {
      zoomCanvas("in");
    } else {
      zoomCanvas("out");
    }
  }, { passive: false });

  const hostDocument = root.ownerDocument as Document & {
    __myverseCloseMenusHandler?: EventListener;
    __myverseCanvasMouseMoveHandler?: EventListener;
    __myverseCanvasMouseUpHandler?: EventListener;
  };

  if (hostDocument.__myverseCanvasMouseMoveHandler) {
    hostDocument.removeEventListener("mousemove", hostDocument.__myverseCanvasMouseMoveHandler);
  }
  if (hostDocument.__myverseCanvasMouseUpHandler) {
    hostDocument.removeEventListener("mouseup", hostDocument.__myverseCanvasMouseUpHandler);
  }

  hostDocument.__myverseCanvasMouseMoveHandler = ((event: MouseEvent) => {
    updateCanvasDrag(event.clientX, event.clientY);
    updateMiniMapDrag(event.clientX, event.clientY);
    if (isPaintingTerrain) {
      handleTerrainPointerMove(event.clientX, event.clientY);
    }
  }) as EventListener;
  hostDocument.__myverseCanvasMouseUpHandler = (() => {
    endCanvasDrag();
    endMiniMapDrag();
    endTerrainPaint();
  }) as EventListener;
  hostDocument.addEventListener("mousemove", hostDocument.__myverseCanvasMouseMoveHandler);
  hostDocument.addEventListener("mouseup", hostDocument.__myverseCanvasMouseUpHandler);

  if (hostDocument.__myverseCloseMenusHandler) {
    hostDocument.removeEventListener("click", hostDocument.__myverseCloseMenusHandler);
  }
  hostDocument.__myverseCloseMenusHandler = ((event: Event) => {
    if ((event.target as Element | null)?.closest(".texture-picker")) {
      return;
    }
    setTexturePickerExpanded(false);
    closeMenus();
  }) as EventListener;
  hostDocument.addEventListener("click", hostDocument.__myverseCloseMenusHandler);

  syncDebugInspector();
  renderDebugMaskOverlay();
}
