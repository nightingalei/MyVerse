# MyVerse 总架构说明

本文档面向后续 AI 工程上下文输入，用于快速理解当前 MyVerse 工程的职责边界、数据流、核心模块和扩展方式。它描述的是当前仓库实现状态，而不是长期愿景。

## 1. 项目定位

MyVerse 是一个轻量的世界设定数据管线工具。当前核心目标是把 `spec/` 目录中的世界设定源文件读取为结构化对象，经过 Pydantic schema 校验和跨对象引用校验后，生成一个统一的 JSON IR，并提供本地 Web 查看器浏览该 IR。

一句话数据流：

```text
spec/*.md / spec/*.yaml
  -> loader 读取与解析
  -> models 结构化建模
  -> validator schema 与引用校验
  -> ir_builder 聚合与索引
  -> build/ir_dump/myverse_ir.json + build/assets/
  -> FastAPI + static viewer 浏览
```

当前项目不是运行时游戏引擎，也不是内容编辑器。它更像是世界设定的编译器雏形：输入是可读的创作规格文件，输出是稳定、可消费、可检索的中间表示。

## 2. 目录结构

```text
.
├── README.md
├── pyproject.toml
├── spec/
│   ├── characters/
│   ├── chronicles/
│   ├── eras/
│   ├── items/
│   ├── locations/
│   ├── scene_maps/
│   ├── resources/
│   ├── scenes/
│   └── world_maps/
├── src/myverse/
│   ├── __init__.py
│   ├── cli.py
│   ├── ir_builder.py
│   ├── loader.py
│   ├── models.py
│   ├── validator.py
│   └── server/
│       ├── app.py
│       └── static/
│           ├── index.html
│           ├── app.js
│           ├── objects-viewer.js
│           ├── search.js
│           └── styles.css
└── build/
    └── ir_dump/
        └── myverse_ir.json
```

关键目录说明：

- `spec/`：世界设定源数据。多数类型使用 Markdown + frontmatter，资源映射使用 YAML。
- `spec/scene_maps/`：预留给地图编辑模块的场景地图规格目录。
- `spec/world_maps/`：预留给地图编辑模块的世界地图规格目录。
- `src/myverse/`：Python 包源码，负责加载、建模、校验、IR 构建、CLI 和服务端。
- `src/myverse/server/static/`：前端静态查看器，只消费 `/api/ir` 返回的 JSON。
- `build/ir_dump/`：构建产物目录，默认 IR 输出为 `myverse_ir.json`。
- `build/assets/`：构建时从项目根 `assets/` 同步而来，用于和 IR 一起发布或查看。

## 3. 输入规格层

`spec/` 下按对象类型分目录组织。`loader.SPEC_DIRS` 定义了目录名到对象类型的语义映射：

```python
{
    "characters": "character",
    "items": "item",
    "locations": "location",
    "scenes": "scene",
    "resources": "resource_manifest",
    "eras": "era",
    "chronicles": "chronicle_event",
}
```

当前加载规则：

- `characters`、`items`、`locations`、`scenes`、`eras`、`chronicles` 使用 `.md`。
- `resources` 使用 `.yaml` 或 `.yml`。
- 各 spec 子目录中的 `README.md` 是格式说明文档，会被加载器跳过。
- Markdown 文件通过 `python-frontmatter` 读取 YAML frontmatter。
- Markdown 正文中的一级标题会被解析为文本块。例如 `# Long` 和 `# Flavor` 会进入 `text.long` 与 `text.flavor`。

典型 Markdown 对象结构：

```yaml
---
id: char_alina
type: character
display_name: 阿琳娜
tags: [playable, scout]
life:
  birth:
    calendar: imperial
    year: 454
    month: 3
    precision: month
  death: null
---

# Long

长描述。

# Flavor

短风味文本。
```

注意：当前 `parse_markdown_content()` 会把一级标题名转为小写后作为 `text` 的 key，因此 `# Long` 对应 `text.long`。如果新增文本块字段，需要同步更新 `models.TextBlock`，否则 `extra="forbid"` 会导致校验失败。

## 4. 核心数据模型

所有 schema 定义在 `src/myverse/models.py`。模型基于 Pydantic v2，并普遍使用：

```python
model_config = ConfigDict(extra="forbid")
```

这意味着输入规格中出现未知字段会被视为错误。这个约束适合保持 IR 干净，但扩展字段时必须先改模型。

