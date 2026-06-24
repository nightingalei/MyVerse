# Chronicles Spec 格式说明

本目录存放编年史事件对象，每个事件使用一个 Markdown 文件。文件由 YAML frontmatter 和正文文本块组成。

## 文件命名

建议使用：

```text
event_<name>.md
```

例如：

```text
event_fall_of_silverkeep.md
```

## 必填字段

```yaml
id: event_example
type: chronicle_event
display_name: 示例事件
tags: [war, major_event]

time:
  calendar: imperial
  year: 472
  precision: year
```

字段说明：

- `id`：全局唯一对象 ID，建议使用 `event_` 前缀。
- `type`：必须为 `chronicle_event`。
- `display_name`：事件展示名。
- `tags`：标签列表，可为空列表。
- `time`：事件发生时间，必须符合 `TimePoint` 格式。

## 可选字段

```yaml
importance: critical
era_ref: era_age_of_fracture
timeline_ref: null

character_refs:
  - char_alina

item_refs:
  - item_iron_sword

location_refs:
  - loc_start_village

related_event_refs: []

consequences:
  - north_border_collapsed
```

字段说明：

- `importance`：事件重要性，必须是 `minor`、`major`、`critical` 之一，默认是 `major`。
- `era_ref`：可选时代引用，目标必须是 `era` 对象。
- `timeline_ref`：当前仅保留字段，尚未做引用校验。
- `character_refs`：角色引用列表，目标必须是 `character` 对象。
- `item_refs`：物品引用列表，目标必须是 `item` 对象。
- `location_refs`：地点引用列表，目标必须是 `location` 对象。
- `related_event_refs`：相关事件引用列表，目标必须是 `chronicle_event` 对象。
- `consequences`：后果标记列表。

## 正文文本块

```markdown
# Long

事件长描述。

# Flavor

事件风味短句。
```

当前模型只支持 `Long` 和 `Flavor`，会分别写入 `text.long` 与 `text.flavor`。
