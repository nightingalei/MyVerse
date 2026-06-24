export interface StageNode {
  id: string;
  children?: StageNode[];
}

export const MAP_EDITOR_STAGE_TREE: StageNode = {
  id: "stage",
  children: [
    { id: "base_map_layer" },
    {
      id: "plugin_layers_container",
      children: [],
    },
    { id: "object_layer" },
    { id: "overlay_layer" },
  ],
};
