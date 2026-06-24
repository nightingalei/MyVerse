export type MapKind = "world_map" | "scene_map";

export type CoreLayerType =
  | "base_map"
  | "height"
  | "collision"
  | "gameplay"
  | "objects";

export type BuiltinPluginLayerType =
  | "river"
  | "water_fx"
  | "fog"
  | "lighting"
  | "weather"
  | "sound_zone";

export type LayerType = CoreLayerType | BuiltinPluginLayerType | (string & {});

export interface XY {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Bounds extends XY, Size {}

export interface GridConfig {
  enabled: boolean;
  cellWidth: number;
  cellHeight: number;
}

export interface CanvasConfig extends Size {
  backgroundColor: string;
}

export interface LayerReference {
  layerId: string;
  layerType: LayerType;
}

export interface MapMeta {
  id: string;
  kind: MapKind;
  displayName: string;
  tags: string[];
  schemaVersion: number;
  canvas: CanvasConfig;
  origin: XY;
  defaultZoom: number;
  grid?: GridConfig;
  locationRef?: string;
  text?: {
    long?: string;
    flavor?: string;
  };
}

export interface LayerStateBase<TType extends LayerType, TData> {
  id: string;
  type: TType;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
  zIndex: number;
  data: TData;
}

export interface TextureRef {
  assetRef: string;
  sourceRect?: Bounds;
}

export interface PathPoint extends XY {
  inTangent?: XY;
  outTangent?: XY;
}

export interface PolygonRegion {
  id: string;
  name: string;
  points: XY[];
  tags: string[];
}

export interface BaseMapTilePaint {
  x: number;
  y: number;
  styleId: string | null;
}

export interface BaseMapTransitionMaskRegion {
  styleId: string;
  sourceTile: XY;
  maskKind:
    | "edge_left"
    | "edge_right"
    | "edge_top"
    | "edge_bottom"
    | "corner_top_left"
    | "corner_top_right"
    | "corner_bottom_left"
    | "corner_bottom_right";
  featherWidth: number;
  points: XY[];
}

export interface BaseMapTransitionMaskTile extends XY {
  boundarySignature: string;
  regions: BaseMapTransitionMaskRegion[];
}

export interface BaseMapLayerData {
  mode: "tile_grid";
  tiles: BaseMapTilePaint[];
  transitionMasks: BaseMapTransitionMaskTile[];
}

export interface HeightSample {
  x: number;
  y: number;
  value: number;
}

export interface HeightLayerData {
  samples: HeightSample[];
}

export interface CollisionRegion extends PolygonRegion {
  rule: "blocked" | "walkable" | "one_way" | "hazard";
}

export interface CollisionLayerData {
  regions: CollisionRegion[];
}

export interface GameplayRegion extends PolygonRegion {
  gameplayType: "battle_zone" | "spawn_zone" | "trigger_zone" | "script_zone";
  eventRef?: string;
}

export interface GameplayLayerData {
  regions: GameplayRegion[];
}

export interface MapObjectInstance {
  id: string;
  objectType: string;
  displayName: string;
  position: XY;
  rotation: number;
  scale: XY;
  assetRef?: string;
  tags: string[];
  props: Record<string, unknown>;
}

export interface ObjectsLayerData {
  objects: MapObjectInstance[];
}

export interface RiverNode extends PathPoint {
  width: number;
}

export interface RiverLayerData {
  paths: Array<{
    id: string;
    name: string;
    points: RiverNode[];
  }>;
}

export interface WaterFxRegion extends PolygonRegion {
  effectPreset: string;
  speed: number;
}

export interface WaterFxLayerData {
  regions: WaterFxRegion[];
}

export interface FogLayerData {
  masks: Array<PolygonRegion & { density: number }>;
}

export interface LightingLayerData {
  lights: Array<{
    id: string;
    name: string;
    position: XY;
    radius: number;
    intensity: number;
    color: string;
  }>;
}

export interface WeatherLayerData {
  zones: Array<PolygonRegion & { weatherType: string; intensity: number }>;
}

export interface SoundZoneLayerData {
  zones: Array<PolygonRegion & { bus: string; loopRef?: string }>;
}

export interface CustomPluginLayerData {
  [key: string]: unknown;
}

export type CoreLayerDataMap = {
  base_map: BaseMapLayerData;
  height: HeightLayerData;
  collision: CollisionLayerData;
  gameplay: GameplayLayerData;
  objects: ObjectsLayerData;
};

export type BuiltinPluginLayerDataMap = {
  river: RiverLayerData;
  water_fx: WaterFxLayerData;
  fog: FogLayerData;
  lighting: LightingLayerData;
  weather: WeatherLayerData;
  sound_zone: SoundZoneLayerData;
};

export type CoreLayerState = {
  [K in CoreLayerType]: LayerStateBase<K, CoreLayerDataMap[K]>;
}[CoreLayerType];

export interface PluginLayerState<
  TType extends string = string,
  TData = CustomPluginLayerData,
> extends LayerStateBase<TType, TData> {
  pluginId: string;
}

export type AnyLayerState = CoreLayerState | PluginLayerState;

export interface LayerOrder {
  core: CoreLayerType[];
  plugin: string[];
}

export interface MapDocument {
  meta: MapMeta;
  coreLayers: CoreLayerState[];
  pluginLayers: PluginLayerState[];
  selection: SelectionState;
}

export interface SelectionState {
  selectedLayerId?: string;
  selectedObjectIds: string[];
  selectedRegionIds: string[];
}

export interface BaseMapTransitionUpdateResult {
  document: MapDocument;
  changedTiles: XY[];
}

export const CORE_LAYER_ORDER: CoreLayerType[] = [
  "base_map",
  "height",
  "collision",
  "gameplay",
  "objects",
];

export function createBaseMapTiles(
  width: number,
  height: number,
  styleId: string | null = null,
): BaseMapTilePaint[] {
  const tiles: BaseMapTilePaint[] = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      tiles.push({ x, y, styleId });
    }
  }
  return tiles;
}

