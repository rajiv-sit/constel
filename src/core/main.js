import { initCesium, viewer } from './cesium.js';
import { Constellation, setupSatelliteClick } from '/src/satellite/sat.js';
import { toggleH3Layer, refreshH3Layer, isH3LayerVisible, getRenderedCount } from '/src/h3/h3MapLayer.js';
import {
    spawnAirborneTerminals,
    spawnMaritimeTerminals,
    updateUTMovement,
    seedUTsFromTracks,
    setupUTClick,
    updateUTCounter,
    getUTSpatialSummary,
    setUTRouteConstellation
} from '/src/ut/ut.js';
import {
    toggleLandingStations,
    clearLandingStations,
    landingVisibleState,
    refreshLandingStations,
    getLandingSpatialSummary
} from '/src/ut/lands.js';
import { getPopSpatialSummary } from '/src/ut/pops.js';
import { setupToolbar, setupUTToggle, updateUTInfoPanel } from '/src/network/ui.js';
import { setupClickSound } from '/src/network/sound.js';
import { H3_DEBUG_LIMITS, H3_QUERY_DEFAULTS } from '/src/h3/spatialConfig.js';
import { isH3OverlayVisible, setH3OverlayVisibility, clearH3Overlay } from '/src/h3/h3Overlay.js';
import { updateUTNetworkLinks, isLinkVisible, setLinkVisibility, clearLinkViz, getAllUTRouteSummaries, getRouteMetrics } from '/src/network/linkViz.js';
import { renderH3CellOverlays, isH3CellsVisible, setH3CellsVisible, clearH3Cells } from '/src/h3/h3CellViz.js';
import { runValidationHarness } from '/src/network/validationHarness.js';

// Configurable endpoints if you want to pull real AIS/flight tracks.
// Expect JSON array of { lat, lon, alt?, id?, source? }.
const LIVE_TRACK_ENDPOINTS = {
    maritime: null, // e.g., "https://your-api.example.com/ais"
    airborne: null  // e.g., "https://your-api.example.com/flighttrack"
};

const ESTIMATOR_PREFERENCE_STORAGE_KEY = 'constel-estimator-preference';
const ESTIMATOR_LABELS = {
    'sgp4': 'SGP4',
    'skyfield': 'Skyfield',
    'orekit': 'Orekit',
    'kalman-ekf': 'Kalman EKF',
    'kalman-ukf': 'Kalman UKF'
};

function setStatus(message) {
    const statusEl = document.getElementById("status");
    if (statusEl) {
        statusEl.innerText = message;
    }
    console.log("[status]", message);
}

