import type { EditorPlugin, LayerDefinition } from "../../shared/plugin/types.js";
import type { WaterFxLayerData } from "../../shared/schema/map.js";

const waterFxLayerDefinition: LayerDefinition<"water_fx", WaterFxLayerData> = {
  type: "water_fx",
  displayName: "Water FX",
  defaultData: {
    regions: [],
  },
  createLayerInstance(id, name = "Water FX") {
    return {
      id,
      type: "water_fx",
      pluginId: "builtin.water_fx",
      name,
      visible: true,
      locked: false,
      opacity: 1,
      zIndex: 110,
      data: {
        regions: [],
      },
    };
  },
};

export const waterFxPlugin: EditorPlugin = {
  id: "builtin.water_fx",
  displayName: "Water FX Plugin",
  version: "0.1.0",
  layers: [waterFxLayerDefinition],
  tools: [
    {
      id: "water_fx",
      displayName: "Water FX",
      category: "plugin",
      layerTypes: ["water_fx"],
    },
  ],
};
