# Scene Maps Spec 格式说明

本目录存放场景地图规格文件，服务于未来的地图编辑模块。它和当前叙事场景对象 `spec/scenes/` 不同，专门用于可编辑的空间地图，例如村庄、地下城、房间组或战斗场地。

## 目录组织

支持两种组织方式：

```text
spec/scene_maps/
├── scene_map_village_square.md
└── scene_map_village_square/
    ├── map.md
    ├── layers.yaml
    ├── rooms.yaml
    ├── triggers.yaml
    └── props.yaml
```

约定：

- 单文件地图：直接使用 `scene_map_<id>.md`。
- 多文件地图：使用 `scene_map_<id>/` 目录，并以 `map.md` 作为主入口。
- 一个目录只承载一张场景地图的全部附属数据。

## 主文件 frontmatter

建议格式：

```yaml
---
id: scene_map_village_square
type: scene_map
display_name: 村口广场
tags: [town, explorable]
schema_version: 1

location_ref: loc_start_village

canvas:
  width: 4096
  height: 4096
  background_color: "#2f2a24"

grid:
  enabled: true
  cell_width: 64
  cell_height: 64

layer_manifest: layers.yaml
room_manifest: rooms.yaml
trigger_manifest: triggers.yaml
prop_manifest: props.yaml
---
```

字段建议：

- `id`：全局唯一地图 ID，建议使用 `scene_map_` 前缀。
- `type`：固定为 `scene_map`。
- `display_name`：地图展示名。
- `tags`：标签列表。
- `schema_version`：地图 schema 版本。
- `location_ref`：可选地关联到已有 `location` 对象。
- `canvas`：画布尺寸和底色。
- `grid`：编辑器网格配置。
- `layer_manifest`：图层定义文件。
- `room_manifest`：房间或区域定义文件。
- `trigger_manifest`：触发器定义文件。
- `prop_manifest`：摆件、对象、出生点等定义文件。

## 建议的附属文件

`layers.yaml`：

- 定义底图、建筑、交互、注释、参考图层的顺序和属性。

`rooms.yaml`：

- 定义房间、多边形区域、导航区、阻挡区等面状信息。

`triggers.yaml`：

- 定义交互区域、传送触发器、脚本挂点、事件锚点。

`props.yaml`：

- 定义装饰物、可交互对象、NPC 锚点、出生点等点状或精灵对象。

## 正文文本块

主文件正文仍推荐使用 Markdown 块：

```markdown
# Long

场景地图的设计说明。

# Flavor

场景地图的氛围描述。
```

如果未来要增加 `# Notes` 等文本块，需要同步扩展解析模型。