### 4.1 基础模型

`MyVerseBase` 是多数对象的公共基类：

- `id`：全局唯一对象 ID。
- `type`：对象类型字符串。
- `display_name`：展示名。
- `tags`：标签列表。
- `text`：可选文本块，目前支持 `long` 和 `flavor`。

### 4.2 时间模型

时间相关类型：

- `TimePoint`：具体时间点，包含 `calendar`、`year`、`month`、`day`、`precision`。
- `TimeRange`：年代范围，包含 `start_year`、`end_year`。
- `LifeSpan`：角色生命周期，包含 `birth` 和可选 `death`。

时间精度校验规则：

- `precision="year"`：必须有 `year`，不能有 `month/day`。
- `precision="month"`：必须有 `year/month`，不能有 `day`。
- `precision="day"`：必须有 `year/month/day`。

`time_sort_key()` 把 `TimePoint` 转为 `(year, month, day)` 形式，用于生命周期和事件顺序判断。

### 4.3 当前对象类型

当前支持的领域对象：

- `Character`：角色。包含生命周期、视觉资源引用、战斗属性。
- `Item`：物品。包含 `category` 和任意标量属性字典。
- `Location`：地点。包含地点级别、连接关系和可选几何资源引用。
- `Scene`：场景。绑定一个地点，并列出参与角色。
- `ResourceManifest`：资源清单。把逻辑资源 key 映射到资源路径。
- `Era`：时代。绑定一个时间范围。
- `ChronicleEvent`：编年史事件。包含时间、重要性、时代引用、角色/物品/地点/相关事件引用和后果列表。

### 4.4 资源索引关系

角色、地点、物品等领域对象不直接保存最终资产文件路径，而是保存逻辑资源 key。资源 key 再通过 `ResourceManifest.mappings` 解析为项目内的资产路径。

当前角色 portrait 的索引链路建议保持为：

```text
Character.visual.portrait_model
  -> ResourceManifest.mappings[portrait_model]
  -> assets/portraits/<character_id>.png
```

示例：

```yaml
# spec/characters/char_alina.md
visual:
  portrait_model: portrait_female_01
```

```yaml
# spec/resources/res_default_pack.yaml
mappings:
  portrait_female_01: assets/portraits/char_alina.png
```

这个设计让 spec 中的角色对象只依赖稳定的逻辑 key，而不是直接绑定文件路径。后续如果替换图片文件、改 CDN 路径、引入多资源包，只需要更新资源清单，不需要批量修改角色 spec。

建议约定：

- portrait 图片统一放在 `assets/portraits/`。
- portrait 文件名优先使用角色 ID，例如 `char_alina.png`。
- `Character.visual.portrait_model` 必须能在至少一个 `ResourceManifest.mappings` 中找到。
- `Character.visual.battle_model` 走同样机制，建议对应 `assets/battle/`。
- 当前校验器尚未检查资源 key 是否存在，资源一致性需要后续在 `validator.py` 中补充。

## 5. 地图编辑模块规划

下面这一节描述的是下一阶段要建设的地图编辑子系统基础架构。它和当前 Python IR 管线并行存在，短期内先以文档和目录约定落地，不要求当前 CLI 立即消费这些地图文件。

如果要查看地图编辑器的完整独立设计，请优先参考 [docs/map-editor-architecture.zh.md](docs/map-editor-architecture.zh.md)。

### 5.1 目标边界

地图编辑模块的首期职责分为两类：

- 世界地图编辑：用于编辑大陆、区域、路线、标记点、图层可见性等宏观地图内容。
- 场景地图编辑：用于编辑城镇、地下城、房间、互动点、碰撞区、触发区等微观地图内容。

首期先搭基础架构，不急于实现复杂编辑能力。模块要优先保证：

- 数据格式稳定，可被版本控制。
- 地图内容可拆分为多个文件，便于协作与 AI 生成。
- 渲染层和数据层解耦，避免把 PixiJS 显示对象直接当成存档格式。
- 世界地图和场景地图共用一套核心模型，但允许不同工具面板和校验规则。

### 5.2 技术栈分层

规划中的编辑器客户端使用 `Electron + TypeScript + PixiJS`，推荐按三层拆分：

```text
editor/
├── main/        # Electron main process
├── preload/     # IPC bridge
├── renderer/    # React/Vue/纯 TS UI 均可，负责编辑器界面
└── shared/      # 共享类型、schema、命令、文件协议
```

