# Eras Spec 格式说明

本目录存放时代对象，每个时代使用一个 Markdown 文件。文件由 YAML frontmatter 和正文文本块组成。

## 文件命名

建议使用：

```text
era_<name>.md
```

例如：

```text
era_age_of_fracture.md
```

## 必填字段

```yaml
id: era_example
type: era
display_name: 示例时代
tags: [dark_age]

time_range:
  calendar: imperial
  start_year: 451
  end_year: 489
```

字段说明：

- `id`：全局唯一对象 ID，建议使用 `era_` 前缀。
- `type`：必须为 `era`。
- `display_name`：时代展示名。
- `tags`：标签列表，可为空列表。
- `time_range`：时代覆盖的年份范围。

`time_range.start_year` 必须小于或等于 `time_range.end_year`。

## 正文文本块

```markdown
# Long

时代长描述。

# Flavor

时代风味短句。
```

当前模型只支持 `Long` 和 `Flavor`，会分别写入 `text.long` 与 `text.flavor`。