export function createDefaultCoreLayers(canvas: Size): CoreLayerState[] {
  return [
    {
      id: "base_map",
      type: "base_map",
      name: "Base Map",
      visible: true,
      locked: false,
      opacity: 1,
      zIndex: 0,
      data: {
        mode: "tile_grid",
        tiles: createBaseMapTiles(canvas.width, canvas.height),
        transitionMasks: [],
      },
    },
    {
      id: "height",
      type: "height",
      name: "Height",
      visible: true,
      locked: false,
      opacity: 0.6,
      zIndex: 10,
      data: { samples: [] },
    },
    {
      id: "collision",
      type: "collision",
      name: "Collision",
      visible: true,
      locked: false,
      opacity: 0.7,
      zIndex: 20,
      data: { regions: [] },
    },
    {
      id: "gameplay",
      type: "gameplay",
      name: "Gameplay",
      visible: true,
      locked: false,
      opacity: 0.8,
      zIndex: 30,
      data: { regions: [] },
    },
    {
      id: "objects",
      type: "objects",
      name: "Objects",
      visible: true,
      locked: false,
      opacity: 1,
      zIndex: 40,
      data: { objects: [] },
    },
  ];
}

export function getBaseMapLayer(document: MapDocument): LayerStateBase<"base_map", BaseMapLayerData> {
  const layer = document.coreLayers.find((entry) => entry.type === "base_map");
  if (!layer) {
    throw new Error("MapDocument 缺少 base_map 核心层");
  }
  return layer as LayerStateBase<"base_map", BaseMapLayerData>;
}

function getBaseMapTileKey(x: number, y: number): string {
  return `${x},${y}`;
}

function createBaseMapTileLookup(tiles: BaseMapTilePaint[]): Map<string, BaseMapTilePaint> {
  return new Map(tiles.map((tile) => [getBaseMapTileKey(tile.x, tile.y), tile]));
}