职责建议：

- `main/`：文件系统访问、窗口生命周期、最近项目、导入导出、崩溃恢复。
- `preload/`：把受控 API 暴露给渲染进程，例如 `loadMapSpec()`、`saveMapSpec()`、`watchMapFolder()`。
- `renderer/`：编辑器 UI、工具栏、图层面板、属性面板、历史记录、快捷键。
- `shared/`：地图 schema、YAML frontmatter 读写、命令定义、事件类型、版本号。

PixiJS 只承担渲染与交互画布，不负责持久化。推荐再把 `renderer/` 内部拆成：

- `core/`：地图文档状态、命令栈、选区、坐标系统、吸附规则。
- `pixi/`：PixiJS 舞台、相机、图层容器、命中测试、编辑辅助线。
- `panels/`：图层树、资源面板、属性面板、地图概览。
- `tools/`：选择、拖拽、笔刷、区域绘制、标记点放置、连线等工具。

### 5.3 spec 目录规划

为避免和当前叙事用 `spec/scenes/` 混淆，地图编辑模块单独使用两个新目录：

```text
spec/
├── world_maps/
│   ├── README.md
│   ├── world_map_<id>.md
│   └── world_map_<id>/
│       ├── map.md
│       ├── layers.yaml
│       ├── regions.yaml
│       └── markers.yaml
└── scene_maps/
    ├── README.md
    ├── scene_map_<id>.md
    └── scene_map_<id>/
        ├── map.md
        ├── layers.yaml
        ├── rooms.yaml
        ├── triggers.yaml
        └── props.yaml
```

约定如下：

- 单文件地图可以直接写成 `world_map_<id>.md` 或 `scene_map_<id>.md`。
- 多文件地图必须放入同名目录，使用 `map.md` 作为主入口。
- 一个地图目录内的附属 YAML 只服务于该地图，不跨目录共享。
- 资源文件路径仍建议通过逻辑 key 关联到 `spec/resources/` 或未来独立资源清单。

这样设计有两个好处：

- 从创作视角看，单张地图就是一个独立工作单元，便于复制、归档和 AI 批处理。
- 从程序视角看，编辑器只需要加载一个目录上下文，就能拿到地图元数据、图层、对象和局部资源配置。

### 5.4 YAML frontmatter 主文件规范

无论世界地图还是场景地图，主入口文件都保持 Markdown + YAML frontmatter 形式，以延续当前仓库内容规范。

世界地图主文件建议：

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

场景地图主文件建议：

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

建议保留 Markdown 正文作为：

- `# Long`：地图设计说明。
- `# Flavor`：地图气质说明。
- `# Notes`：后续如果要支持，需要同步扩展解析模型。

### 5.5 地图内部对象分层

地图内容不要直接混在一个巨大 YAML 中，推荐按“图层”和“内容类型”拆分。

统一图层抽象建议至少包含：

- `terrain`：底图、地形、海陆、道路。
- `structure`：建筑、房间、墙体、桥梁。
- `annotation`：地名、提示文本、视觉标注。
- `interaction`：触发器、出生点、传送点、脚本锚点。
- `reference`：仅编辑器可见的辅助线、草图、对齐参考。

每个图层条目建议具有这些基础字段：

- `id`
- `kind`
- `name`
- `visible`
- `locked`
- `z_index`
- `asset_ref`
- `opacity`

对象层推荐采用“轻文档 + 分类型清单”的方式：

- 地图主文件描述画布、默认缩放、引用哪些 manifest。
- `layers.yaml` 描述图层顺序与属性。
- `regions.yaml` / `rooms.yaml` 描述多边形、边界盒、导航区。
- `markers.yaml` / `props.yaml` 描述点状对象、装饰物、出生点。
- `triggers.yaml` 描述交互区域、事件触发条件、脚本锚点。

### 5.6 运行时数据流

编辑器内推荐采用下面这条数据流：

```text
spec/world_maps/* or spec/scene_maps/*
  -> shared/schema 解析 frontmatter + yaml manifests
  -> renderer/core 组装为 MapDocument
  -> renderer/pixi 转为可编辑舞台
  -> user edits produce commands
  -> command stack updates MapDocument
  -> serializer writes markdown + yaml back to spec
```

关键原则：

