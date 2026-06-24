# 图片转 PNG 工具

工具路径：`tools/topng.py`

## 用途

这个工具用于把输入图片转换为 `png` 格式。

适合：

- 把 `jpg` 转成 `png`
- 把 `webp`、`bmp`、`tiff` 等 Pillow 可读取格式统一转成 `png`
- 在输出前先缩小到指定分辨率
- 在资源整理前先统一输出格式

## 输入

- 输入文件路径
  - 支持 Pillow 可读取的图片格式
- 输出文件路径
  - 必须以 `.png` 结尾

## 输出

- 一个 `png` 文件
- 输出目录不存在时会自动创建

## 使用方式

先安装工具依赖：

```bash
pip install .[tools]
```

执行示例：

```bash
python3 tools/topng.py assets/source/grass.jpg output/grass.png
```

先缩小再转 PNG：

```bash
python3 tools/topng.py assets/source/grass.jpg output/grass.png --resize-to 1024x1024
```

## 参数

- `input`
  - 输入文件路径
- `output`
  - 输出 PNG 文件路径
- `--resize-to`
  - 可选，先将输入图缩小到指定分辨率后再输出 PNG
  - 格式为 `WIDTHxHEIGHT`

## 处理规则

- 工具会自动读取输入图片
- 如果提供 `--resize-to`，会先将图片缩小到指定分辨率
- 根据图片模式自动转换为适合 PNG 保存的模式
- 最终输出为标准 PNG 文件

## 限制

- 输出路径必须使用 `.png` 扩展名
- 输入文件必须是 Pillow 可读取的图片格式
- `--resize-to` 当前只支持缩小，不支持放大到超过原图分辨率