function updateH3DebugPanel() {
    const debugEl = document.getElementById("h3Debug");
    if (!debugEl) return;

    const selected = document.getElementById("constellationSelect")?.value || "GPS";
    const landingSummary = getLandingSpatialSummary(selected);
    const popSummary = getPopSpatialSummary(selected);
    const utSummary = getUTSpatialSummary();

    const landingCells = landingSummary.cells.slice(0, H3_DEBUG_LIMITS.summaryCells)
        .map(cell => `${cell.cell}: ${cell.count}`)
        .join("\n") || "none";
    const popCells = popSummary.cells.slice(0, H3_DEBUG_LIMITS.summaryCells)
        .map(cell => `${cell.cell}: ${cell.count}`)
        .join("\n") || "none";
    const utCells = utSummary.cells.slice(0, H3_DEBUG_LIMITS.summaryCells)
        .map(cell => `${cell.cell}: ${cell.count}`)
        .join("\n") || "none";

    const routeSummaries = getAllUTRouteSummaries();
    const routeMetrics = getRouteMetrics();
    const averageHopCount = routeSummaries.length
        ? (routeSummaries.reduce((sum, route) => sum + route.hopCount, 0) / routeSummaries.length).toFixed(2)
        : '0.00';
    const routeLines = routeSummaries.slice(0, H3_DEBUG_LIMITS.summaryCells)
        .map(route => `${route.utName}: ${route.servingSatellite} -> ${route.relaySatellites.join(' -> ') || 'direct'} -> ${route.landingStation || 'none'} (${route.hopCount} hops)`)
        .join("\n") || "none";

    debugEl.innerText = [
        `Constellation: ${selected}`,
        '',
        `Landing resolution: ${landingSummary.resolution}`,
        `Landing indexed: ${landingSummary.indexedCount}`,
        `Landing max distance: ${H3_QUERY_DEFAULTS.maxLandingDistanceKm} km`,
        `Landing cells:\n${landingCells}`,
        '',
        `POP resolution: ${popSummary.resolution}`,
        `POP indexed: ${popSummary.indexedCount}`,
        `POP max distance: ${H3_QUERY_DEFAULTS.maxPopDistanceKm} km`,
        `POP cells:\n${popCells}`,
        '',
        `UT resolution: ${utSummary.resolution}`,
        `UT indexed: ${utSummary.indexedCount}`,
        `UT max distance: ${H3_QUERY_DEFAULTS.maxUTDistanceKm} km`,
        `UT cells:\n${utCells}`,
        '',
        `Active routed UTs: ${routeSummaries.length}`,
        `Average hop count: ${averageHopCount}`,
        `Rendered routes: ${routeMetrics.renderedRoutes}`,
        `Reused routes: ${routeMetrics.reusedRoutes}`,
        `Average relay count: ${routeMetrics.averageRelayCount}`,
        `Filtered UT->SAT links: ${routeMetrics.filteredUtSatLinks}`,
        `Filtered SAT->SAT links: ${routeMetrics.filteredSatSatLinks}`,
        `Filtered SAT->Landing links: ${routeMetrics.filteredSatLandingLinks}`,
        `POP connections: ${routeMetrics.popConnections}`,
        `Routes:\n${routeLines}`
    ].join("\n");
}

function getSelectedEstimatorPreference() {
    const selector = document.getElementById('estimatorPreference');
    const selected = selector?.value || 'sgp4';
    return ESTIMATOR_LABELS[selected] ? selected : 'sgp4';
}

function updateEstimatorStatus() {
    const selected = getSelectedEstimatorPreference();
    const statusEl = document.getElementById('estimatorStatus');
    if (statusEl) {
        statusEl.innerText = `Estimator: ${ESTIMATOR_LABELS[selected]}`;
    }
}

function setupEstimatorPreferenceControls(constellation) {
    const selector = document.getElementById('estimatorPreference');
    if (!selector) return;

    const savedPreference = localStorage.getItem(ESTIMATOR_PREFERENCE_STORAGE_KEY);
    if (savedPreference && ESTIMATOR_LABELS[savedPreference]) {
        selector.value = savedPreference;
    }

    constellation.setEstimatorPreference(getSelectedEstimatorPreference());
    updateEstimatorStatus();

    selector.addEventListener('change', () => {
        const selected = getSelectedEstimatorPreference();
        localStorage.setItem(ESTIMATOR_PREFERENCE_STORAGE_KEY, selected);
        constellation.setEstimatorPreference(selected);
        updateEstimatorStatus();
        setStatus(`Estimator preference set to ${ESTIMATOR_LABELS[selected]}`);
        updateH3DebugPanel();
    });
}

window.addEventListener("error", event => {
    const message = event?.error?.stack || event?.message || "Unknown runtime error";
    console.error("Unhandled runtime error:", event?.error || event);
    setStatus(`Runtime error: ${message}`);
});

window.addEventListener("unhandledrejection", event => {
    const reason = event?.reason?.stack || event?.reason?.message || String(event?.reason || "Unknown promise rejection");
    console.error("Unhandled promise rejection:", event?.reason);
    setStatus(`Unhandled rejection: ${reason}`);
});

// Initialize Cesium
initCesium();

// Sound
setupClickSound();

// Constellation Manager
const constellation = new Constellation(viewer);
let activeLoadRequestId = 0;

// UI
setupToolbar();
setupUTToggle(constellation);
setupEstimatorPreferenceControls(constellation);