function getBaseMapTileStyleId(
  tileLookup: Map<string, BaseMapTilePaint>,
  x: number,
  y: number,
): string | null {
  return tileLookup.get(getBaseMapTileKey(x, y))?.styleId ?? null;
}

function buildTileBoundarySignature(
  tileLookup: Map<string, BaseMapTilePaint>,
  x: number,
  y: number,
): string {
  const offsets = [
    { dx: 0, dy: 0, key: "c" },
    { dx: -1, dy: 0, key: "l" },
    { dx: 1, dy: 0, key: "r" },
    { dx: 0, dy: -1, key: "t" },
    { dx: 0, dy: 1, key: "b" },
    { dx: -1, dy: -1, key: "tl" },
    { dx: 1, dy: -1, key: "tr" },
    { dx: -1, dy: 1, key: "bl" },
    { dx: 1, dy: 1, key: "br" },
  ];

  return offsets.map(({ dx, dy, key }) => {
    return `${key}:${getBaseMapTileStyleId(tileLookup, x + dx, y + dy) ?? "_"}`;
  }).join("|");
}

function createLeftEdgeMaskPoints(topConnected: boolean, bottomConnected: boolean): XY[] {
  const topDepth = topConnected ? 0.4 : 0.28;
  const bottomDepth = bottomConnected ? 0.4 : 0.28;
  return [
    { x: 0, y: 0 },
    { x: 0, y: 1 },
    { x: bottomDepth, y: 1 },
    { x: 0.24, y: 0.76 },
    { x: 0.18, y: 0.5 },
    { x: topDepth, y: 0 },
  ];
}

function createRightEdgeMaskPoints(topConnected: boolean, bottomConnected: boolean): XY[] {
  const topDepth = topConnected ? 0.4 : 0.28;
  const bottomDepth = bottomConnected ? 0.4 : 0.28;
  return [
    { x: 1, y: 0 },
    { x: 1 - topDepth, y: 0 },
    { x: 0.82, y: 0.5 },
    { x: 0.76, y: 0.76 },
    { x: 1 - bottomDepth, y: 1 },
    { x: 1, y: 1 },
  ];
}

function createTopEdgeMaskPoints(leftConnected: boolean, rightConnected: boolean): XY[] {
  const leftDepth = leftConnected ? 0.4 : 0.28;
  const rightDepth = rightConnected ? 0.4 : 0.28;
  return [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: rightDepth },
    { x: 0.76, y: 0.24 },
    { x: 0.5, y: 0.18 },
    { x: leftDepth, y: 0.24 },
    { x: 0, y: leftDepth },
  ];
}

function createBottomEdgeMaskPoints(leftConnected: boolean, rightConnected: boolean): XY[] {
  const leftDepth = leftConnected ? 0.4 : 0.28;
  const rightDepth = rightConnected ? 0.4 : 0.28;
  return [
    { x: 0, y: 1 },
    { x: 0, y: 1 - leftDepth },
    { x: leftDepth, y: 0.76 },
    { x: 0.5, y: 0.82 },
    { x: 0.76, y: 0.76 },
    { x: 1, y: 1 - rightDepth },
    { x: 1, y: 1 },
  ];
}

function createTopLeftCornerMaskPoints(): XY[] {
  return [
    { x: 0, y: 0 },
    { x: 0.42, y: 0 },
    { x: 0.24, y: 0.24 },
    { x: 0, y: 0.42 },
  ];
}

function createTopRightCornerMaskPoints(): XY[] {
  return [
    { x: 1, y: 0 },
    { x: 1, y: 0.42 },
    { x: 0.76, y: 0.24 },
    { x: 0.58, y: 0 },
  ];
}

function createBottomLeftCornerMaskPoints(): XY[] {
  return [
    { x: 0, y: 1 },
    { x: 0, y: 0.58 },
    { x: 0.24, y: 0.76 },
    { x: 0.42, y: 1 },
  ];
}

function createBottomRightCornerMaskPoints(): XY[] {
  return [
    { x: 1, y: 1 },
    { x: 0.58, y: 1 },
    { x: 0.76, y: 0.76 },
    { x: 1, y: 0.58 },
  ];
}