- 文件读写只在 `main` 进程完成。
- 渲染进程只操作内存中的 `MapDocument`。
- 撤销/重做基于命令对象，而不是直接快照 PixiJS 节点。
- 存档输出必须是确定性的，尽量固定 key 顺序和文件拆分方式。

### 5.7 推荐的 TypeScript 域模型

共享层建议先定义最小稳定模型：

```ts
type MapKind = "world_map" | "scene_map";

interface MapDocument {
  meta: MapMeta;
  layers: MapLayer[];
  regions?: MapRegion[];
  rooms?: MapRoom[];
  markers?: MapMarker[];
  props?: MapProp[];
  triggers?: MapTrigger[];
}
```

其中：

- `MapMeta` 负责地图级元数据和 manifest 引用。
- `MapLayer` 负责显示顺序、锁定状态、透明度、资源绑定。
- `MapRegion` / `MapRoom` 负责面状数据。
- `MapMarker` / `MapProp` 负责点状或精灵对象。
- `MapTrigger` 负责交互和脚本挂点。

首期不要过早把所有地图元素统一成一个超大 union。先保留按类型拆分的数据结构，更利于 YAML 可读性和编辑器面板设计。

### 5.8 与现有 Python 管线的关系

地图编辑模块落地后，推荐分两阶段与当前 Python 管线整合：

1. 第一阶段：
   - 先只由 Electron 编辑器读写 `spec/world_maps/` 和 `spec/scene_maps/`。
   - Python loader 暂不消费这些目录。

2. 第二阶段：
   - 等 schema 稳定后，在 `models.py`、`loader.py`、`validator.py`、`ir_builder.py` 中增加 `world_map` 和 `scene_map`。
   - 让地图对象进入统一 IR，供查看器或运行时消费。

这样可以避免在编辑器方案还未稳定时，就把临时字段固化进现有 IR。

## 6. 加载层

加载逻辑位于 `src/myverse/loader.py`。

主要函数：

- `collect_spec_files(spec_root)`：按照 `SPEC_DIRS` 中的目录顺序收集可加载文件。
- `load_spec_file(path)`：根据后缀分派到 Markdown 或 YAML 加载器。
- `load_md_file(path)`：读取 frontmatter，并把 Markdown 正文解析为 `text`。
- `load_yaml_file(path)`：读取 YAML 对象。
- `parse_markdown_content(content)`：从 Markdown 一级标题中抽取文本块。

加载层只负责把文件变成普通 `dict`，不做领域 schema 校验，也不做对象引用校验。

当前一个细节：`SPEC_DIRS` 的 value 暂时没有被 `collect_spec_files()` 用来推断类型，实际对象类型仍以文件内 `type` 字段为准。

## 7. 校验层

校验逻辑位于 `src/myverse/validator.py`，入口是 `validate_spec(spec_root)`。

校验分两步：

1. 单文件 schema 校验。
   - 加载源文件为 dict。
   - 读取 `type` 字段。
   - 通过 `MODEL_BY_TYPE` 找到对应 Pydantic 模型。
   - 调用 `model_validate()` 得到结构化对象。
   - 检查全局 `id` 是否重复。

2. 跨对象引用校验。
   - `Location.connections` 必须指向已存在对象。
   - `Scene.location_ref` 必须存在，且目标必须是 `Location`。
   - `Scene.participants[].character_ref` 必须存在，且目标必须是 `Character`。
   - `ChronicleEvent.era_ref` 必须存在，且目标必须是 `Era`。
   - `ChronicleEvent.character_refs` 必须指向 `Character`。
   - `ChronicleEvent.item_refs` 必须指向 `Item`。
   - `ChronicleEvent.location_refs` 必须指向 `Location`。
   - `ChronicleEvent.related_event_refs` 必须指向 `ChronicleEvent`。

校验输出是 `ValidationResult`：

- `errors`：阻止构建 IR 的错误。
- `warnings`：不阻止构建的警告。
- `objects`：通过 schema 校验的对象字典，key 为对象 ID。

当前 warning 主要用于事件时间与角色生卒时间的关系：

- 事件早于角色出生。
- 事件晚于角色死亡。

## 8. IR 构建层

IR 构建逻辑位于 `src/myverse/ir_builder.py`。

入口：

- `build_ir(spec_root)`：返回内存中的 IR dict。
- `write_ir(spec_root, output_path)`：把 IR 写入 JSON 文件。
- `write_build(spec_root, output_path)`：写出 IR，并把项目 `assets/` 复制到 build 目录下。

