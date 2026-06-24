export const CORE_LAYER_ORDER = [
    "base_map",
    "height",
    "collision",
    "gameplay",
    "objects",
];
export function createBaseMapTiles(width, height, styleId = null) {
    const tiles = [];
    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            tiles.push({ x, y, styleId });
        }
    }
    return tiles;
}
export function createDefaultCoreLayers(canvas) {
    return [
        {
            id: "base_map",
            type: "base_map",
            name: "Base Map",
            visible: true,
            locked: false,
            opacity: 1,
            zIndex: 0,
            data: {
                mode: "tile_grid",
                tiles: createBaseMapTiles(canvas.width, canvas.height),
                transitionMasks: [],
            },
        },
        {
            id: "height",
            type: "height",
            name: "Height",
            visible: true,
            locked: false,
            opacity: 0.6,
            zIndex: 10,
            data: { samples: [] },
        },
        {
            id: "collision",
            type: "collision",
            name: "Collision",
            visible: true,
            locked: false,
            opacity: 0.7,
            zIndex: 20,
            data: { regions: [] },
        },
        {
            id: "gameplay",
            type: "gameplay",
            name: "Gameplay",
            visible: true,
            locked: false,
            opacity: 0.8,
            zIndex: 30,
            data: { regions: [] },
        },
        {
            id: "objects",
            type: "objects",
            name: "Objects",
            visible: true,
            locked: false,
            opacity: 1,
            zIndex: 40,
            data: { objects: [] },
        },
    ];
}
export function getBaseMapLayer(document) {
    const layer = document.coreLayers.find((entry) => entry.type === "base_map");
    if (!layer) {
        throw new Error("MapDocument 缺少 base_map 核心层");
    }
    return layer;
}
function getBaseMapTileKey(x, y) {
    return `${x},${y}`;
}
function createBaseMapTileLookup(tiles) {
    return new Map(tiles.map((tile) => [getBaseMapTileKey(tile.x, tile.y), tile]));
}
function getBaseMapTileStyleId(tileLookup, x, y) {
    return tileLookup.get(getBaseMapTileKey(x, y))?.styleId ?? null;
}
function buildTileBoundarySignature(tileLookup, x, y) {
    const offsets = [
        { dx: 0, dy: 0, key: "c" },
        { dx: -1, dy: 0, key: "l" },
        { dx: 1, dy: 0, key: "r" },
        { dx: 0, dy: -1, key: "t" },
        { dx: 0, dy: 1, key: "b" },
        { dx: -1, dy: -1, key: "tl" },
        { dx: 1, dy: -1, key: "tr" },
        { dx: -1, dy: 1, key: "bl" },
        { dx: 1, dy: 1, key: "br" },
    ];
    return offsets.map(({ dx, dy, key }) => {
        return `${key}:${getBaseMapTileStyleId(tileLookup, x + dx, y + dy) ?? "_"}`;
    }).join("|");
}
function createLeftEdgeMaskPoints(topConnected, bottomConnected) {
    const topDepth = topConnected ? 0.4 : 0.28;
    const bottomDepth = bottomConnected ? 0.4 : 0.28;
    return [
        { x: 0, y: 0 },
        { x: 0, y: 1 },
        { x: bottomDepth, y: 1 },
        { x: 0.24, y: 0.76 },
        { x: 0.18, y: 0.5 },
        { x: topDepth, y: 0 },
    ];
}
function createRightEdgeMaskPoints(topConnected, bottomConnected) {
    const topDepth = topConnected ? 0.4 : 0.28;
    const bottomDepth = bottomConnected ? 0.4 : 0.28;
    return [
        { x: 1, y: 0 },
        { x: 1 - topDepth, y: 0 },
        { x: 0.82, y: 0.5 },
        { x: 0.76, y: 0.76 },
        { x: 1 - bottomDepth, y: 1 },
        { x: 1, y: 1 },
    ];
}
function createTopEdgeMaskPoints(leftConnected, rightConnected) {
    const leftDepth = leftConnected ? 0.4 : 0.28;
    const rightDepth = rightConnected ? 0.4 : 0.28;
    return [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: rightDepth },
        { x: 0.76, y: 0.24 },
        { x: 0.5, y: 0.18 },
        { x: leftDepth, y: 0.24 },
        { x: 0, y: leftDepth },
    ];
}
function createBottomEdgeMaskPoints(leftConnected, rightConnected) {
    const leftDepth = leftConnected ? 0.4 : 0.28;
    const rightDepth = rightConnected ? 0.4 : 0.28;
    return [
        { x: 0, y: 1 },
        { x: 0, y: 1 - leftDepth },
        { x: leftDepth, y: 0.76 },
        { x: 0.5, y: 0.82 },
        { x: 0.76, y: 0.76 },
        { x: 1, y: 1 - rightDepth },
        { x: 1, y: 1 },
    ];
}
function createTopLeftCornerMaskPoints() {
    return [
        { x: 0, y: 0 },
        { x: 0.42, y: 0 },
        { x: 0.24, y: 0.24 },
        { x: 0, y: 0.42 },
    ];
}
function createTopRightCornerMaskPoints() {
    return [
        { x: 1, y: 0 },
        { x: 1, y: 0.42 },
        { x: 0.76, y: 0.24 },
        { x: 0.58, y: 0 },
    ];
}
function createBottomLeftCornerMaskPoints() {
    return [
        { x: 0, y: 1 },
        { x: 0, y: 0.58 },
        { x: 0.24, y: 0.76 },
        { x: 0.42, y: 1 },
    ];
}
function createBottomRightCornerMaskPoints() {
    return [
        { x: 1, y: 1 },
        { x: 0.58, y: 1 },
        { x: 0.76, y: 0.76 },
        { x: 1, y: 0.58 },
    ];
}
function createTransitionMaskTile(tileLookup, x, y) {
    const currentStyleId = getBaseMapTileStyleId(tileLookup, x, y);
    if (!currentStyleId) {
        return null;
    }
    const leftStyleId = getBaseMapTileStyleId(tileLookup, x - 1, y);
    const rightStyleId = getBaseMapTileStyleId(tileLookup, x + 1, y);
    const topStyleId = getBaseMapTileStyleId(tileLookup, x, y - 1);
    const bottomStyleId = getBaseMapTileStyleId(tileLookup, x, y + 1);
    const topLeftStyleId = getBaseMapTileStyleId(tileLookup, x - 1, y - 1);
    const topRightStyleId = getBaseMapTileStyleId(tileLookup, x + 1, y - 1);
    const bottomLeftStyleId = getBaseMapTileStyleId(tileLookup, x - 1, y + 1);
    const bottomRightStyleId = getBaseMapTileStyleId(tileLookup, x + 1, y + 1);
    const regions = [];
    if (leftStyleId && leftStyleId !== currentStyleId) {
        regions.push({
            styleId: leftStyleId,
            sourceTile: { x: x - 1, y },
            maskKind: "edge_left",
            featherWidth: 0.58,
            points: createLeftEdgeMaskPoints(topLeftStyleId === leftStyleId || topStyleId === leftStyleId, bottomLeftStyleId === leftStyleId || bottomStyleId === leftStyleId),
        });
    }
    if (rightStyleId && rightStyleId !== currentStyleId) {
        regions.push({
            styleId: rightStyleId,
            sourceTile: { x: x + 1, y },
            maskKind: "edge_right",
            featherWidth: 0.58,
            points: createRightEdgeMaskPoints(topRightStyleId === rightStyleId || topStyleId === rightStyleId, bottomRightStyleId === rightStyleId || bottomStyleId === rightStyleId),
        });
    }
    if (topStyleId && topStyleId !== currentStyleId) {
        regions.push({
            styleId: topStyleId,
            sourceTile: { x, y: y - 1 },
            maskKind: "edge_top",
            featherWidth: 0.58,
            points: createTopEdgeMaskPoints(topLeftStyleId === topStyleId || leftStyleId === topStyleId, topRightStyleId === topStyleId || rightStyleId === topStyleId),
        });
    }
    if (bottomStyleId && bottomStyleId !== currentStyleId) {
        regions.push({
            styleId: bottomStyleId,
            sourceTile: { x, y: y + 1 },
            maskKind: "edge_bottom",
            featherWidth: 0.58,
            points: createBottomEdgeMaskPoints(bottomLeftStyleId === bottomStyleId || leftStyleId === bottomStyleId, bottomRightStyleId === bottomStyleId || rightStyleId === bottomStyleId),
        });
    }
    if (topLeftStyleId &&
        topLeftStyleId !== currentStyleId &&
        leftStyleId !== currentStyleId &&
        topStyleId !== currentStyleId &&
        leftStyleId !== topLeftStyleId &&
        topStyleId !== topLeftStyleId) {
        regions.push({
            styleId: topLeftStyleId,
            sourceTile: { x: x - 1, y: y - 1 },
            maskKind: "corner_top_left",
            featherWidth: 0.74,
            points: createTopLeftCornerMaskPoints(),
        });
    }
    if (topRightStyleId &&
        topRightStyleId !== currentStyleId &&
        rightStyleId !== currentStyleId &&
        topStyleId !== currentStyleId &&
        rightStyleId !== topRightStyleId &&
        topStyleId !== topRightStyleId) {
        regions.push({
            styleId: topRightStyleId,
            sourceTile: { x: x + 1, y: y - 1 },
            maskKind: "corner_top_right",
            featherWidth: 0.74,
            points: createTopRightCornerMaskPoints(),
        });
    }
    if (bottomLeftStyleId &&
        bottomLeftStyleId !== currentStyleId &&
        leftStyleId !== currentStyleId &&
        bottomStyleId !== currentStyleId &&
        leftStyleId !== bottomLeftStyleId &&
        bottomStyleId !== bottomLeftStyleId) {
        regions.push({
            styleId: bottomLeftStyleId,
            sourceTile: { x: x - 1, y: y + 1 },
            maskKind: "corner_bottom_left",
            featherWidth: 0.74,
            points: createBottomLeftCornerMaskPoints(),
        });
    }
    if (bottomRightStyleId &&
        bottomRightStyleId !== currentStyleId &&
        rightStyleId !== currentStyleId &&
        bottomStyleId !== currentStyleId &&
        rightStyleId !== bottomRightStyleId &&
        bottomStyleId !== bottomRightStyleId) {
        regions.push({
            styleId: bottomRightStyleId,
            sourceTile: { x: x + 1, y: y + 1 },
            maskKind: "corner_bottom_right",
            featherWidth: 0.74,
            points: createBottomRightCornerMaskPoints(),
        });
    }
    if (regions.length === 0) {
        return null;
    }
    return {
        x,
        y,
        boundarySignature: buildTileBoundarySignature(tileLookup, x, y),
        regions,
    };
}
function areTransitionMaskTilesEqual(left, right) {
    return JSON.stringify(left ?? null) === JSON.stringify(right ?? null);
}
export function rebuildBaseMapTransitionMasks(document) {
    const baseMapLayer = getBaseMapLayer(document);
    const tileLookup = createBaseMapTileLookup(baseMapLayer.data.tiles);
    const nextTransitionMasks = [];
    for (const tile of baseMapLayer.data.tiles) {
        const transitionMask = createTransitionMaskTile(tileLookup, tile.x, tile.y);
        if (transitionMask) {
            nextTransitionMasks.push(transitionMask);
        }
    }
    const coreLayers = document.coreLayers.map((layer) => {
        if (layer.type !== "base_map") {
            return layer;
        }
        return {
            ...layer,
            data: {
                ...layer.data,
                transitionMasks: nextTransitionMasks,
            },
        };
    });
    return {
        ...document,
        coreLayers,
    };
}
export function updateBaseMapTransitionMasksAround(document, changedTiles, boundaryOwnerStyleId) {
    const baseMapLayer = getBaseMapLayer(document);
    const tileLookup = createBaseMapTileLookup(baseMapLayer.data.tiles);
    const nextMaskLookup = new Map(baseMapLayer.data.transitionMasks.map((entry) => [getBaseMapTileKey(entry.x, entry.y), entry]));
    const affectedKeys = new Set();
    for (const tile of changedTiles) {
        for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
            for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
                const targetX = tile.x + offsetX;
                const targetY = tile.y + offsetY;
                if (targetX < 0 ||
                    targetY < 0 ||
                    targetX >= document.meta.canvas.width ||
                    targetY >= document.meta.canvas.height) {
                    continue;
                }
                affectedKeys.add(getBaseMapTileKey(targetX, targetY));
            }
        }
    }
    const actuallyChangedTiles = [];
    for (const key of affectedKeys) {
        const [rawX, rawY] = key.split(",");
        const x = Number(rawX);
        const y = Number(rawY);
        const previousMask = nextMaskLookup.get(key);
        const currentStyleId = getBaseMapTileStyleId(tileLookup, x, y);
        const nextMask = (!boundaryOwnerStyleId ||
            currentStyleId === boundaryOwnerStyleId)
            ? createTransitionMaskTile(tileLookup, x, y)
            : null;
        if (areTransitionMaskTilesEqual(previousMask, nextMask)) {
            continue;
        }
        if (nextMask) {
            nextMaskLookup.set(key, nextMask);
        }
        else {
            nextMaskLookup.delete(key);
        }
        actuallyChangedTiles.push({ x, y });
    }
    if (actuallyChangedTiles.length === 0) {
        return {
            document,
            changedTiles: [],
        };
    }
    const orderedTransitionMasks = Array.from(nextMaskLookup.values()).sort((left, right) => {
        if (left.y !== right.y) {
            return left.y - right.y;
        }
        return left.x - right.x;
    });
    const coreLayers = document.coreLayers.map((layer) => {
        if (layer.type !== "base_map") {
            return layer;
        }
        return {
            ...layer,
            data: {
                ...layer.data,
                transitionMasks: orderedTransitionMasks,
            },
        };
    });
    return {
        document: {
            ...document,
            coreLayers,
        },
        changedTiles: actuallyChangedTiles,
    };
}
export function paintBaseMapTile(document, x, y, styleId) {
    let tileStyleChanged = false;
    const coreLayers = document.coreLayers.map((layer) => {
        if (layer.type !== "base_map") {
            return layer;
        }
        let found = false;
        const nextTiles = layer.data.tiles.map((tile) => {
            if (tile.x !== x || tile.y !== y) {
                return tile;
            }
            found = true;
            if (tile.styleId === styleId) {
                return tile;
            }
            tileStyleChanged = true;
            return { ...tile, styleId };
        });
        if (!found) {
            tileStyleChanged = true;
            nextTiles.push({ x, y, styleId });
        }
        return {
            ...layer,
            data: {
                ...layer.data,
                tiles: nextTiles,
            },
        };
    });
    const nextDocument = {
        ...document,
        coreLayers,
    };
    if (!tileStyleChanged) {
        return {
            document: nextDocument,
            changedTiles: [],
        };
    }
    const transitionUpdate = updateBaseMapTransitionMasksAround(nextDocument, [{ x, y }], styleId);
    const changedTiles = new Map();
    changedTiles.set(getBaseMapTileKey(x, y), { x, y });
    for (const tile of transitionUpdate.changedTiles) {
        changedTiles.set(getBaseMapTileKey(tile.x, tile.y), tile);
    }
    return {
        document: transitionUpdate.document,
        changedTiles: Array.from(changedTiles.values()),
    };
}
export function fillBaseMapTiles(document, width, height, styleId) {
    const tiles = createBaseMapTiles(width, height, styleId);
    const coreLayers = document.coreLayers.map((layer) => {
        if (layer.type !== "base_map") {
            return layer;
        }
        return {
            ...layer,
            data: {
                ...layer.data,
                tiles,
                transitionMasks: [],
            },
        };
    });
    return rebuildBaseMapTransitionMasks({
        ...document,
        coreLayers,
    });
}
export function createEmptyMapDocument(meta) {
    const normalizedMeta = {
        schemaVersion: 1,
        tags: [],
        origin: { x: 0, y: 0 },
        defaultZoom: 1,
        ...meta,
    };
    return {
        meta: normalizedMeta,
        coreLayers: createDefaultCoreLayers(normalizedMeta.canvas),
        pluginLayers: [],
        selection: {
            selectedObjectIds: [],
            selectedRegionIds: [],
        },
    };
}
//# sourceMappingURL=map.js.map