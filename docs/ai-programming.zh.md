# MyVerse AI 编程约定

本文档用于约束 AI 在 MyVerse 工程中的文档编写与代码协作行为。

## 1. 路径书写规则

文档中的路径一律使用“以工程目录为 root 的相对路径”，不要写绝对路径。

正确示例：

- `docs/architecture.zh.md`
- `docs/map-editor-architecture.zh.md`
- `spec/world_maps/README.md`
- `src/myverse/loader.py`

错误示例：

- `/absolute/path/to/project/docs/architecture.zh.md`
- `/absolute/path/to/project/spec/world_maps/README.md`

## 2. 适用范围

这条规则适用于：

- Markdown 文档正文
- Markdown 链接
- 设计文档中的目录树
- AI 输出的实现说明
- AI 输出的修改说明

## 3. 为什么要这样做

使用工程根目录相对路径的原因：

- 避免把个人本机目录泄露进仓库。
- 保证不同开发机器、不同用户名、不同操作系统下路径表达一致。
- 让文档在仓库、IDE、代码评审和版本控制环境中都更稳定。
- 让 AI 输出可直接复用，而不依赖当前会话机器路径。

## 4. AI 输出要求

AI 在引用文件时应遵循以下要求：

1. 优先写工程根目录相对路径。
2. 不要在文档中写本机绝对路径。
3. 当需要展示多个文件时，统一使用同一种相对路径风格。
4. 新增文档、架构说明、规范说明时，默认使用工程根目录相对路径。

## 5. 执行规则

后续 AI 在修改 MyVerse 仓库时，应默认遵守以下规则：

- 文档路径使用工程根目录相对路径。
- 文档链接使用工程根目录相对路径。
- 如发现已有绝对路径，应在修改相关文档时顺手修正。

## 6. 当前约定结论

在 MyVerse 仓库中：

- 写 `docs/architecture.zh.md`
- 不写 `/absolute/path/to/project/docs/architecture.zh.md`

这是默认规则，除非未来仓库明确另行规定。
