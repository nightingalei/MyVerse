# Locations Spec 格式说明

本目录存放地点对象，每个地点使用一个 Markdown 文件。文件由 YAML frontmatter 和正文文本块组成。

## 文件命名

建议使用：

```text
loc_<name>.md
```

例如：

```text
loc_start_village.md
```

## 必填字段

```yaml
id: loc_example
type: location
display_name: 示例地点
tags: [village]

kind: region
```

字段说明：

- `id`：全局唯一对象 ID，建议使用 `loc_` 前缀。
- `type`：必须为 `location`。
- `display_name`：地点展示名。
- `tags`：标签列表，可为空列表。
- `kind`：地点层级，必须是 `world`、`region`、`scene`、`room` 之一。

## 可选字段

```yaml
connections:
  - loc_other_place
geometry_ref: world/start_village.geojson
```

字段说明：

- `connections`：连接到的对象 ID 列表。当前校验只要求 ID 存在。
- `geometry_ref`：几何或地图资源引用，可为 `null` 或省略。

## 正文文本块

```markdown
# Long

地点长描述。

# Flavor

地点风味短句。
```

当前模型只支持 `Long` 和 `Flavor`，会分别写入 `text.long` 与 `text.flavor`。
