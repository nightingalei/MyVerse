# World Map Base Content

这个目录存放世界地图默认资源。

推荐继续按资源类型拆分，例如：

- `surface/`
- `objects/`
- `effects/`

当前编辑器默认加载世界地图资源上下文，因此世界地图通用资源应优先进入这里。

资源描述格式约定：

- PNG、JPG 等实际素材文件与资源描述文件放在同一资源族目录下
- 资源描述文件统一使用 YAML
- TypeScript 只负责读取 YAML 和组装运行时数据，不再手写资源条目
- 同一个 YAML 样式条目可以关联多张 PNG，作为同一资源样式的多个渲染变体
- 样式选择界面默认使用该条目的第一张 PNG 作为缩略图

例如草地资源可以组织为：

```text
editor/src/base-content/world-map/surface/grass/
├─ grass_style_1.yaml
├─ grass_style_1_r00_c00.png
├─ grass_style_1_r00_c01.png
└─ ...
```
