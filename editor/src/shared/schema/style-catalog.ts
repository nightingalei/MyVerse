export interface StyleCatalogItem {
  id: string;
  label: string;
  family: string;
  thumbnail: {
    background?: string;
    imageSrc?: string;
    borderColor?: string;
  };
  renderSources?: string[];
}

export interface StyleCatalogGroup {
  id: string;
  label: string;
  items: StyleCatalogItem[];
}

export function getStyleThumbnailImageSrc(item: StyleCatalogItem): string | undefined {
  return item.thumbnail.imageSrc ?? item.renderSources?.[0];
}

export function pickRandomStyleRenderSource(item: StyleCatalogItem): string | undefined {
  const sources = item.renderSources?.filter(Boolean) ?? [];
  if (sources.length === 0) {
    return getStyleThumbnailImageSrc(item);
  }
  if (sources.length === 1) {
    return sources[0];
  }
  const sourceIndex = Math.floor(Math.random() * sources.length);
  return sources[sourceIndex];
}
