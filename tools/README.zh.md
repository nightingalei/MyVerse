# Tools 目录

这个目录存放项目级工具脚本与对应文档。

约定：

- 工具优先使用工程根目录相对路径作为输入输出参数。
- 每个工具都应附带独立说明文档，说明用途、输入、输出、限制和示例。
- 工具脚本尽量保持可单独运行，避免与主运行时逻辑强耦合。

当前工具：

- `tools/terrain_texture_chunker.py`
  - 地貌低结构纹理自动切片与无缝混合工具
  - 文档：`tools/terrain_texture_chunker.zh.md`

- `tools/topng.py`
  - 图片转 PNG 工具
  - 文档：`tools/topng.zh.md`
