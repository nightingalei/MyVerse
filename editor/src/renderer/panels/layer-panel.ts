import type {
  CoreLayerState,
  PluginLayerState,
} from "../../shared/schema/map.js";

export interface LayerPanelViewModel {
  coreLayers: CoreLayerState[];
  pluginLayers: PluginLayerState[];
  canAddLayer: boolean;
}

export function createLayerPanelViewModel(
  coreLayers: CoreLayerState[],
  pluginLayers: PluginLayerState[],
): LayerPanelViewModel {
  return {
    coreLayers,
    pluginLayers,
    canAddLayer: true,
  };
}
