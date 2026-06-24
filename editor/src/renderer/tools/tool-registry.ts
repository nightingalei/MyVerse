import type { ToolDefinition } from "../../shared/plugin/types.js";

export const BUILTIN_TOOLS: ToolDefinition[] = [
  { id: "select", displayName: "选择", category: "basic" },
  { id: "move", displayName: "移动", category: "basic" },
  { id: "terrain", displayName: "地形", category: "core", layerTypes: ["base_map"] },
  { id: "height", displayName: "高度", category: "core", layerTypes: ["height"] },
  {
    id: "collision",
    displayName: "阻挡",
    category: "core",
    layerTypes: ["collision"],
  },
  { id: "object", displayName: "对象", category: "core", layerTypes: ["objects"] },
];

export function collectToolDefinitions(pluginTools: ToolDefinition[]): ToolDefinition[] {
  return [...BUILTIN_TOOLS, ...pluginTools];
}