function createTransitionMaskTile(
  tileLookup: Map<string, BaseMapTilePaint>,
  x: number,
  y: number,
): BaseMapTransitionMaskTile | null {
  const currentStyleId = getBaseMapTileStyleId(tileLookup, x, y);
  if (!currentStyleId) {
    return null;
  }

  const leftStyleId = getBaseMapTileStyleId(tileLookup, x - 1, y);
  const rightStyleId = getBaseMapTileStyleId(tileLookup, x + 1, y);
  const topStyleId = getBaseMapTileStyleId(tileLookup, x, y - 1);
  const bottomStyleId = getBaseMapTileStyleId(tileLookup, x, y + 1);
  const topLeftStyleId = getBaseMapTileStyleId(tileLookup, x - 1, y - 1);
  const topRightStyleId = getBaseMapTileStyleId(tileLookup, x + 1, y - 1);
  const bottomLeftStyleId = getBaseMapTileStyleId(tileLookup, x - 1, y + 1);
  const bottomRightStyleId = getBaseMapTileStyleId(tileLookup, x + 1, y + 1);

  const regions: BaseMapTransitionMaskRegion[] = [];

  if (leftStyleId && leftStyleId !== currentStyleId) {
    regions.push({
      styleId: leftStyleId,
      sourceTile: { x: x - 1, y },
      maskKind: "edge_left",
      featherWidth: 0.58,
      points: createLeftEdgeMaskPoints(
        topLeftStyleId === leftStyleId || topStyleId === leftStyleId,
        bottomLeftStyleId === leftStyleId || bottomStyleId === leftStyleId,
      ),
    });
  }

  if (rightStyleId && rightStyleId !== currentStyleId) {
    regions.push({
      styleId: rightStyleId,
      sourceTile: { x: x + 1, y },
      maskKind: "edge_right",
      featherWidth: 0.58,
      points: createRightEdgeMaskPoints(
        topRightStyleId === rightStyleId || topStyleId === rightStyleId,
        bottomRightStyleId === rightStyleId || bottomStyleId === rightStyleId,
      ),
    });
  }

  if (topStyleId && topStyleId !== currentStyleId) {
    regions.push({
      styleId: topStyleId,
      sourceTile: { x, y: y - 1 },
      maskKind: "edge_top",
      featherWidth: 0.58,
      points: createTopEdgeMaskPoints(
        topLeftStyleId === topStyleId || leftStyleId === topStyleId,
        topRightStyleId === topStyleId || rightStyleId === topStyleId,
      ),
    });
  }

  if (bottomStyleId && bottomStyleId !== currentStyleId) {
    regions.push({
      styleId: bottomStyleId,
      sourceTile: { x, y: y + 1 },
      maskKind: "edge_bottom",
      featherWidth: 0.58,
      points: createBottomEdgeMaskPoints(
        bottomLeftStyleId === bottomStyleId || leftStyleId === bottomStyleId,
        bottomRightStyleId === bottomStyleId || rightStyleId === bottomStyleId,
      ),
    });
  }

  if (
    topLeftStyleId &&
    topLeftStyleId !== currentStyleId &&
    leftStyleId !== currentStyleId &&
    topStyleId !== currentStyleId &&
    leftStyleId !== topLeftStyleId &&
    topStyleId !== topLeftStyleId
  ) {
    regions.push({
      styleId: topLeftStyleId,
      sourceTile: { x: x - 1, y: y - 1 },
      maskKind: "corner_top_left",
      featherWidth: 0.74,
      points: createTopLeftCornerMaskPoints(),
    });
  }

  if (
    topRightStyleId &&
    topRightStyleId !== currentStyleId &&
    rightStyleId !== currentStyleId &&
    topStyleId !== currentStyleId &&
    rightStyleId !== topRightStyleId &&
    topStyleId !== topRightStyleId
  ) {
    regions.push({
      styleId: topRightStyleId,
      sourceTile: { x: x + 1, y: y - 1 },
      maskKind: "corner_top_right",
      featherWidth: 0.74,
      points: createTopRightCornerMaskPoints(),
    });
  }

  if (
    bottomLeftStyleId &&
    bottomLeftStyleId !== currentStyleId &&
    leftStyleId !== currentStyleId &&
    bottomStyleId !== currentStyleId &&
    leftStyleId !== bottomLeftStyleId &&
    bottomStyleId !== bottomLeftStyleId
  ) {
    regions.push({
      styleId: bottomLeftStyleId,
      sourceTile: { x: x - 1, y: y + 1 },
      maskKind: "corner_bottom_left",
      featherWidth: 0.74,
      points: createBottomLeftCornerMaskPoints(),
    });
  }

  if (
    bottomRightStyleId &&
    bottomRightStyleId !== currentStyleId &&
    rightStyleId !== currentStyleId &&
    bottomStyleId !== currentStyleId &&
    rightStyleId !== bottomRightStyleId &&
    bottomStyleId !== bottomRightStyleId
  ) {
    regions.push({
      styleId: bottomRightStyleId,
      sourceTile: { x: x + 1, y: y + 1 },
      maskKind: "corner_bottom_right",
      featherWidth: 0.74,
      points: createBottomRightCornerMaskPoints(),
    });
  }

  if (regions.length === 0) {
    return null;
  }

  return {
    x,
    y,
    boundarySignature: buildTileBoundarySignature(tileLookup, x, y),
    regions,
  };
}

