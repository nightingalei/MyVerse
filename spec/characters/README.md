# Characters Spec 格式说明

本目录存放角色对象，每个角色使用一个 Markdown 文件。文件由 YAML frontmatter 和正文文本块组成。

## 文件命名

建议使用：

```text
char_<name>.md
```

例如：

```text
char_alina.md
```

## 必填字段

```yaml
id: char_example
type: character
display_name: 示例角色
tags: [playable, scout]

life:
  birth:
    calendar: imperial
    year: 454
    precision: year
  death: null
```

字段说明：

- `id`：全局唯一对象 ID，建议使用 `char_` 前缀。
- `type`：必须为 `character`。
- `display_name`：角色展示名。
- `tags`：标签列表，可为空列表。
- `life.birth`：出生时间，必须符合 `TimePoint` 格式。
- `life.death`：死亡时间，可为 `null`。

## 可选字段

```yaml
visual:
  portrait_model: portrait_female_01
  battle_model: chibi_female_01

attributes:
  hp: 120
  mp: 20
  atk: 14
  defense: 8
  agility: 16
```

注意：`attributes` 当前只支持 `hp`、`mp`、`atk`、`defense`、`agility`。新增其他属性前需要先修改 `src/myverse/models.py`。

## 正文文本块

Markdown 正文支持一级标题文本块：

```markdown
# Long

角色长描述。

# Flavor

角色风味短句。
```

当前模型只支持 `Long` 和 `Flavor`，会分别写入 `text.long` 与 `text.flavor`。

## Portrait 生成提示词

后续为角色生成 portrait 或 key visual 时，可使用以下基准 prompt。生成具体角色时，建议在开头补充角色姓名、身份、年龄感、发型、服饰主色、武器或标志物，再接上这段统一风格提示词。

```text
realistic wuxia character key visual, full body standing pose, vertical 2:3 composition,
character centered but slightly lower, top negative space reserved for UI,
traditional Chinese martial artist, detailed hanfu layers, belt, boots, weapon,
ink wash + semi-realistic painting hybrid style,
soft edges mixed with sharp details, brush stroke variation,
background minimal rice paper texture with ink splash,
low saturation colors with strong focal red highlights,
flowing cloth and hair motion, elegant posture,
clean silhouette for game UI readability,
no clutter, no extra characters, single subject,
high resolution, concept art quality --ar 2:3 --style raw
```
