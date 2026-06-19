import { cellToBoundary } from 'https://cdn.jsdelivr.net/npm/h3-js@4.1.0/+esm';
import { getLandingSpatialSummary } from '/src/ut/lands.js';
import { getPopSpatialSummary } from '/src/ut/pops.js';
import { getUTSpatialSummary } from '/src/ut/ut.js';

let cellEntities = [];
let cellsVisible = false;

function clearCells(viewer) {
    cellEntities.forEach(entity => viewer.entities.remove(entity));
    cellEntities = [];
}

function boundaryToHierarchy(boundary) {
    const positions = [];
    boundary.forEach(([lat, lon]) => {
        positions.push(Cesium.Cartesian3.fromDegrees(lon, lat, 0));
    });
    if (boundary.length) {
        const [firstLat, firstLon] = boundary[0];
        positions.push(Cesium.Cartesian3.fromDegrees(firstLon, firstLat, 0));
    }
    return positions;
}

function addCellPolygon(viewer, cellId, count, color, prefix) {
    const boundary = cellToBoundary(cellId, true);
    const positions = boundaryToHierarchy(boundary);

    const entity = viewer.entities.add({
        id: `${prefix}_${cellId}`,
        polygon: {
            hierarchy: positions,
            material: color.withAlpha(0.12),
            outline: true,
            outlineColor: color
        },
        polyline: {
            positions,
            width: 1.5,
            material: color.withAlpha(0.8),
            clampToGround: false
        },
        label: {
            text: `${prefix} ${count}`,
            font: '11px sans-serif',
            fillColor: color,
            showBackground: true,
            backgroundColor: Cesium.Color.fromAlpha(Cesium.Color.BLACK, 0.6),
            disableDepthTestDistance: Number.POSITIVE_INFINITY
        },
        position: positions[0],
        isH3CellOverlay: true
    });

    cellEntities.push(entity);
}

export function setH3CellsVisible(visible, viewer) {
    cellsVisible = visible;
    if (!visible && viewer) {
        clearCells(viewer);
    }
}

export function isH3CellsVisible() {
    return cellsVisible;
}

export function clearH3Cells(viewer) {
    clearCells(viewer);
}

export function renderH3CellOverlays(viewer, constellationName) {
    clearCells(viewer);
    if (!cellsVisible) return;

    const landingSummary = getLandingSpatialSummary(constellationName);
    const popSummary = getPopSpatialSummary(constellationName);
    const utSummary = getUTSpatialSummary();

    landingSummary.cells.slice(0, 5).forEach(cell => {
        addCellPolygon(viewer, cell.cell, cell.count, Cesium.Color.LIME, 'LS');
    });

    popSummary.cells.slice(0, 5).forEach(cell => {
        addCellPolygon(viewer, cell.cell, cell.count, Cesium.Color.CYAN, 'POP');
    });

    utSummary.cells.slice(0, 5).forEach(cell => {
        addCellPolygon(viewer, cell.cell, cell.count, Cesium.Color.ORANGE, 'UT');
    });
}