构建前会先调用 `validate_spec()`。如果存在 errors，会抛出 `ValueError("Cannot build IR: validation failed")`。

当前 IR 顶层结构：

```json
{
  "format": "myverse_ir",
  "version": "0.1",
  "objects": {
    "characters": {},
    "items": {},
    "locations": {},
    "scenes": {},
    "resource_manifests": {},
    "eras": {},
    "chronicle_events": {}
  },
  "chronicle_index": {
    "by_character": {},
    "by_item": {},
    "by_location": {},
    "by_era": {}
  },
  "life_index": {},
  "timeline_entries": []
}
```

IR 构建做了三类工作：

- 按对象类型分组写入 `objects`。
- 为 `ChronicleEvent` 构建反向索引 `chronicle_index`。
- 为角色出生/死亡和编年史事件生成统一 `timeline_entries`。

`timeline_entries` 目前只收集条目，不做排序。如果后续消费者依赖时间顺序，建议在 `ir_builder` 中统一排序，避免多个消费端重复实现排序逻辑。

## 9. CLI 层

CLI 定义在 `src/myverse/cli.py`，通过 `pyproject.toml` 暴露为命令：

```bash
myverse
```

当前命令：

```bash
myverse validate --spec-root spec
myverse build-ir --spec-root spec --output build/ir_dump/myverse_ir.json
myverse serve-ir build/ir_dump/myverse_ir.json --host 127.0.0.1 --port 8000
```

职责说明：

- `validate`：只做校验，打印错误、警告和对象数量。
- `build-ir`：先校验，再写出 IR JSON，并把项目根 `assets/` 同步到 `build/assets/`。
- `serve-ir`：读取已存在的 IR JSON，启动本地 FastAPI 查看服务。

CLI 是当前项目的主要用户入口。后续新增 pipeline 功能时，优先考虑通过 CLI 暴露。

## 10. Web 查看器

服务端入口在 `src/myverse/server/app.py`，前端静态文件在 `src/myverse/server/static/`。

服务端职责很薄：

- `GET /`：返回 `index.html`。
- `GET /api/ir`：读取命令行传入的 IR JSON 文件并返回。
- `/static/*`：提供 JS/CSS 静态资源。
- `/assets/*`：提供项目 `assets/` 下的图片等资源文件，用于展示 `ResourceManifest.mappings` 解析出的资源。

前端职责：

- `app.js`：应用入口，加载 `/api/ir` 并渲染对象视图。
- `objects-viewer.js`：按对象类型展示 IR 对象，提供对象数量概览和详情展开；对角色对象会读取 `visual.portrait_model`，通过资源清单映射为图片路径并展示 portrait。
- `search.js`：基于 ID、展示名、类型、标签和文本做前端搜索。
- `styles.css`：页面样式。

查看器只消费 IR 和 `assets/` 资源，不知道 `spec/` 源文件，也不参与校验。服务端会优先从 IR 文件所在 build 目录向上查找 `assets/`，因此使用 `build/ir_dump/myverse_ir.json` 时会优先使用 `build/assets/`。它适合做构建结果检查，不适合承担业务规则。

## 11. 依赖与运行环境

项目要求 Python `>=3.11`。

核心依赖：

- `pydantic`：schema 定义和校验。
- `pyyaml`：YAML 资源清单读取。
- `python-frontmatter`：Markdown frontmatter 读取。
- `typer`：CLI。
- `fastapi`：本地查看服务。
- `uvicorn`：ASGI server。

安装方式：

```bash
python -m venv .venv
source .venv/bin/activate
pip install -e .
```

常用验证命令：

```bash
myverse validate spec
myverse build-ir spec --output build/ir_dump/myverse_ir.json
myverse serve-ir build/ir_dump/myverse_ir.json
```

也可以直接用模块路径运行已安装的 console script，具体取决于当前虚拟环境是否激活。

## 12. 扩展新对象类型的推荐步骤

如果要新增一种对象类型，例如 `Faction`，建议按以下顺序修改：