function areTransitionMaskTilesEqual(
  left: BaseMapTransitionMaskTile | null | undefined,
  right: BaseMapTransitionMaskTile | null | undefined,
): boolean {
  return JSON.stringify(left ?? null) === JSON.stringify(right ?? null);
}

export function rebuildBaseMapTransitionMasks(document: MapDocument): MapDocument {
  const baseMapLayer = getBaseMapLayer(document);
  const tileLookup = createBaseMapTileLookup(baseMapLayer.data.tiles);
  const nextTransitionMasks: BaseMapTransitionMaskTile[] = [];

  for (const tile of baseMapLayer.data.tiles) {
    const transitionMask = createTransitionMaskTile(tileLookup, tile.x, tile.y);
    if (transitionMask) {
      nextTransitionMasks.push(transitionMask);
    }
  }

  const coreLayers = document.coreLayers.map((layer) => {
    if (layer.type !== "base_map") {
      return layer;
    }
    return {
      ...layer,
      data: {
        ...layer.data,
        transitionMasks: nextTransitionMasks,
      },
    };
  });

  return {
    ...document,
    coreLayers,
  };
}

export function updateBaseMapTransitionMasksAround(
  document: MapDocument,
  changedTiles: XY[],
  boundaryOwnerStyleId?: string,
): BaseMapTransitionUpdateResult {
  const baseMapLayer = getBaseMapLayer(document);
  const tileLookup = createBaseMapTileLookup(baseMapLayer.data.tiles);
  const nextMaskLookup = new Map(
    baseMapLayer.data.transitionMasks.map((entry) => [getBaseMapTileKey(entry.x, entry.y), entry]),
  );
  const affectedKeys = new Set<string>();

  for (const tile of changedTiles) {
    for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
      for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
        const targetX = tile.x + offsetX;
        const targetY = tile.y + offsetY;
        if (
          targetX < 0 ||
          targetY < 0 ||
          targetX >= document.meta.canvas.width ||
          targetY >= document.meta.canvas.height
        ) {
          continue;
        }
        affectedKeys.add(getBaseMapTileKey(targetX, targetY));
      }
    }
  }

  const actuallyChangedTiles: XY[] = [];
  for (const key of affectedKeys) {
    const [rawX, rawY] = key.split(",");
    const x = Number(rawX);
    const y = Number(rawY);
    const previousMask = nextMaskLookup.get(key);
    const currentStyleId = getBaseMapTileStyleId(tileLookup, x, y);
    const nextMask = (
      !boundaryOwnerStyleId ||
      currentStyleId === boundaryOwnerStyleId
    )
      ? createTransitionMaskTile(tileLookup, x, y)
      : null;

    if (areTransitionMaskTilesEqual(previousMask, nextMask)) {
      continue;
    }

    if (nextMask) {
      nextMaskLookup.set(key, nextMask);
    } else {
      nextMaskLookup.delete(key);
    }
    actuallyChangedTiles.push({ x, y });
  }

  if (actuallyChangedTiles.length === 0) {
    return {
      document,
      changedTiles: [],
    };
  }

  const orderedTransitionMasks = Array.from(nextMaskLookup.values()).sort((left, right) => {
    if (left.y !== right.y) {
      return left.y - right.y;
    }
    return left.x - right.x;
  });
  const coreLayers = document.coreLayers.map((layer) => {
    if (layer.type !== "base_map") {
      return layer;
    }
    return {
      ...layer,
      data: {
        ...layer.data,
        transitionMasks: orderedTransitionMasks,
      },
    };
  });

  return {
    document: {
      ...document,
      coreLayers,
    },
    changedTiles: actuallyChangedTiles,
  };
}

