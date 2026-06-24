export class PluginRegistry {
    plugins = [];
    layerTypes = new Map();
    register(plugin) {
        this.plugins.push(plugin);
        for (const layer of plugin.layers ?? []) {
            this.layerTypes.set(layer.type, layer);
        }
    }
    snapshot() {
        const tools = this.plugins.flatMap((plugin) => plugin.tools ?? []);
        return {
            plugins: [...this.plugins],
            layerTypes: Object.fromEntries(this.layerTypes.entries()),
            tools,
        };
    }
}
//# sourceMappingURL=registry.js.map