1. 在 `models.py` 中新增 Pydantic 模型。
2. 在 `validator.py` 的 `MODEL_BY_TYPE` 中注册新类型。
3. 在 `loader.py` 的 `SPEC_DIRS` 中增加目录到类型的映射。
4. 在 `ir_builder.py` 的 `grouped` 顶层对象分组中增加复数字段，例如 `factions`。
5. 在 `ir_builder.py` 的 `match payload["type"]` 中写入新分组。
6. 如果新对象有跨对象引用，在 `_validate_references()` 中新增引用校验。
7. 如果前端需要按类型展示，在 `objects-viewer.js` 的 `objectTypes` 中增加新 IR 分组名。
8. 增加对应 `spec/<new_dir>/` 样例文件，并运行 `myverse validate` 与 `myverse build-ir`。

注意对象类型字符串和 IR 分组名目前不是自动推导关系。例如 `chronicle_event` 对应 `chronicle_events`，`resource_manifest` 对应 `resource_manifests`。新增类型时要显式处理。

## 13. 扩展字段的推荐步骤

如果只是给已有对象增加字段：

1. 先改 `models.py` 中对应 Pydantic 模型。
2. 如果字段是引用，补充 `validator.py` 的跨对象校验。
3. 如果字段需要生成索引或派生数据，补充 `ir_builder.py`。
4. 如果字段应在查看器中重点展示，补充 `objects-viewer.js`。
5. 更新或新增 `spec/` 样例。

由于模型使用 `extra="forbid"`，只改 spec 不改模型会导致校验失败。

## 14. 当前架构边界与注意事项

当前实现中值得后续 AI 特别注意的点：

- `loader.py` 只按固定目录和文件后缀收集文件，不递归子目录。
- `spec/world_maps/` 和 `spec/scene_maps/` 目前只是规划目录，还未接入现有 Python loader。
- 非 `resources` 子目录中的 `README.md` 会被跳过，用于存放当前目录的 spec 格式说明。
- Markdown 正文只解析一级标题；二级标题不会形成结构化字段。
- `TextBlock` 只允许 `long` 和 `flavor`，新增 `# Notes` 等正文块会触发 schema 错误。
- `Location.connections` 只检查目标 ID 存在，不检查目标是否一定为 `Location`。
- `ChronicleEvent.timeline_ref` 目前只是字段，没有跨对象校验，因为当前没有 timeline 模型。
- `ResourceManifest.mappings` 只是逻辑 key 到路径的映射，不检查文件是否真实存在，也不检查 `Character.visual.*` 是否能解析到资源。
- IR 中的 `timeline_entries` 当前未排序。
- 前端搜索是纯客户端简单字符串包含匹配，不是全文索引。
- `build/ir_dump/myverse_ir.json` 和 `build/assets/` 是生成产物，通常应由 `myverse build-ir` 重新生成。

## 15. 后续 AI 接手时的建议上下文

给后续 AI 输入任务时，建议至少附带或引用以下文件：

- `docs/architecture.zh.md`：总架构说明。
- `src/myverse/models.py`：schema 真相源。
- `src/myverse/validator.py`：业务约束和引用校验真相源。
- `src/myverse/ir_builder.py`：IR 输出结构真相源。
- `src/myverse/loader.py`：源文件格式和解析规则。
- 一到两个 `spec/` 样例文件：帮助理解创作侧格式。

如果任务涉及 Web 查看器，再额外附带：

- `src/myverse/server/app.py`
- `src/myverse/server/static/app.js`
- `src/myverse/server/static/objects-viewer.js`
- `src/myverse/server/static/search.js`
- `src/myverse/server/static/styles.css`

## 16. 推荐演进方向

当前工程已经有清晰的编译管线。后续比较自然的演进方向包括：

- 为 IR 增加 JSON Schema 或版本迁移机制。
- 对 `timeline_entries` 做统一排序和格式化。
- 增加更多反向索引，例如 scene by character、location graph 等。
- 为地图编辑模块补充 TypeScript schema、frontmatter 序列化器和 Electron 文件桥。
- 给资源路径增加存在性检查或资源包解析。
- 为校验器增加测试，覆盖 schema 错误、重复 ID、缺失引用和时间 warning。
- 让 Markdown 正文解析更明确，例如只接受白名单标题，或支持嵌套结构。
- 增加 `spec` 模板或初始化命令，降低新增世界对象的成本。

总体原则：`spec/` 保持创作者友好，`models.py` 保持严格，`validator.py` 负责业务一致性，`ir_builder.py` 负责面向消费端的稳定输出，Web 查看器只做展示和调试。
