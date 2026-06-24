export function getStyleThumbnailImageSrc(item) {
    return item.thumbnail.imageSrc ?? item.renderSources?.[0];
}
export function pickRandomStyleRenderSource(item) {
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
//# sourceMappingURL=style-catalog.js.map