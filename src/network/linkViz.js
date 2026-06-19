import { nearestSatelliteForUT, userTerminals, selectedUT } from '/src/ut/ut.js';
import { getPopSites } from '/src/ut/pops.js';

const linkEntityMap = new Map();
let linksVisible = true;
const MAX_RELAY_HOPS = 3;
const utRouteSummaries = new Map();
const utRouteState = new Map();
const ROUTE_STICKINESS_MS = 15000;
const MAX_UT_TO_SAT_KM = 2500;
const MAX_SAT_TO_SAT_KM = 4000;
const MAX_SAT_TO_LANDING_KM = 5000;
const MAX_LANDING_TO_POP_KM = 3000;
const MIN_GROUND_ELEVATION_DEG = 10;
const RELAY_CANDIDATE_LIMIT = 6;

const routeMetrics = {
    renderedRoutes: 0,
    reusedRoutes: 0,
    filteredUtSatLinks: 0,
    filteredSatSatLinks: 0,
    filteredSatLandingLinks: 0,
    popConnections: 0,
    totalRelayCount: 0
};

function resetRouteMetrics() {
    routeMetrics.renderedRoutes = 0;
    routeMetrics.reusedRoutes = 0;
    routeMetrics.filteredUtSatLinks = 0;
    routeMetrics.filteredSatSatLinks = 0;
    routeMetrics.filteredSatLandingLinks = 0;
    routeMetrics.popConnections = 0;
    routeMetrics.totalRelayCount = 0;
}

function hideAllLinkEntities() {
    linkEntityMap.forEach(entity => {
        entity.show = false;
        if (entity.label) entity.label.show = false;
        if (entity.point) entity.point.show = false;
        if (entity.polyline) entity.polyline.show = false;
    });
}

function getOrCreatePolylineEntity(viewer, id, color, width = 2) {
    let entity = linkEntityMap.get(id);
    if (!entity) {
        entity = viewer.entities.add({
            id,
            polyline: {
                positions: [],
                width,
                material: color,
                clampToGround: false,
                show: true
            },
            show: true,
            isNetworkLink: true
        });
        linkEntityMap.set(id, entity);
    }
    entity.show = true;
    entity.polyline.show = true;
    entity.polyline.width = width;
    entity.polyline.material = color;
    return entity;
}

function getOrCreateMarkerEntity(viewer, id, color) {
    let entity = linkEntityMap.get(id);
    if (!entity) {
        entity = viewer.entities.add({
            id,
            position: Cesium.Cartesian3.ZERO,
            point: {
                pixelSize: 8,
                color,
                outlineColor: Cesium.Color.WHITE,
                outlineWidth: 1,
                show: true
            },
            label: {
                text: '',
                font: '11px sans-serif',
                fillColor: color,
                showBackground: true,
                backgroundColor: Cesium.Color.fromAlpha(Cesium.Color.BLACK, 0.6),
                pixelOffset: new Cesium.Cartesian2(0, -14),
                verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
                disableDepthTestDistance: Number.POSITIVE_INFINITY,
                show: true
            },
            show: true,
            isNetworkLink: true
        });
        linkEntityMap.set(id, entity);
    }
    entity.show = true;
    entity.point.show = true;
    entity.point.color = color;
    entity.label.show = true;
    entity.label.fillColor = color;
    return entity;
}

function updateLink(viewer, id, positions, color, width = 2) {
    const entity = getOrCreatePolylineEntity(viewer, id, color, width);
    entity.polyline.positions = positions;
}

function updateMarker(viewer, id, position, label, color) {
    const entity = getOrCreateMarkerEntity(viewer, id, color);
    entity.position = position;
    entity.label.text = label;
}

function distanceKmBetweenPositions(a, b) {
    if (!a || !b) return Number.POSITIVE_INFINITY;
    return Cesium.Cartesian3.distance(a, b) / 1000;
}

function distanceToLandingKm(position, landingStation) {
    if (!position || !landingStation) return Number.POSITIVE_INFINITY;
    const landingPos = Cesium.Cartesian3.fromDegrees(landingStation.lon, landingStation.lat, 0);
    return distanceKmBetweenPositions(position, landingPos);
}

