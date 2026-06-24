# MyVerse Map Editor Skeleton

本目录是地图编辑器的代码骨架，按 `main / preload / renderer / shared / plugins` 分层组织。

## 启动方式

```bash
cd editor
npm install
npm run dev
```

构建命令：

```bash
npm run build
```

## 目录

```text
editor/
├── package.json
├── tsconfig.json
└── src/
    ├── main/
    ├── plugins/
    ├── preload/
    ├── renderer/
    │   ├── app/
    │   ├── core/
    │   ├── panels/
    │   ├── pixi/
    │   └── tools/
    └── shared/
        ├── bridge/
        ├── commands/
        ├── plugin/
        └── schema/
```

## 当前落地点

- `src/shared/schema/map.ts`：核心地图文档与图层类型定义
- `src/shared/plugin/types.ts`：插件协议、工具协议、Inspector 协议
- `src/shared/plugin/registry.ts`：插件注册表骨架
- `src/shared/bridge/types.ts`：编辑器与 MyVerse 后端桥接接口
- `src/renderer/`：编辑器前端骨架入口
- `src/plugins/`：内建插件示例

## 当前状态

- 已有 `Electron + Vite` 启动骨架
- 已有主进程与 preload 最小入口
- 已有 renderer 占位 UI
- 还没有接入真实 PixiJS 实例
- 还没有接入真实 MyVerse Bridge 文件读写

## 地图 Tile 坐标

- `base_map` 使用 `tile_grid` 模式时，会为整张地图的每一个 tile 生成一条显式坐标记录
- 坐标原点固定在左上角，左上第一个 tile 为 `(0, 0)`
- 向右递增 `x`，向下递增 `y`
- 即使某个 tile 暂时没有地表样式，也会保留该 tile 的 `x/y` 坐标
- 新建地图时，坐标网格会按 `canvas.width * canvas.height` 自动初始化

## 地貌边界混合

- `base_map` 额外维护一份 `transitionMasks` 数据，用于记录不同地貌样式之间的过渡 mask
- mask 按 tile 坐标记录，每条记录至少包含目标 tile 的 `x/y`、边界签名，以及若干过渡 region
- 每个 region 记录要叠加的样式 `styleId`、来源 tile 坐标 `sourceTile`、mask 方向 `maskKind`、羽化宽度 `featherWidth`，以及当前 tile 局部坐标系中的 mask 多边形点集
- `maskKind` 需要区分左、右、上、下边界，以及四个角落方向，不能复用同一方向的 mask
- 当同一种邻接样式同时从多个方向接触当前 tile 时，这些方向 influence 应先合并，再生成一张连续 alpha mask，避免留下中心硬方块或 L 形硬折角
- 渲染时采用“主样式整块绘制 + 多层过渡样式按方向距离场与低频噪声扰动生成的有机 alpha mask 叠加”的方式完成边界混合
- 最终过渡边界不应表现为规则矩形、直线或标准圆角，而应呈现柔和但不规则的自然曲线
- 过渡样式在当前 tile 内的采样应完整铺满当前 tile 后再按 mask 裁切，不能简单把邻居 tile 整体平移一格后只截取边缘残片，否则容易产生露白
- `sourceTile` 只用于选择稳定的邻接样式渲染变体，不用于把贴图在目标 tile 内再次平移；目标 tile 内的地貌与过渡都应以 tile 中心为基准完整采样
- 样式采样会按渲染变体和缩放级别缓存离屏结果，避免初始化整图和缩放时为每个 tile 重复执行旋转与贴图绘制
- 鼠标涂刷时，边界态应优先归属于当前正在刷入的样式；周围未刷入的旧样式 tile 不应因为邻接刷新而全部一起进入边界态
- 鼠标涂刷地貌时，只重算当前 tile 周围一圈受影响块的 mask；边界未变化的已有 mask 保持不变
- `视图 -> 调试覆盖层` 现在提供 `关闭 / Mask / Transition` 三个子选项，当前模式会显示勾选；其中 `Transition` 会隐藏底图、只显示经过最终裁切后的过渡层高亮，便于排查叠加与裁切问题
