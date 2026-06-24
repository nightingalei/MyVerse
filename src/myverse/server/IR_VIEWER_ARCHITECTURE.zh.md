# IR Viewer 架构说明

本文档描述 `src/myverse/server/` 下 IR Viewer 的当前功能与架构，供后续 AI 工程任务快速读取。

## 1. 定位

IR Viewer 是 MyVerse 的本地构建结果查看器。它不读取 `spec/` 源文件，不执行 schema 校验，也不构建 IR；它只消费已经生成好的 `myverse_ir.json` 和构建后的 `assets/` 资源目录。

当前主要用途：

- 查看 IR 中的对象分组和对象数量。
- 按类型浏览 characters、items、locations、scenes、resource manifests、eras、chronicle events。
- 搜索对象 ID、展示名、类型、标签和文本。
- 以左侧轻量列表、右侧详情面板浏览对象，避免对象或资源变多后列表一次性加载大量图片。
- 在详情面板中查看角色 portrait，并支持点击图片打开原图预览。

## 2. 服务端

服务端入口：

```text
src/myverse/server/app.py
```

核心函数：

```python
create_app(json_file: Path) -> FastAPI
```

当前路由：

- `GET /`：返回 `static/index.html`。
- `GET /api/ir`：读取启动命令传入的 IR JSON 文件并返回。
- `/static/*`：挂载 `src/myverse/server/static/`。
- `/assets/*`：挂载 assets 目录，用于展示资源图片。

`/assets` 的目录查找逻辑在 `_find_assets_dir(json_file)`：

```text
json_file.parents -> Path.cwd()
```

使用默认构建产物时：

```text
build/ir_dump/myverse_ir.json
```

服务端会优先找到：

```text
build/assets/
```

因此 build 后的查看器优先使用打包进 `build/` 的资源，而不是项目根目录的 `assets/`。

## 3. 前端文件

静态前端位于：

```text
src/myverse/server/static/
```

文件职责：

- `index.html`：页面骨架，只保留 Objects View。
- `app.js`：应用入口，加载 `/api/ir`，初始化 `ObjectsViewer` 和搜索。
- `objects-viewer.js`：对象视图、主从详情布局、资源 key 解析、角色 portrait 延迟渲染、原图预览。
- `search.js`：客户端搜索。
- `styles.css`：布局、对象列表、portrait、弹层样式。

当前页面没有 Tree View。旧的 `treeContainer`、`createValueNode()`、`#tree` DOM 都已删除。

## 4. 数据流

查看器的数据流：

```text
browser
  -> GET /
  -> index.html loads static JS/CSS
  -> app.js fetches /api/ir
  -> ObjectsViewer renders a lightweight text list
  -> user selects one object
  -> detail panel renders rich fields
  -> character.visual.portrait_model
  -> resource_manifest.mappings
  -> /assets/...
```

portrait 示例链路：

```text
characters.char_alina.visual.portrait_model = portrait_female_01
resource_manifests.res_default_pack.mappings.portrait_female_01 = assets/portraits/char_alina.png
browser img.src = /assets/portraits/char_alina.png
```

## 5. 资源解析规则

`objects-viewer.js` 初始化时会收集所有 resource manifest：

```javascript
this.resourceMappings = this.collectResourceMappings();
```

解析规则：

- 如果 resource mapping 的 value 是 `http://` 或 `https://`，直接使用。
- 如果 value 以 `/` 开头，直接使用。
- 否则在前面补 `/`，例如 `assets/portraits/char_alina.png` 变为 `/assets/portraits/char_alina.png`。

当前不会校验资源文件是否存在。缺失时浏览器会显示 broken image，或在详情中显示 resource key 缺失提示。

## 6. Objects View

`ObjectsViewer.objectTypes` 定义展示顺序：

```javascript
[
  'characters',
  'items',
  'locations',
  'scenes',
  'resource_manifests',
  'eras',
  'chronicle_events'
]
```

视图行为：

- 默认显示 All Objects 数量概览。
- 点击类型按钮显示对应类型对象列表。
- 对象列表位于左侧，只显示基础文字信息，例如展示名、ID、标签。
- 右侧是详情面板，默认显示选择提示。
- 点击左侧对象后，右侧才渲染完整详情。
- 角色 portrait 只在右侧详情面板中渲染，列表中不加载图片，避免对象或图片变多后初次渲染卡顿。
- 角色详情采用上下两层：上层左侧是较大的 2:3 立绘，右侧是 ID、类型、标签、生命周期、visual key、属性、flavor 等基础信息；下层只显示长文本 description 正文，不显示额外标题。
- 被选中的左侧对象会高亮。

## 7. 原图预览

角色 portrait 图片支持点击预览：

- 点击详情中的 portrait：打开原图预览。
- 点击遮罩、点击 Close 按钮、按 Escape：关闭预览。

实现位置：

```text
objects-viewer.js -> showImagePreview()
styles.css -> .image-preview*
```

## 8. 搜索

搜索实现：

```text
src/myverse/server/static/search.js
```

搜索范围：

- `id`
- `display_name`
- `type`
- `tags`
- `text.long`
- `text.flavor`

搜索结果点击后会切换到对应对象类型，滚动高亮目标对象，并在右侧详情面板打开该对象详情。

## 9. 构建关系

`myverse build-ir` 会输出：

```text
build/ir_dump/myverse_ir.json
build/assets/
```

查看器通常使用：

```bash
myverse serve-ir build/ir_dump/myverse_ir.json
```

这样 `/api/ir` 读取 build 中的 IR，`/assets/*` 读取 build 中的 assets，便于把构建结果作为一个整体检查。

## 10. 后续扩展建议

可能的自然演进：

- 在 validator 中检查 `Character.visual.portrait_model` 是否存在于 resource mappings。
- 在右侧详情面板中为物品 icon、地点地图资源增加类似 portrait 的按需渲染。
- 给资源缺失增加统一的 UI 状态和错误列表。
- 增加静态资源版本号或 cache busting，避免浏览器缓存旧 JS/CSS。
- 给前端增加轻量测试，至少覆盖资源 key 解析、详情选择和 portrait 按需渲染。