// Load selected constellation
async function loadSelectedConstellation() {
    const selected = document.getElementById("constellationSelect").value;
    const requestId = ++activeLoadRequestId;
    setUTRouteConstellation(selected);

    if (constellation.highlightedOrbit) {
        viewer.entities.remove(constellation.highlightedOrbit);
        constellation.highlightedOrbit = null;
    }
    clearLandingStations(viewer);

    constellation.clearAll();
    constellation.setEstimatorPreference(getSelectedEstimatorPreference());

    document.getElementById("satInfo").innerText = "Click a satellite for info";
    setStatus(`Loading ${selected} with ${ESTIMATOR_LABELS[getSelectedEstimatorPreference()]}...`);

    try {
        await Promise.resolve();
        if (requestId !== activeLoadRequestId) return;

        await constellation.loadSelected(selected);
        if (requestId !== activeLoadRequestId) return;

        // Refresh landing stations visibility for the selected constellation
        if (landingVisibleState()) {
            refreshLandingStations(viewer, selected);
        }

        viewer.trackedEntity = constellation.satellites[0]?.entity || null;
        updateH3DebugPanel();
        if (isH3CellsVisible()) {
            renderH3CellOverlays(viewer, selected);
        }
    } catch (error) {
        if (requestId !== activeLoadRequestId) return;
        console.error(`Failed to load ${selected}:`, error);
        const message = error?.name === "AbortError"
            ? `Timed out loading ${selected}`
            : `Failed to load ${selected}: ${error?.message || error}`;
        setStatus(message);
    }
}

const generateBtn = document.getElementById("btnGenerate");
generateBtn.addEventListener("click", loadSelectedConstellation);

// Auto-load the default selection on startup
loadSelectedConstellation();

// Satellite click handling
setupSatelliteClick(viewer, constellation);

// UTs: spawn simulated airborne + maritime
spawnAirborneTerminals(viewer);
spawnMaritimeTerminals(viewer);
updateUTCounter();
setupUTClick(viewer, constellation);
updateH3DebugPanel();

// Landing stations toggle
const landingBtn = document.getElementById("toggleLanding");
landingBtn.addEventListener("click", () => {
    const selected = document.getElementById("constellationSelect").value;
    const visible = toggleLandingStations(viewer, selected);
    landingBtn.textContent = visible ? "Hide Landing Stations" : "Show Landing Stations";
    updateH3DebugPanel();
});

const h3OverlayBtn = document.getElementById("toggleH3Overlay");
if (h3OverlayBtn) {
    h3OverlayBtn.textContent = isH3OverlayVisible() ? "Hide H3 Overlay" : "Show H3 Overlay";
    h3OverlayBtn.addEventListener("click", () => {
        const nextVisible = !isH3OverlayVisible();
        setH3OverlayVisibility(nextVisible);
        if (!nextVisible) {
            clearH3Overlay(viewer);
        }
        h3OverlayBtn.textContent = nextVisible ? "Hide H3 Overlay" : "Show H3 Overlay";
    });
}

const h3CellsBtn = document.getElementById("toggleH3Cells");
if (h3CellsBtn) {
    h3CellsBtn.textContent = isH3CellsVisible() ? "Hide H3 Cells" : "Show H3 Cells";
    h3CellsBtn.addEventListener("click", () => {
        const nextVisible = !isH3CellsVisible();
        setH3CellsVisible(nextVisible, viewer);
        const selected = document.getElementById("constellationSelect")?.value || "GPS";
        if (nextVisible) {
            renderH3CellOverlays(viewer, selected);
        } else {
            clearH3Cells(viewer);
        }
        h3CellsBtn.textContent = nextVisible ? "Hide H3 Cells" : "Show H3 Cells";
    });
}

const networkLinksBtn = document.getElementById("toggleNetworkLinks");
if (networkLinksBtn) {
    networkLinksBtn.textContent = isLinkVisible() ? "Hide Links" : "Show Links";
    networkLinksBtn.addEventListener("click", () => {
        const nextVisible = !isLinkVisible();
        setLinkVisibility(nextVisible, viewer);
        if (!nextVisible) {
            clearLinkViz(viewer);
        }
        networkLinksBtn.textContent = nextVisible ? "Hide Links" : "Show Links";
    });
}