function distanceBetweenSitesKm(a, b) {
    if (!a || !b) return Number.POSITIVE_INFINITY;
    const posA = Cesium.Cartesian3.fromDegrees(a.lon, a.lat, 0);
    const posB = Cesium.Cartesian3.fromDegrees(b.lon, b.lat, 0);
    return distanceKmBetweenPositions(posA, posB);
}

function elevationAngleDeg(groundPos, satPos) {
    if (!groundPos || !satPos) return -90;

    const groundNormal = Cesium.Cartesian3.normalize(groundPos, new Cesium.Cartesian3());
    const lineOfSight = Cesium.Cartesian3.subtract(satPos, groundPos, new Cesium.Cartesian3());
    const lineOfSightNorm = Cesium.Cartesian3.normalize(lineOfSight, new Cesium.Cartesian3());
    const dot = Cesium.Cartesian3.dot(groundNormal, lineOfSightNorm);
    return Cesium.Math.toDegrees(Math.asin(Math.max(-1, Math.min(1, dot))));
}

function hasEarthOcclusion(a, b) {
    if (!a || !b) return true;

    const midpoint = Cesium.Cartesian3.midpoint(a, b, new Cesium.Cartesian3());
    const midpointMagnitude = Cesium.Cartesian3.magnitude(midpoint);
    const earthRadius = Cesium.Ellipsoid.WGS84.maximumRadius;
    return midpointMagnitude < earthRadius;
}

function isUTToSatelliteFeasible(utPos, satPos) {
    if (distanceKmBetweenPositions(utPos, satPos) > MAX_UT_TO_SAT_KM) return false;
    if (elevationAngleDeg(utPos, satPos) < MIN_GROUND_ELEVATION_DEG) return false;
    return !hasEarthOcclusion(utPos, satPos);
}

function isSatelliteToSatelliteFeasible(a, b) {
    if (distanceKmBetweenPositions(a, b) > MAX_SAT_TO_SAT_KM) return false;
    return !hasEarthOcclusion(a, b);
}

function isSatelliteToLandingFeasible(satPos, landingStation) {
    if (distanceToLandingKm(satPos, landingStation) > MAX_SAT_TO_LANDING_KM) return false;
    const landingPos = Cesium.Cartesian3.fromDegrees(landingStation.lon, landingStation.lat, 0);
    if (elevationAngleDeg(landingPos, satPos) < MIN_GROUND_ELEVATION_DEG) return false;
    return !hasEarthOcclusion(landingPos, satPos);
}

function isLandingToPopFeasible(landingStation, popSite) {
    return distanceBetweenSitesKm(landingStation, popSite) <= MAX_LANDING_TO_POP_KM;
}

function findNearestPopForLanding(landingStation, constellationName) {
    if (!landingStation || !constellationName) return null;
    const pops = getPopSites(constellationName);
    let best = null;
    let bestDistance = Number.POSITIVE_INFINITY;

    pops.forEach(pop => {
        const distanceKm = distanceBetweenSitesKm(landingStation, pop);
        if (distanceKm < bestDistance && isLandingToPopFeasible(landingStation, pop)) {
            bestDistance = distanceKm;
            best = { ...pop, distanceKm };
        }
    });

    return best;
}

function findSatelliteById(constellation, satelliteId) {
    if (!satelliteId || !constellation?.satellites?.length) return null;
    const sat = constellation.satellites.find(item => item.entity?.id === satelliteId || item.name === satelliteId);
    if (!sat?.entity) return null;
    return {
        id: sat.name,
        entity: sat.entity
    };
}

function scoreRelayCandidate(currentPos, satPos, landingStation, hopIndex, reusedBonus = 0) {
    const interSatDistanceKm = distanceKmBetweenPositions(currentPos, satPos);
    const landingDistanceKm = distanceToLandingKm(satPos, landingStation);
    return landingDistanceKm + (interSatDistanceKm * 0.45) + (hopIndex * 120) - reusedBonus;
}

