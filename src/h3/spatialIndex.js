import { latLngToCell, gridDisk } from 'https://cdn.jsdelivr.net/npm/h3-js@4.1.0/+esm';

export function createSpatialIndex({ resolution = 6, idAccessor = asset => asset.id } = {}) {
    const cells = new Map();
    const assetToCell = new Map();

    function getCellForLatLon(lat, lon) {
        return latLngToCell(lat, lon, resolution);
    }

    function ensureCell(cell) {
        if (!cells.has(cell)) {
            cells.set(cell, new Map());
        }
        return cells.get(cell);
    }

    function indexAsset(asset) {
        if (!asset || typeof asset.lat !== 'number' || typeof asset.lon !== 'number') {
            return null;
        }

        const assetId = idAccessor(asset);
        if (!assetId) return null;

        const nextCell = getCellForLatLon(asset.lat, asset.lon);
        const previousCell = assetToCell.get(assetId);

        if (previousCell && previousCell !== nextCell) {
            const previousBucket = cells.get(previousCell);
            previousBucket?.delete(assetId);
            if (previousBucket && previousBucket.size === 0) {
                cells.delete(previousCell);
            }
        }

        ensureCell(nextCell).set(assetId, { ...asset, h3Cell: nextCell });
        assetToCell.set(assetId, nextCell);
        return nextCell;
    }

    function removeAsset(assetId) {
        const cell = assetToCell.get(assetId);
        if (!cell) return false;

        const bucket = cells.get(cell);
        bucket?.delete(assetId);
        if (bucket && bucket.size === 0) {
            cells.delete(cell);
        }
        assetToCell.delete(assetId);
        return true;
    }

    function updateAsset(asset) {
        return indexAsset(asset);
    }

    function queryCell(cell) {
        return Array.from(cells.get(cell)?.values() || []);
    }

    function queryNearby(lat, lon, ringSize = 1) {
        const originCell = getCellForLatLon(lat, lon);
        const nearbyCells = gridDisk(originCell, ringSize);
        const results = [];

        nearbyCells.forEach(cell => {
            const bucket = cells.get(cell);
            if (!bucket) return;
            results.push(...bucket.values());
        });

        return {
            originCell,
            nearbyCells,
            results
        };
    }

    function aggregateCounts() {
        return Array.from(cells.entries()).map(([cell, bucket]) => ({
            cell,
            count: bucket.size,
            assets: Array.from(bucket.values())
        }));
    }

    function getAssetCell(assetId) {
        return assetToCell.get(assetId) || null;
    }

    function clear() {
        cells.clear();
        assetToCell.clear();
    }

    function size() {
        return assetToCell.size;
    }

    return {
        resolution,
        indexAsset,
        removeAsset,
        updateAsset,
        queryCell,
        queryNearby,
        aggregateCounts,
        getAssetCell,
        getCellForLatLon,
        clear,
        size
    };
}
