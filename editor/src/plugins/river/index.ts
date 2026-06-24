import type { EditorPlugin, LayerDefinition } from "../../shared/plugin/types.js";
import type { RiverLayerData } from "../../shared/schema/map.js";

const riverLayerDefinition: LayerDefinition<"river", RiverLayerData> = {
  type: "river",
  displayName: "River",
  defaultData: {
    paths: [],
  },
  createLayerInstance(id, name = "River") {
    return {
      id,
      type: "river",
      pluginId: "builtin.river",
      name,
      visible: true,
      locked: false,
      opacity: 1,
      zIndex: 100,
      data: {
        paths: [],
      },
    };
  },
};

export const riverPlugin: EditorPlugin = {
  id: "builtin.river",
  displayName: "River Plugin",
  version: "0.1.0",
  layers: [riverLayerDefinition],
  tools: [
    {
      id: "river",
      displayName: "River",
      category: "plugin",
      layerTypes: ["river"],
    },
  ],
  toolFactories: [
    {
      layerType: "river",
      createTools() {
        return [
          {
            id: "river",
            displayName: "River",
            category: "plugin",
            layerTypes: ["river"],
          },
        ];
      },
    },
  ],
  inspectors: [
    {
      id: "river.properties",
      displayName: "River Properties",
      appliesTo: ["layer", "region"],
    },
  ],
};
