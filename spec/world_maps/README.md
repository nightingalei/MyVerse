# World Maps Spec 格式说明

本目录存放世界地图规格文件，服务于未来的地图编辑模块。它和当前叙事场景 `spec/scenes/` 不同，专门用于宏观地图，例如大陆、区域、航线和地标。

## 目录组织

支持两种组织方式：

```text
spec/world_maps/
├── world_map_elyndor.md
└── world_map_elyndor/
    ├── map.md
    ├── layers.yaml
    ├── regions.yaml
    └── markers.yaml
```

约定：

- 单文件地图：直接使用 `world_map_<id>.md`。
- 多文件地图：使用 `world_map_<id>/` 目录，并以 `map.md` 作为主入口。
- 一个目录只承载一张地图的全部附属数据。

## 主文件 frontmatter

建议格式：

```yaml
---
id: world_map_elyndor
type: world_map
display_name: 艾琳多大陆图
tags: [continent, travel]
schema_version: 1

canvas:
  width: 8192
  height: 4096
  background_color: "#d8c6a1"

origin:
  x: 0
  y: 0

default_zoom: 0.35
layer_manifest: layers.yaml
region_manifest: regions.yaml
marker_manifest: markers.yaml
---
```

字段建议：

- `id`：全局唯一地图 ID，建议使用 `world_map_` 前缀。
- `type`：固定为 `world_map`。
- `display_name`：地图展示名。
- `tags`：标签列表。
- `schema_version`：地图 schema 版本。
- `canvas`：画布尺寸和底色。
- `origin`：逻辑坐标原点。
- `default_zoom`：编辑器默认缩放值。
- `layer_manifest`：图层定义文件。
- `region_manifest`：区域定义文件。
- `marker_manifest`：标记点定义文件。

## Tile 坐标约定

如果地图采用 tile 网格进行底图编辑，坐标规则如下：

- 坐标原点在左上角
- 左上角第一个 tile 的坐标为 `(0, 0)`
- `x` 沿水平方向向右递增
- `y` 沿垂直方向向下递增
- 地图中的每一个 tile 都应有一组显式的 `x/y` 坐标，不依赖是否已经绘制样式

## 地貌过渡 Mask 约定

如果地图支持多地貌边界混合，建议为 `base_map` 额外记录坐标化的 transition mask 数据：

- mask 记录必须绑定到具体 tile 坐标
- 每个 mask tile 记录其自身 `x/y`，以及用于判定边界是否变化的 `boundarySignature`
- 每个 mask tile 下可以包含多个 region，用于表达多层样式叠加
- 每个 region 应至少记录目标样式 `styleId`、来源 tile 坐标 `sourceTile`、mask 方向 `maskKind`、羽化宽度 `featherWidth`，以及当前 tile 局部坐标中的 mask 点集
- `maskKind` 应能区分左右上下边界与四个角落方向，以便按实际边界方向生成 mask
- `featherWidth` 用于定义 mask 的渐变宽度，支持更柔和的样式过渡
- 当同一种邻接样式从多个方向共同影响当前 tile 时，这些方向 influence 应合并为一张连续 mask，而不是彼此独立裁切
- 最终渲染建议基于方向距离场叠加低频噪声扰动生成 alpha mask，使过渡边界呈现不规则自然曲线，而不是规则矩形边界
- 过渡样式在目标 tile 内应按目标 tile 坐标完整采样，再结合 mask 裁切；不建议直接把相邻 tile 的整块采样结果平移后只截取残片
- `sourceTile` 用于选择邻接样式的稳定 render variant，不用于把贴图在目标 tile 内再次平移；过渡层在目标 tile 内仍应完整铺开后再按 mask 裁切
- 当用户通过涂刷引入一种新样式时，边界态应优先附着在当前刷入样式一侧，而不是让周围所有旧样式 tile 同时变成边界 tile
- 当地貌边界未变化时，已有 mask 应保持稳定，不必重新生成
- 当用户修改某个 tile 的地貌样式时，只需要刷新该 tile 周围受边界影响的局部 mask
- 编辑器调试覆盖层建议至少支持 `mask` 和 `transition` 两种视图，分别定位 mask 生成问题与最终过渡叠加问题

## 建议的附属文件

`layers.yaml`：

- 定义图层顺序、显隐、锁定、透明度和底图资源引用。

`regions.yaml`：

- 定义大陆、区域、海域、道路带、多边形边界等面状信息。

`markers.yaml`：

- 定义城市、传送点、地标、注释锚点等点状信息。

## 正文文本块

主文件正文仍推荐使用 Markdown 块：

```markdown
# Long

世界地图的设计说明。

# Flavor

世界地图的视觉气质说明。
```

如果未来要增加 `# Notes` 等文本块，需要同步扩展解析模型。
