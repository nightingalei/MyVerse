# Items Spec 格式说明

本目录存放物品对象，每个物品使用一个 Markdown 文件。文件由 YAML frontmatter 和正文文本块组成。

## 文件命名

建议使用：

```text
item_<name>.md
```

例如：

```text
item_iron_sword.md
```

## 必填字段

```yaml
id: item_example
type: item
display_name: 示例物品
tags: [weapon, common]

category: weapon
```

字段说明：

- `id`：全局唯一对象 ID，建议使用 `item_` 前缀。
- `type`：必须为 `item`。
- `display_name`：物品展示名。
- `tags`：标签列表，可为空列表。
- `category`：物品分类，例如 `weapon`、`armor`、`consumable`。

## 可选字段

```yaml
properties:
  attack_bonus: 5
  stackable: false
```

`properties` 是属性字典，value 当前支持字符串、整数、浮点数和布尔值。

## 正文文本块

```markdown
# Long

物品长描述。

# Flavor

物品风味短句。
```

当前模型只支持 `Long` 和 `Flavor`，会分别写入 `text.long` 与 `text.flavor`。
