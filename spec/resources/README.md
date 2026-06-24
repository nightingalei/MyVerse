# Resources Spec 格式说明

本目录存放资源清单对象。资源清单当前使用 YAML 文件，而不是 Markdown 文件。

## 文件命名

建议使用：

```text
res_<name>.yaml
```

例如：

```text
res_default_pack.yaml
```

## 必填字段

```yaml
id: res_example
type: resource_manifest
display_name: 示例资源包
tags: [default]
```

字段说明：

- `id`：全局唯一对象 ID，建议使用 `res_` 前缀。
- `type`：必须为 `resource_manifest`。
- `display_name`：资源清单展示名。
- `tags`：标签列表，可为空列表。

## 文本字段

资源清单不使用 Markdown 正文，文本直接写在 YAML 中：

```yaml
text:
  long: >
    资源清单长描述。
  flavor: >
    资源清单风味短句。
```

## 资源映射

```yaml
mappings:
  portrait_female_01: assets/portraits/female_01.png
  icon_iron_sword: assets/icons/iron_sword.png
```

`mappings` 是逻辑资源 key 到资源路径的映射。当前校验不检查路径是否真实存在。
