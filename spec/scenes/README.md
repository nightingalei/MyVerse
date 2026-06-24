# Scenes Spec 格式说明

本目录存放场景对象，每个场景使用一个 Markdown 文件。文件由 YAML frontmatter 和正文文本块组成。

## 文件命名

建议使用：

```text
scene_<name>.md
```

例如：

```text
scene_village_gate.md
```

## 必填字段

```yaml
id: scene_example
type: scene
display_name: 示例场景
tags: [intro_scene]

location_ref: loc_start_village
```

字段说明：

- `id`：全局唯一对象 ID，建议使用 `scene_` 前缀。
- `type`：必须为 `scene`。
- `display_name`：场景展示名。
- `tags`：标签列表，可为空列表。
- `location_ref`：场景所在地点，必须引用一个 `location` 对象。

## 可选字段

```yaml
participants:
  - character_ref: char_alina
    role: protagonist
```

`participants` 用于列出场景参与角色。`character_ref` 必须引用一个 `character` 对象，`role` 是可选的角色职责说明。

## 正文文本块

```markdown
# Long

场景长描述。

# Flavor

场景风味短句。
```

当前模型只支持 `Long` 和 `Flavor`，会分别写入 `text.long` 与 `text.flavor`。
