# 地貌纹理自动切片工具

工具路径：`tools/terrain_texture_chunker.py`

## 用途

这个工具用于处理草地、沙地、雪地、泥地等低结构地貌纹理。

输入一张原始图片后，工具会：

- 可选先把图片缩小到指定分辨率
- 按指定 `chunk` 分辨率切片
- 对每个切片做偏移接缝混合
- 输出一组 PNG 图块
- 让输出图块更适合重复拼接使用，降低明显拼接线和马赛克感

这个工具不面向高结构图像，例如道路、建筑、强方向性花纹、带明显轮廓的图案。

## 输入

- 输入图片
  - 支持 `jpg`、`png` 以及 Pillow 可读取的其他格式
- 切片分辨率
  - 通过 `--chunk-size` 指定
  - 当前版本为正方形切片

## 输出

- 输出目录中的一组 `png` 文件
- 输出数量等于：

```text
(原图宽度 / chunk-size) * (原图高度 / chunk-size)
```

例如：

- 输入 `2048x2048`
- `--chunk-size 512`
- 输出数量为 `4 * 4 = 16`

输出文件命名格式：

```text
{prefix}_r{row}_c{column}.png
```

默认前缀为 `tile`。

## 处理规则

工具当前采用 `seamless-tile` 处理策略：

1. 按切片尺寸从输入图中提取原始 tile
2. 将每个 tile 做一次半宽半高的 wrap 偏移
3. 在偏移后的中心纵向和横向接缝区域做渐变混合
4. 再将 tile 偏移回原始方向并输出 PNG

这样做的目标是：

- 保留每个 tile 内部的原始纹理风格
- 让每个 tile 自身更接近可重复拼接纹理
- 避免旧版“共享边缘带”策略把连续边界硬改坏

这套策略更适合低结构、随机感较强的地表纹理。它的重点是让每张输出 tile 自身更适合重复平铺，而不是保留原图切块后的原始邻接关系。

## 使用方式

先安装工具依赖：

```bash
pip install .[tools]
```

执行示例：

```bash
python3 tools/terrain_texture_chunker.py assets/source/grass_2k.jpg output/grass_tiles --chunk-size 512
```

带可选参数的示例：

```bash
python3 tools/terrain_texture_chunker.py assets/source/sand.png output/sand_tiles --chunk-size 256 --blend-width 32 --seed 7 --prefix sand
```

先缩小再切片的示例：

```bash
python3 tools/terrain_texture_chunker.py assets/source/grass_4k.jpg output/grass_tiles --resize-to 2048x2048 --chunk-size 512 --prefix grass
```

## 参数

- `input`
  - 输入图片路径
- `output`
  - 输出目录
- `--chunk-size`
  - 切片尺寸
- `--blend-width`
  - 边缘混合宽度
  - 默认取 `chunk-size` 的 `12.5%`
- `--resize-to`
  - 可选，先把输入图片缩小到指定分辨率后再切片
  - 格式为 `WIDTHxHEIGHT`
  - 例如 `1024x1024`
- `--seed`
  - 控制切片起始偏移位置
- `--prefix`
  - 输出文件名前缀

## 限制

- 输入图片宽高必须能被 `chunk-size` 整除
- 如果使用 `--resize-to`，缩小后的宽高也必须能被 `chunk-size` 整除
- `--resize-to` 当前只支持缩小，不支持把图片放大到超过原始分辨率
- 当前版本只输出正方形切片
- 当前输出格式固定为 `png`
- 该工具主要用于草地、沙地、雪地、泥地等低结构纹理
- 当前输出更偏向“每张 tile 自身可重复拼接”；如果需求是“保留原图切块后的精确相邻连续性”，不应使用该工具生成最终块

## 推荐输出位置

建议输出到工程内的中间资源目录，例如：

- `output/terrain_tiles/grass/`
- `output/terrain_tiles/sand/`
- `output/terrain_tiles/snow/`

后续如果这些图块被正式纳入编辑器资源，可再整理到对应的地图资源目录中。
