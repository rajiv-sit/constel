let overlayEntities = [];
let overlayVisible = true;

function clearOverlay(viewer) {
    overlayEntities.forEach(entity => viewer.entities.remove(entity));
    overlayEntities = [];
}

function addSourcePoint(viewer, source) {
    if (!source || typeof source.lat !== 'number' || typeof source.lon !== 'number') {
        return;
    }

    const entity = viewer.entities.add({
        id: `H3_SOURCE_${source.type || 'source'}`,
        position: Cesium.Cartesian3.fromDegrees(source.lon, source.lat, source.alt || 0),
        point: {
            pixelSize: 14,
            color: Cesium.Color.YELLOW,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 2
        },
        label: {
            text: source.label || 'Selected Source',
            font: '12px sans-serif',
            fillColor: Cesium.Color.YELLOW,
            showBackground: true,
            backgroundColor: Cesium.Color.fromAlpha(Cesium.Color.BLACK, 0.7),
            pixelOffset: new Cesium.Cartesian2(0, -18),
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            disableDepthTestDistance: Number.POSITIVE_INFINITY
        },
        isH3Overlay: true
    });

    overlayEntities.push(entity);
}

function addCandidatePoint(viewer, candidate, color, prefix) {
    const entity = viewer.entities.add({
        id: `${prefix}_${candidate.id}`,
        position: Cesium.Cartesian3.fromDegrees(candidate.lon, candidate.lat, 0),
        point: {
            pixelSize: 12,
            color,
            outlineColor: Cesium.Color.WHITE,
            outlineWidth: 2
        },
        label: {
            text: `${candidate.name || candidate.metadata?.name || candidate.id}\n${candidate.distanceKm.toFixed(1)} km`,
            font: '12px sans-serif',
            fillColor: color,
            showBackground: true,
            backgroundColor: Cesium.Color.fromAlpha(Cesium.Color.BLACK, 0.7),
            pixelOffset: new Cesium.Cartesian2(0, -18),
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
            scaleByDistance: new Cesium.NearFarScalar(1e6, 1.2, 8e6, 0.2)
        },
        isH3Overlay: true
    });

    overlayEntities.push(entity);
}

function addCandidateLine(viewer, source, candidate, color, prefix) {
    if (!source || typeof source.lat !== 'number' || typeof source.lon !== 'number') {
        return;
    }

    const entity = viewer.entities.add({
        id: `${prefix}_LINE_${candidate.id}`,
        polyline: {
            positions: [
                Cesium.Cartesian3.fromDegrees(source.lon, source.lat, source.alt || 0),
                Cesium.Cartesian3.fromDegrees(candidate.lon, candidate.lat, 0)
            ],
            width: 2,
            material: color.withAlpha(0.7),
            clampToGround: false
        },
        isH3Overlay: true
    });

    overlayEntities.push(entity);
}

export function setH3OverlayVisibility(visible) {
    overlayVisible = visible;
}

export function isH3OverlayVisible() {
    return overlayVisible;
}

export function clearH3Overlay(viewer) {
    clearOverlay(viewer);
}

export function renderGroundCandidateOverlay(viewer, candidates, source = null) {
    clearOverlay(viewer);
    if (!overlayVisible || !candidates) return;

    addSourcePoint(viewer, source);

    candidates.landing?.candidates?.forEach(candidate => {
        addCandidatePoint(viewer, candidate, Cesium.Color.LIME, 'H3_LANDING');
        addCandidateLine(viewer, source, candidate, Cesium.Color.LIME, 'H3_LANDING');
    });

    candidates.pops?.candidates?.forEach(candidate => {
        addCandidatePoint(viewer, candidate, Cesium.Color.CYAN, 'H3_POP');
        addCandidateLine(viewer, source, candidate, Cesium.Color.CYAN, 'H3_POP');
    });

    candidates.uts?.candidates?.forEach(candidate => {
        addCandidatePoint(viewer, candidate, Cesium.Color.ORANGE, 'H3_UT');
        addCandidateLine(viewer, source, candidate, Cesium.Color.ORANGE, 'H3_UT');
    });
}