const validationBtn = document.getElementById("runValidation");
if (validationBtn) {
    validationBtn.addEventListener("click", () => {
        const debugEl = document.getElementById("h3Debug");
        const results = runValidationHarness();
        if (debugEl) {
            debugEl.innerText = `Validation Results\n\n${results.join("\n")}`;
        }
    });
}

// Optionally hydrate UTs from live endpoints
async function hydrateLiveUTs() {
    const types = Object.keys(LIVE_TRACK_ENDPOINTS);
    for (const type of types) {
        const url = LIVE_TRACK_ENDPOINTS[type];
        if (!url) continue;
        try {
            const response = await fetch(url);
            const data = await response.json();
            seedUTsFromTracks(data, type, viewer);
        } catch (e) {
            console.warn(`Unable to hydrate ${type} UTs from ${url}:`, e);
        }
    }
    updateUTCounter();
    updateH3DebugPanel();
}

hydrateLiveUTs();

let lastUTPanelUpdateMs = 0;
let lastLinkUpdateMs = 0;
let lastDebugUpdateMs = 0;

// Clock updates
viewer.clock.onTick.addEventListener(clock => {
    const currentDate = Cesium.JulianDate.toDate(clock.currentTime);
    const nowMs = currentDate.getTime();

    // Satellites
    constellation.updateAll(currentDate);

    if (constellation.highlightedOrbit) {
        constellation.updateHighlightedInfo(viewer, currentDate);
    }

    // Update UT movement
    updateUTMovement(clock);

    // Update persistent UT -> satellite -> landing links at a throttled cadence
    if (nowMs - lastLinkUpdateMs >= 500) {
        updateUTNetworkLinks(viewer, constellation, clock.currentTime);
        lastLinkUpdateMs = nowMs;
    }

    if (nowMs - lastDebugUpdateMs >= 5000) {
        updateH3DebugPanel();
        if (isH3CellsVisible()) {
            const selected = document.getElementById("constellationSelect")?.value || "GPS";
            renderH3CellOverlays(viewer, selected);
        }
        lastDebugUpdateMs = nowMs;
    }

    // Update UT info panel only if visible, at a throttled cadence
    const utPanelToggle = document.getElementById("toggleUTs");
    if (utPanelToggle && utPanelToggle.textContent === "Hide UTs" && nowMs - lastUTPanelUpdateMs >= 500) {
        updateUTInfoPanel(constellation);
        lastUTPanelUpdateMs = nowMs;
    }
});

// H3 Map Layer Controls
const h3MapBtn = document.getElementById('toggleH3Map');
if (h3MapBtn) {
    h3MapBtn.addEventListener('click', () => {
        const resolution = parseInt(document.getElementById('h3Resolution')?.value || '2', 10);
        const visible = toggleH3Layer(viewer, resolution);
        h3MapBtn.textContent = visible ? 'Hide H3 Map' : 'Show H3 Map';
        const statusEl = document.getElementById('h3Status');
        if (statusEl) {
            statusEl.innerText = visible ? `Showing ${getRenderedCount()} hexagons` : 'Hidden';
        }
    });
}

const refreshH3Btn = document.getElementById('refreshH3Map');
if (refreshH3Btn) {
    refreshH3Btn.addEventListener('click', () => {
        const resolution = parseInt(document.getElementById('h3Resolution')?.value || '2', 10);
        const statusEl = document.getElementById('h3Status');
        if (statusEl) statusEl.innerText = 'Rendering...';
        
        try {
            const count = refreshH3Layer(viewer, resolution);
            if (statusEl) statusEl.innerText = `Rendered ${count} hexagons at resolution ${resolution}`;
            const h3MapBtn = document.getElementById('toggleH3Map');
            if (h3MapBtn) h3MapBtn.textContent = 'Hide H3 Map';
        } catch (e) {
            console.error('Failed to refresh H3 map:', e);
            if (statusEl) statusEl.innerText = 'Error rendering H3 map';
        }
    });
}