export function paintBaseMapTile(
  document: MapDocument,
  x: number,
  y: number,
  styleId: string,
): BaseMapTransitionUpdateResult {
  let tileStyleChanged = false;
  const coreLayers = document.coreLayers.map((layer) => {
    if (layer.type !== "base_map") {
      return layer;
    }

    let found = false;
    const nextTiles = layer.data.tiles.map((tile) => {
      if (tile.x !== x || tile.y !== y) {
        return tile;
      }
      found = true;
      if (tile.styleId === styleId) {
        return tile;
      }
      tileStyleChanged = true;
      return { ...tile, styleId };
    });
    if (!found) {
      tileStyleChanged = true;
      nextTiles.push({ x, y, styleId });
    }

    return {
      ...layer,
      data: {
        ...layer.data,
        tiles: nextTiles,
      },
    };
  });

  const nextDocument: MapDocument = {
    ...document,
    coreLayers,
  };

  if (!tileStyleChanged) {
    return {
      document: nextDocument,
      changedTiles: [],
    };
  }

  const transitionUpdate = updateBaseMapTransitionMasksAround(nextDocument, [{ x, y }], styleId);
  const changedTiles = new Map<string, XY>();
  changedTiles.set(getBaseMapTileKey(x, y), { x, y });
  for (const tile of transitionUpdate.changedTiles) {
    changedTiles.set(getBaseMapTileKey(tile.x, tile.y), tile);
  }

  return {
    document: transitionUpdate.document,
    changedTiles: Array.from(changedTiles.values()),
  };
}

export function fillBaseMapTiles(
  document: MapDocument,
  width: number,
  height: number,
  styleId: string,
): MapDocument {
  const tiles = createBaseMapTiles(width, height, styleId);

  const coreLayers = document.coreLayers.map((layer) => {
    if (layer.type !== "base_map") {
      return layer;
    }

    return {
      ...layer,
      data: {
        ...layer.data,
        tiles,
        transitionMasks: [],
      },
    };
  });

  return rebuildBaseMapTransitionMasks({
    ...document,
    coreLayers,
  });
}

export function createEmptyMapDocument(
  meta: Omit<MapMeta, "schemaVersion" | "tags" | "origin" | "defaultZoom"> &
    Partial<Pick<MapMeta, "schemaVersion" | "tags" | "origin" | "defaultZoom">>,
): MapDocument {
  const normalizedMeta: MapMeta = {
    schemaVersion: 1,
    tags: [],
    origin: { x: 0, y: 0 },
    defaultZoom: 1,
    ...meta,
  };

  return {
    meta: normalizedMeta,
    coreLayers: createDefaultCoreLayers(normalizedMeta.canvas),
    pluginLayers: [],
    selection: {
      selectedObjectIds: [],
      selectedRegionIds: [],
    },
  };
}
