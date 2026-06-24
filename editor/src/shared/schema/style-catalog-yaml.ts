import type { StyleCatalogGroup, StyleCatalogItem } from "./style-catalog.js";

interface ParsedYamlItem {
  id?: string;
  label?: string;
  family?: string;
  file?: string;
  files?: string[];
  background?: string;
  borderColor?: string;
}

interface ParsedYamlGroup {
  id?: string;
  label?: string;
  family?: string;
  items: ParsedYamlItem[];
}

function assignParsedYamlItemScalar(
  item: ParsedYamlItem,
  key: string,
  value: string,
): void {
  if (
    key === "id" ||
    key === "label" ||
    key === "family" ||
    key === "file" ||
    key === "background" ||
    key === "borderColor"
  ) {
    item[key] = value;
  }
}

function parseScalar(rawValue: string): string {
  const value = rawValue.trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

export function parseStyleCatalogGroupYaml(source: string): ParsedYamlGroup {
  const lines = source.split(/\r?\n/);
  const group: ParsedYamlGroup = { items: [] };
  let currentItem: ParsedYamlItem | undefined;
  let inItems = false;
  let activeListKey: "files" | undefined;
  let activeListIndent = 0;

  for (const rawLine of lines) {
    const withoutComment = rawLine.replace(/\s+#.*$/, "");
    if (!withoutComment.trim()) {
      continue;
    }

    if (!inItems) {
      if (/^items:\s*$/.test(withoutComment.trim())) {
        inItems = true;
        continue;
      }

      const groupMatch = withoutComment.match(/^([a-zA-Z][a-zA-Z0-9_]*)\s*:\s*(.+)$/);
      if (groupMatch) {
        const [, key, rawValue] = groupMatch;
        const value = parseScalar(rawValue);
        if (key === "id" || key === "label" || key === "family") {
          group[key] = value;
        }
      }
      continue;
    }

    const lineIndent = withoutComment.match(/^(\s*)/)?.[1].length ?? 0;

    if (activeListKey && currentItem) {
      const listItemMatch = withoutComment.match(/^\s*-\s+(.+)$/);
      if (lineIndent > activeListIndent && listItemMatch) {
        currentItem[activeListKey] ??= [];
        currentItem[activeListKey]?.push(parseScalar(listItemMatch[1]));
        continue;
      }
      activeListKey = undefined;
    }

    const itemStartMatch = withoutComment.match(/^\s*-\s+([a-zA-Z][a-zA-Z0-9_]*)\s*:\s*(.+)$/);
    if (itemStartMatch) {
      currentItem = {};
      group.items.push(currentItem);
      const [, key, rawValue] = itemStartMatch;
      assignParsedYamlItemScalar(currentItem, key, parseScalar(rawValue));
      continue;
    }

    const itemFieldMatch = withoutComment.match(/^\s+([a-zA-Z][a-zA-Z0-9_]*)\s*:\s*(.+)$/);
    if (itemFieldMatch && currentItem) {
      const [, key, rawValue] = itemFieldMatch;
      assignParsedYamlItemScalar(currentItem, key, parseScalar(rawValue));
      continue;
    }

    const itemListStartMatch = withoutComment.match(/^\s+([a-zA-Z][a-zA-Z0-9_]*)\s*:\s*$/);
    if (itemListStartMatch && currentItem) {
      const [, key] = itemListStartMatch;
      if (key === "files") {
        currentItem.files = [];
        activeListKey = "files";
        activeListIndent = lineIndent;
      }
    }
  }

  return group;
}

export function materializeStyleCatalogGroup(
  parsedGroup: ParsedYamlGroup,
  resolveAsset: (file: string) => string | undefined,
): StyleCatalogGroup {
  if (!parsedGroup.id || !parsedGroup.label) {
    throw new Error("Style catalog YAML 缺少 group id 或 label");
  }

  const groupLabel = parsedGroup.label;
  const groupFamily = parsedGroup.family ?? groupLabel;
  const items: StyleCatalogItem[] = parsedGroup.items.map((item, index) => {
    if (!item.id || !item.label) {
      throw new Error(`Style catalog YAML 第 ${index + 1} 个 item 缺少 id 或 label`);
    }

    const sourceFiles = item.files && item.files.length > 0
      ? item.files
      : item.file
        ? [item.file]
        : [];
    const renderSources = sourceFiles
      .map((file) => resolveAsset(file))
      .filter((asset): asset is string => Boolean(asset));
    const thumbnail: StyleCatalogItem["thumbnail"] = {};
    if (item.background) {
      thumbnail.background = item.background;
    }
    if (renderSources[0]) {
      thumbnail.imageSrc = renderSources[0];
    }
    if (item.borderColor) {
      thumbnail.borderColor = item.borderColor;
    }

    return {
      id: item.id,
      label: item.label,
      family: item.family ?? groupFamily,
      thumbnail,
      renderSources,
    };
  });

  return {
    id: parsedGroup.id,
    label: parsedGroup.label,
    items,
  };
}