function getRelayCandidates(currentSatellite, constellation, currentTime, landingStation, visitedIds, previousRelayId = null, hopIndex = 0) {
    if (!currentSatellite?.entity?.position || !constellation?.satellites?.length || !landingStation) {
        return [];
    }

    const currentPos = currentSatellite.entity.position.getValue(currentTime);
    if (!currentPos) return [];

    const currentLandingDistance = distanceToLandingKm(currentPos, landingStation);
    const candidates = [];

    constellation.satellites.forEach(sat => {
        if (!sat.entity?.id || visitedIds.has(sat.entity.id)) return;
        const satPos = sat.entity?.position?.getValue(currentTime);
        if (!satPos) return;
        if (!isSatelliteToSatelliteFeasible(currentPos, satPos)) return;

        const landingDistanceKm = distanceToLandingKm(satPos, landingStation);
        if (landingDistanceKm >= currentLandingDistance) return;

        const reusedBonus = sat.name === previousRelayId ? 250 : 0;
        const score = scoreRelayCandidate(currentPos, satPos, landingStation, hopIndex, reusedBonus);
        candidates.push({ id: sat.name, entity: sat.entity, landingDistanceKm, score });
    });

    return candidates.sort((a, b) => a.score - b.score).slice(0, RELAY_CANDIDATE_LIMIT);
}

function buildScoredRelayChain(servingSatellite, constellation, currentTime, landingStation, previousRelayIds = []) {
    const chain = [];
    const visitedIds = new Set();

    if (!servingSatellite?.entity?.id) return chain;
    visitedIds.add(servingSatellite.entity.id);

    let currentSatellite = servingSatellite;
    for (let hop = 0; hop < MAX_RELAY_HOPS; hop++) {
        const candidates = getRelayCandidates(currentSatellite, constellation, currentTime, landingStation, visitedIds, previousRelayIds[hop] || null, hop);
        const relay = candidates[0];
        if (!relay?.entity?.id) break;

        chain.push(relay);
        visitedIds.add(relay.entity.id);
        currentSatellite = relay;
    }

    return chain;
}

function getStableRoute(ut, constellation, currentTime) {
    const nowMs = Cesium.JulianDate.toDate(currentTime).getTime();
    const previous = utRouteState.get(ut.id);

    if (previous && nowMs - previous.updatedAt < ROUTE_STICKINESS_MS) {
        const servingSatellite = findSatelliteById(constellation, previous.servingSatelliteId);
        const relayChain = previous.relaySatelliteIds.map(relayId => findSatelliteById(constellation, relayId)).filter(Boolean);
        if (servingSatellite) {
            return { servingSatellite, relayChain, reused: true };
        }
    }

    const servingSatellite = nearestSatelliteForUT(ut, constellation, currentTime);
    if (!servingSatellite?.entity?.position) {
        return { servingSatellite: null, relayChain: [], reused: false };
    }

    const previousRelayIds = previous?.relaySatelliteIds || [];
    const relayChain = buildScoredRelayChain(servingSatellite, constellation, currentTime, ut.homeLandingStation, previousRelayIds);
    utRouteState.set(ut.id, {
        servingSatelliteId: servingSatellite.id,
        relaySatelliteIds: relayChain.map(relay => relay.id),
        updatedAt: nowMs
    });

    return { servingSatellite, relayChain, reused: false };
}

export function setLinkVisibility(visible, viewer) {
    linksVisible = visible;
    if (!visible && viewer) {
        hideAllLinkEntities();
    }
}

export function isLinkVisible() {
    return linksVisible;
}

export function clearLinkViz(viewer) {
    hideAllLinkEntities();
    utRouteSummaries.clear();
    utRouteState.clear();
    resetRouteMetrics();
}

export function getUTRouteSummary(utId) {
    return utRouteSummaries.get(utId) || null;
}

export function getAllUTRouteSummaries() {
    return Array.from(utRouteSummaries.values());
}

export function getRouteMetrics() {
    return {
        ...routeMetrics,
        averageRelayCount: routeMetrics.renderedRoutes ? (routeMetrics.totalRelayCount / routeMetrics.renderedRoutes).toFixed(2) : '0.00'
    };
}

