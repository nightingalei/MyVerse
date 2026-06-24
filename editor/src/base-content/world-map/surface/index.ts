import type { StyleCatalogGroup } from "../../../shared/schema/style-catalog.js";
import {
  materializeStyleCatalogGroup,
  parseStyleCatalogGroupYaml,
} from "../../../shared/schema/style-catalog-yaml.js";
import appleGreenGrassCatalogYaml from "./grass/apple_green_grass.yaml?raw";
import grassCatalogYaml from "./grass/grass_style_1.yaml?raw";

const surfaceImageModules = import.meta.glob("./**/*.png", {
  eager: true,
  import: "default",
}) as Record<string, string>;

function resolveSurfaceAsset(file: string): string | undefined {
  const normalizedFile = file.replace(/^\.?\//, "");
  return surfaceImageModules[`./grass/${normalizedFile}`];
}

export const surfaceCatalog: StyleCatalogGroup[] = [
  materializeStyleCatalogGroup(
    parseStyleCatalogGroupYaml(appleGreenGrassCatalogYaml),
    resolveSurfaceAsset,
  ),
  materializeStyleCatalogGroup(
    parseStyleCatalogGroupYaml(grassCatalogYaml),
    resolveSurfaceAsset,
  ),
];
