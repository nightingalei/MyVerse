import type { EditorPlugin, LayerDefinition, PluginRegistrySnapshot } from "./types.js";

export class PluginRegistry {
  private readonly plugins: EditorPlugin[] = [];
  private readonly layerTypes = new Map<string, LayerDefinition<string, unknown>>();

  register(plugin: EditorPlugin): void {
    this.plugins.push(plugin);

    for (const layer of plugin.layers ?? []) {
      this.layerTypes.set(layer.type, layer);
    }
  }

  snapshot(): PluginRegistrySnapshot {
    const tools = this.plugins.flatMap((plugin) => plugin.tools ?? []);

    return {
      plugins: [...this.plugins],
      layerTypes: Object.fromEntries(this.layerTypes.entries()),
      tools,
    };
  }
}