export function updateUTNetworkLinks(viewer, constellation, currentTime) {
    hideAllLinkEntities();
    utRouteSummaries.clear();
    resetRouteMetrics();
    if (!linksVisible || !constellation?.satellites?.length) return;

    const constellationName = document.getElementById('constellationSelect')?.value || 'GPS';
    const visibleUTs = userTerminals.filter(ut => ut.show);
    const terminalsToRender = visibleUTs.slice(0, 3);
    if (selectedUT && !terminalsToRender.includes(selectedUT)) {
        terminalsToRender.unshift(selectedUT);
    }

    terminalsToRender.forEach((ut, idx) => {
        const utPos = ut.position?.getValue(currentTime);
        if (!utPos) return;

        const route = getStableRoute(ut, constellation, currentTime);
        const servingSatellite = route.servingSatellite;
        if (!servingSatellite?.entity?.position) return;

        const satPos = servingSatellite.entity.position.getValue(currentTime);
        if (!satPos || !isUTToSatelliteFeasible(utPos, satPos)) {
            routeMetrics.filteredUtSatLinks += 1;
            return;
        }

        const relayChain = route.relayChain || [];
        routeMetrics.renderedRoutes += 1;
        routeMetrics.totalRelayCount += relayChain.length;
        if (route.reused) routeMetrics.reusedRoutes += 1;

        updateLink(viewer, `UT_SAT_LINK_${idx}`, [utPos, satPos], Cesium.Color.ORANGE.withAlpha(0.85), 2.5);
        updateMarker(viewer, `UT_MARKER_${idx}`, utPos, ut.name || 'UT', Cesium.Color.ORANGE);
        updateMarker(viewer, `SAT_MARKER_${idx}`, satPos, servingSatellite.id, Cesium.Color.CYAN);

        let previousPos = satPos;
        const feasibleRelayIds = [];
        relayChain.forEach((relaySatellite, relayIdx) => {
            const relayPos = relaySatellite.entity?.position?.getValue(currentTime);
            if (!relayPos) return;
            if (!isSatelliteToSatelliteFeasible(previousPos, relayPos)) {
                routeMetrics.filteredSatSatLinks += 1;
                return;
            }

            updateLink(viewer, `SAT_RELAY_LINK_${idx}_${relayIdx}`, [previousPos, relayPos], Cesium.Color.MAGENTA.withAlpha(0.85), 2.5);
            updateMarker(viewer, `RELAY_MARKER_${idx}_${relayIdx}`, relayPos, `${relaySatellite.id}`, Cesium.Color.MAGENTA);

            feasibleRelayIds.push(relaySatellite.id);
            previousPos = relayPos;
        });

        let landingConnected = false;
        let selectedPop = null;
        if (ut.homeLandingStation && isSatelliteToLandingFeasible(previousPos, ut.homeLandingStation)) {
            const landingPos = Cesium.Cartesian3.fromDegrees(ut.homeLandingStation.lon, ut.homeLandingStation.lat, 0);
            updateLink(viewer, `SAT_LANDING_LINK_${idx}`, [previousPos, landingPos], Cesium.Color.LIME.withAlpha(0.85), 2.5);
            updateMarker(viewer, `LANDING_MARKER_${idx}`, landingPos, ut.homeLandingStation.name, Cesium.Color.LIME);
            landingConnected = true;

            selectedPop = findNearestPopForLanding(ut.homeLandingStation, constellationName);
            if (selectedPop) {
                const popPos = Cesium.Cartesian3.fromDegrees(selectedPop.lon, selectedPop.lat, 0);
                updateLink(viewer, `LANDING_POP_LINK_${idx}`, [landingPos, popPos], Cesium.Color.CYAN.withAlpha(0.85), 2.0);
                updateMarker(viewer, `POP_MARKER_${idx}`, popPos, `${selectedPop.name}\n${selectedPop.distanceKm.toFixed(0)} km`, Cesium.Color.CYAN);
                routeMetrics.popConnections += 1;
            }
        } else if (ut.homeLandingStation) {
            routeMetrics.filteredSatLandingLinks += 1;
        }

        utRouteSummaries.set(ut.id, {
            utId: ut.id,
            utName: ut.name,
            servingSatellite: servingSatellite.id,
            relaySatellites: feasibleRelayIds,
            landingStation: landingConnected ? ut.homeLandingStation?.name || null : null,
            popSite: selectedPop?.name || null,
            hopCount: 1 + feasibleRelayIds.length + (landingConnected ? 1 : 0) + (selectedPop ? 1 : 0),
            reusedRoute: route.reused,
            feasible: true,
            landingConnected,
            popConnected: Boolean(selectedPop)
        });
    });
}
