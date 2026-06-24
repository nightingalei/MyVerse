import type {
  AnyLayerState,
  Bounds,
  BuiltinPluginLayerType,
  CustomPluginLayerData,
  LayerType,
  MapDocument,
  PluginLayerState,
} from "../schema/map.js";
import type { EditorCommand } from "../commands/types.js";

export type ToolCategory = "basic" | "core" | "plugin";

export type ToolId =
  | "select"
  | "move"
  | "terrain"
  | "height"
  | "collision"
  | "object"
  | (string & {});

export interface ToolDefinition {
  id: ToolId;
  displayName: string;
  category: ToolCategory;
  layerTypes?: LayerType[];
}

export interface InspectorSectionDefinition {
  id: string;
  displayName: string;
  appliesTo: Array<"document" | "layer" | "object" | "region">;
}

export interface RendererContext {
  document: MapDocument;
  viewport: Bounds;
}

export interface PluginLayerRenderer<TData = unknown> {
  mount(context: RendererContext): void;
  update(context: RendererContext, layer: PluginLayerState<string, TData>): void;
  unmount(): void;
}

export interface LayerDefinition<
  TType extends LayerType = BuiltinPluginLayerType,
  TData = unknown,
> {
  type: TType;
  displayName: string;
  defaultData: TData;
  createLayerInstance(id: string, name?: string): PluginLayerState<TType, TData>;
}

export interface PluginToolFactory {
  layerType: string;
  createTools(): ToolDefinition[];
}

export interface SchemaMigration {
  fromVersion: number;
  toVersion: number;
  migrate(document: MapDocument): MapDocument;
}

export interface PluginExecutionContext {
  dispatch(command: EditorCommand): void;
  getDocument(): MapDocument;
}

export interface EditorPlugin {
  id: string;
  displayName: string;
  version: string;
  layers?: Array<LayerDefinition<string, unknown>>;
  tools?: ToolDefinition[];
  toolFactories?: PluginToolFactory[];
  inspectors?: InspectorSectionDefinition[];
  renderers?: Array<{
    layerType: string;
    renderer: PluginLayerRenderer;
  }>;
  migrations?: SchemaMigration[];
}

export interface PluginRegistrySnapshot {
  plugins: EditorPlugin[];
  layerTypes: Record<string, LayerDefinition<string, unknown>>;
  tools: ToolDefinition[];
}

export function isPluginLayer(layer: AnyLayerState): layer is PluginLayerState {
  return "pluginId" in layer;
}
