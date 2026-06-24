import type { EditorPlugin, LayerDefinition } from "../../shared/plugin/types.js";
import type { FogLayerData } from "../../shared/schema/map.js";

const fogLayerDefinition: LayerDefinition<"fog", FogLayerData> = {
  type: "fog",
  displayName: "Fog",
  defaultData: {
    masks: [],
  },
  createLayerInstance(id, name = "Fog") {
    return {
      id,
      type: "fog",
      pluginId: "builtin.fog",
      name,
      visible: true,
      locked: false,
      opacity: 1,
      zIndex: 120,
      data: {
        masks: [],
      },
    };
  },
};

export const fogPlugin: EditorPlugin = {
  id: "builtin.fog",
  displayName: "Fog Plugin",
  version: "0.1.0",
  layers: [fogLayerDefinition],
  tools: [
    {
      id: "fog",
      displayName: "Fog",
      category: "plugin",
      layerTypes: ["fog"],
    },
  ],
};
