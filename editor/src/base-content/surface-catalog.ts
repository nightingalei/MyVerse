import type { MapKind } from "../shared/schema/map.js";
import type { StyleCatalogGroup } from "../shared/schema/style-catalog.js";
import { surfaceCatalog as sceneMapSurfaceCatalog } from "./scene-map/surface/index.js";
import { surfaceCatalog as worldMapSurfaceCatalog } from "./world-map/surface/index.js";

const SURFACE_CATALOGS: Record<MapKind, StyleCatalogGroup[]> = {
  world_map: worldMapSurfaceCatalog,
  scene_map: sceneMapSurfaceCatalog,
};

export function getSurfaceCatalogForMapKind(kind: MapKind): StyleCatalogGroup[] {
  return SURFACE_CATALOGS[kind];
}
