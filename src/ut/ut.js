import { playUTClickSound } from '/src/network/sound.js';
import { createSpatialIndex } from '/src/h3/spatialIndex.js';
import { H3_RESOLUTIONS } from '/src/h3/spatialConfig.js';
import { getLandingSites } from '/src/ut/lands.js';
import { getUTRouteSummary } from '/src/network/linkViz.js';

export const userTerminals = [];
export const DEFAULT_AIRBORNE_UT = 12;
export const DEFAULT_MARITIME_UT = 8;

const utSpatialIndex = createSpatialIndex({ resolution: H3_RESOLUTIONS.uts });
let activeRouteConstellation = 'GPS';
const AIRBORNE_SPEED_KMH = 820;
const MARITIME_SPEED_KMH = 32;

const AIRBORNE_BASES = {
    GPS: [
        { city: 'Colorado Springs', code: 'COS', lat: 38.8058, lon: -104.7005 },
        { city: 'Ascension', code: 'ASI', lat: -7.9696, lon: -14.3937 },
        { city: 'Kwajalein', code: 'KWA', lat: 8.7201, lon: 167.7317 }
    ],
    Galileo: [
        { city: 'Munich', code: 'MUC', lat: 48.3538, lon: 11.7861 },
        { city: 'Rome', code: 'FCO', lat: 41.8003, lon: 12.2389 },
        { city: 'Kourou', code: 'QKR', lat: 5.2514, lon: -52.8047 }
    ],
    GLONASS: [
        { city: 'Moscow', code: 'SVO', lat: 55.9726, lon: 37.4146 },
        { city: 'St. Petersburg', code: 'LED', lat: 59.8003, lon: 30.2625 },
        { city: 'Khabarovsk', code: 'KHV', lat: 48.5280, lon: 135.1880 }
    ],
    Kuiper: [
        { city: 'Seattle', code: 'SEA', lat: 47.4502, lon: -122.3088 },
        { city: 'Cape Canaveral', code: 'CCAFS', lat: 28.3968, lon: -80.6057 },
        { city: 'Bangalore', code: 'BLR', lat: 13.1986, lon: 77.7066 }
    ],
    Starlink: [
        { city: 'Los Angeles', code: 'LAX', lat: 33.9416, lon: -118.4085 },
        { city: 'Seattle', code: 'SEA', lat: 47.4502, lon: -122.3088 },
        { city: 'Brownsville', code: 'BRO', lat: 25.9068, lon: -97.4259 }
    ]
};

const MARITIME_PORTS = {
    GPS: [
        { city: 'Honolulu', code: 'HNL-PORT', lat: 21.3069, lon: -157.8583 },
        { city: 'Kwajalein Harbor', code: 'KWA-PORT', lat: 8.7250, lon: 167.7390 },
        { city: 'Ascension Pier', code: 'ASI-PORT', lat: -7.9467, lon: -14.3559 }
    ],
    Galileo: [
        { city: 'Marseille', code: 'MRS-PORT', lat: 43.2965, lon: 5.3698 },
        { city: 'Civitavecchia', code: 'CIV-PORT', lat: 42.0924, lon: 11.7954 },
        { city: 'Kourou Port', code: 'QKR-PORT', lat: 5.1550, lon: -52.6490 }
    ],
    GLONASS: [
        { city: 'St. Petersburg Port', code: 'LED-PORT', lat: 59.9343, lon: 30.3351 },
        { city: 'Vladivostok Port', code: 'VVO-PORT', lat: 43.1155, lon: 131.8855 },
        { city: 'Murmansk', code: 'MMK-PORT', lat: 68.9585, lon: 33.0827 }
    ],
    Kuiper: [
        { city: 'Seattle Port', code: 'SEA-PORT', lat: 47.6062, lon: -122.3321 },
        { city: 'Singapore Port', code: 'SGP-PORT', lat: 1.2644, lon: 103.8405 },
        { city: 'Mumbai Port', code: 'BOM-PORT', lat: 18.9498, lon: 72.8354 }
    ],
    Starlink: [
        { city: 'Los Angeles Port', code: 'LAX-PORT', lat: 33.7361, lon: -118.2922 },
        { city: 'Seattle Port', code: 'SEA-PORT', lat: 47.6062, lon: -122.3321 },
        { city: 'Brownsville Port', code: 'BRO-PORT', lat: 25.9017, lon: -97.4975 }
    ]
};

let utVisible = false;
export let selectedUT = null;
export function isUTVisible() {
    return utVisible;
}

export function setUTRouteConstellation(constellationName) {
    activeRouteConstellation = constellationName || 'GPS';
    reassignAirborneRoutes();
    reassignMaritimeRoutes();
}

function randomAirbornePosition() {
    const lat = (Math.random() * 180) - 90;
    const lon = (Math.random() * 360) - 180;
    const altitude = 11000; // meters
    return Cesium.Cartesian3.fromDegrees(lon, lat, altitude);
}

function randomMaritimePosition() {
    const lat = (Math.random() * 120) - 60; // keep ships away from poles
    const lon = (Math.random() * 360) - 180;
    const altitude = 20; // near sea level
    return Cesium.Cartesian3.fromDegrees(lon, lat, altitude);
}

function cartesianToLatLon(pos) {
    const carto = Cesium.Ellipsoid.WGS84.cartesianToCartographic(pos);
    return {
        lat: Cesium.Math.toDegrees(carto.latitude),
        lon: Cesium.Math.toDegrees(carto.longitude),
        altMeters: carto.height
    };
}

function buildUTSpatialAsset(entity, position) {
    const geo = cartesianToLatLon(position);
    return {
        id: entity.id,
        type: 'ut',
        lat: geo.lat,
        lon: geo.lon,
        metadata: {
            name: entity.name,
            userTerminalType: entity.userTerminalType,
            trackSource: entity.trackSource,
            altitudeMeters: geo.altMeters,
            homeLandingStation: entity.homeLandingStation?.name || null,
            destinationLandingStation: entity.destinationLandingStation?.name || null,
            routeConstellation: entity.routeConstellation || null,
            originBase: entity.originBase?.code || null,
            destinationBase: entity.destinationBase?.code || null,
            originPort: entity.originPort?.code || null,
            destinationPort: entity.destinationPort?.code || null
        }
    };
}

function indexUTEntity(entity, position, force = false) {
    if (!entity || !position) return null;
    const asset = buildUTSpatialAsset(entity, position);
    const nextCell = utSpatialIndex.getCellForLatLon(asset.lat, asset.lon);

    if (!force && entity.utH3Cell === nextCell) {
        return nextCell;
    }

    const h3Cell = utSpatialIndex.updateAsset(asset);
    entity.utH3Cell = h3Cell;
    return h3Cell;
}

function getRouteLandingStations(type, constellationName = activeRouteConstellation) {
    if (type !== 'airborne') return [];
    return getLandingSites(constellationName);
}

function getAirborneBases(constellationName = activeRouteConstellation) {
    return AIRBORNE_BASES[constellationName] || AIRBORNE_BASES.GPS;
}

function getMaritimePorts(constellationName = activeRouteConstellation) {
    return MARITIME_PORTS[constellationName] || MARITIME_PORTS.GPS;
}

function assignAirborneRouteMetadata(entity, routeIndex, constellationName = activeRouteConstellation) {
    const landingSites = getRouteLandingStations('airborne', constellationName);
    const bases = getAirborneBases(constellationName);
    entity.routeConstellation = constellationName;

    entity.originBase = bases[routeIndex % bases.length] || null;
    entity.destinationBase = bases[(routeIndex + 1) % bases.length] || entity.originBase;

    if (landingSites.length < 2) {
        entity.homeLandingStation = landingSites[0] || null;
        entity.destinationLandingStation = landingSites[0] || null;
        entity.routeProgress = Math.random();
        entity.routeDirection = 1;
        return;
    }

    const home = landingSites[routeIndex % landingSites.length];
    const destination = landingSites[(routeIndex + 1) % landingSites.length];

    entity.homeLandingStation = home;
    entity.destinationLandingStation = destination;
    entity.routeProgress = Math.random();
    entity.routeDirection = 1;
}

function assignMaritimeRouteMetadata(entity, routeIndex, constellationName = activeRouteConstellation) {
    const ports = getMaritimePorts(constellationName);
    entity.routeConstellation = constellationName;

    entity.originPort = ports[routeIndex % ports.length] || null;
    entity.destinationPort = ports[(routeIndex + 1) % ports.length] || entity.originPort;
    entity.routeProgress = Math.random();
    entity.routeDirection = 1;
}

function reassignAirborneRoutes() {
    const airborneUTs = userTerminals.filter(ut => ut.userTerminalType === 'airborne');
    airborneUTs.forEach((ut, idx) => {
        assignAirborneRouteMetadata(ut, idx, activeRouteConstellation);

        if (ut.homeLandingStation && ut.destinationLandingStation) {
            const lat = ut.homeLandingStation.lat + (ut.destinationLandingStation.lat - ut.homeLandingStation.lat) * ut.routeProgress;
            const lon = ut.homeLandingStation.lon + (ut.destinationLandingStation.lon - ut.homeLandingStation.lon) * ut.routeProgress;
            const newPos = Cesium.Cartesian3.fromDegrees(lon, lat, 11000);
            ut.position = new Cesium.ConstantPositionProperty(newPos);
            indexUTEntity(ut, newPos, true);
        }
    });
}

function reassignMaritimeRoutes() {
    const maritimeUTs = userTerminals.filter(ut => ut.userTerminalType === 'maritime');
    maritimeUTs.forEach((ut, idx) => {
        assignMaritimeRouteMetadata(ut, idx, activeRouteConstellation);

        if (ut.originPort && ut.destinationPort) {
            const lat = ut.originPort.lat + (ut.destinationPort.lat - ut.originPort.lat) * ut.routeProgress;
            const lon = ut.originPort.lon + (ut.destinationPort.lon - ut.originPort.lon) * ut.routeProgress;
            const newPos = Cesium.Cartesian3.fromDegrees(lon, lat, 20);
            ut.position = new Cesium.ConstantPositionProperty(newPos);
            indexUTEntity(ut, newPos, true);
        }
    });
}

function createUTEntity(id, type, viewer, position, source = "simulated") {
    const isMaritime = type === "maritime";
    const color = isMaritime ? Cesium.Color.CYAN : Cesium.Color.ORANGE;
    const outline = isMaritime ? Cesium.Color.DARKBLUE : Cesium.Color.BLACK;

    const entity = viewer.entities.add({
        id: `UT_${type}_${id}`,
        name: `${isMaritime ? "Maritime" : "Airborne"} UT ${id}`,
        position,
        point: {
            pixelSize: 10,
            color,
            outlineColor: outline,
            outlineWidth: 1
        },
        isUserTerminal: true,
        userTerminalType: type,
        trackSource: source,
        velocity: Cesium.Cartesian3.ZERO,
        show: utVisible
    });

    if (type === 'airborne') {
        assignAirborneRouteMetadata(entity, typeof id === 'number' ? id - 1 : 0, activeRouteConstellation);
    }
    if (type === 'maritime') {
        assignMaritimeRouteMetadata(entity, typeof id === 'number' ? id - 1 : 0, activeRouteConstellation);
    }

    indexUTEntity(entity, position, true);
    return entity;
}

export function spawnAirborneTerminals(viewer, count = DEFAULT_AIRBORNE_UT) {
    const landingSites = getRouteLandingStations('airborne', activeRouteConstellation);

    for (let i = 0; i < count; i++) {
        let position = randomAirbornePosition();

        if (landingSites.length >= 2) {
            const home = landingSites[i % landingSites.length];
            const destination = landingSites[(i + 1) % landingSites.length];
            const progress = ((i % 6) + 1) / 7;
            const lat = home.lat + (destination.lat - home.lat) * progress;
            const lon = home.lon + (destination.lon - home.lon) * progress;
            position = Cesium.Cartesian3.fromDegrees(lon, lat, 11000);
        }

        const ut = createUTEntity(i + 1, "airborne", viewer, position);
        userTerminals.push(ut);
    }
}

export function spawnMaritimeTerminals(viewer, count = DEFAULT_MARITIME_UT) {
    const ports = getMaritimePorts(activeRouteConstellation);

    for (let i = 0; i < count; i++) {
        let position = randomMaritimePosition();

        if (ports.length >= 2) {
            const origin = ports[i % ports.length];
            const destination = ports[(i + 1) % ports.length];
            const progress = ((i % 4) + 1) / 5;
            const lat = origin.lat + (destination.lat - origin.lat) * progress;
            const lon = origin.lon + (destination.lon - origin.lon) * progress;
            position = Cesium.Cartesian3.fromDegrees(lon, lat, 20);
        }

        const ut = createUTEntity(i + 1, "maritime", viewer, position);
        userTerminals.push(ut);
    }
}

// Allow feeding real AIS/flight tracks into the globe (tracks: [{lat, lon, alt, id?, source?}])
export function seedUTsFromTracks(tracks, type, viewer) {
    if (!Array.isArray(tracks) || !viewer) return [];

    const seeded = [];
    tracks.forEach((track, idx) => {
        const lat = track.lat ?? track.latitude;
        const lon = track.lon ?? track.longitude;
        if (lat === undefined || lon === undefined) return;

        const alt = track.alt ?? track.altitude ?? (type === "airborne" ? 11000 : 20);
        const pos = Cesium.Cartesian3.fromDegrees(lon, lat, alt);
        const ut = createUTEntity(track.id || `${type}-track-${idx + 1}`, type, viewer, pos, track.source || "feed");
        ut.show = utVisible;
        userTerminals.push(ut);
        seeded.push(ut);
    });

    return seeded;
}

function routeDistanceKm(start, end) {
    if (!start || !end) return 1;
    const startPos = Cesium.Cartesian3.fromDegrees(start.lon, start.lat, 0);
    const endPos = Cesium.Cartesian3.fromDegrees(end.lon, end.lat, 0);
    return Math.max(Cesium.Cartesian3.distance(startPos, endPos) / 1000, 1);
}

function updateAirborneRoute(ut, deltaSeconds) {
    const home = ut.homeLandingStation;
    const destination = ut.destinationLandingStation;
    if (!home || !destination) return null;

    const progressStep = ((AIRBORNE_SPEED_KMH / 3600) * deltaSeconds) / routeDistanceKm(home, destination);
    ut.routeProgress += progressStep * (ut.routeDirection || 1);

    if (ut.routeProgress >= 1) {
        ut.routeProgress = 1;
        ut.routeDirection = -1;
        ut.homeLandingStation = destination;
        ut.destinationLandingStation = home;
        const previousOrigin = ut.originBase;
        ut.originBase = ut.destinationBase;
        ut.destinationBase = previousOrigin;
    } else if (ut.routeProgress <= 0) {
        ut.routeProgress = 0;
        ut.routeDirection = 1;
        ut.homeLandingStation = destination;
        ut.destinationLandingStation = home;
        const previousOrigin = ut.originBase;
        ut.originBase = ut.destinationBase;
        ut.destinationBase = previousOrigin;
    }

    const currentHome = ut.homeLandingStation;
    const currentDestination = ut.destinationLandingStation;
    const lat = currentHome.lat + (currentDestination.lat - currentHome.lat) * ut.routeProgress;
    const lon = currentHome.lon + (currentDestination.lon - currentHome.lon) * ut.routeProgress;
    return Cesium.Cartesian3.fromDegrees(lon, lat, 11000);
}

function updateMaritimeRoute(ut, deltaSeconds) {
    const origin = ut.originPort;
    const destination = ut.destinationPort;
    if (!origin || !destination) return null;

    const progressStep = ((MARITIME_SPEED_KMH / 3600) * deltaSeconds) / routeDistanceKm(origin, destination);
    ut.routeProgress += progressStep * (ut.routeDirection || 1);

    if (ut.routeProgress >= 1) {
        ut.routeProgress = 1;
        ut.routeDirection = -1;
        const previousOrigin = ut.originPort;
        ut.originPort = ut.destinationPort;
        ut.destinationPort = previousOrigin;
    } else if (ut.routeProgress <= 0) {
        ut.routeProgress = 0;
        ut.routeDirection = 1;
        const previousOrigin = ut.originPort;
        ut.originPort = ut.destinationPort;
        ut.destinationPort = previousOrigin;
    }

    const currentOrigin = ut.originPort;
    const currentDestination = ut.destinationPort;
    const lat = currentOrigin.lat + (currentDestination.lat - currentOrigin.lat) * ut.routeProgress;
    const lon = currentOrigin.lon + (currentDestination.lon - currentOrigin.lon) * ut.routeProgress;
    return Cesium.Cartesian3.fromDegrees(lon, lat, 20);
}

export function updateUTMovement(clock) {
    const currentDate = Cesium.JulianDate.toDate(clock.currentTime);

    for (let ut of userTerminals) {
        if (!ut.show) continue;

        const pos = ut.position.getValue(clock.currentTime);
        if (!pos) continue;

        const previousUpdateMs = ut.lastUpdateMs || currentDate.getTime();
        const deltaSeconds = Math.max((currentDate.getTime() - previousUpdateMs) / 1000, 0.016);
        ut.lastUpdateMs = currentDate.getTime();

        let newPos = null;

        if (ut.userTerminalType === 'airborne' && ut.homeLandingStation && ut.destinationLandingStation) {
            newPos = updateAirborneRoute(ut, deltaSeconds);
        } else if (ut.userTerminalType === 'maritime' && ut.originPort && ut.destinationPort) {
            newPos = updateMaritimeRoute(ut, deltaSeconds);
        } else {
            const carto = Cesium.Cartographic.fromCartesian(pos);
            const isMaritime = ut.userTerminalType === "maritime";
            const speedKmh = isMaritime ? MARITIME_SPEED_KMH : AIRBORNE_SPEED_KMH;
            const distanceMeters = (speedKmh * 1000 / 3600) * deltaSeconds;
            const lonStepRadians = distanceMeters / Math.max(Cesium.Ellipsoid.WGS84.maximumRadius * Math.cos(carto.latitude), 1);
            const latJitterRadians = Cesium.Math.toRadians((Math.random() - 0.5) * (isMaritime ? 0.01 : 0.03));
            const newLongitude = carto.longitude + lonStepRadians;
            const newLatitude = carto.latitude + latJitterRadians;
            const newAltitude = isMaritime ? 20 : 11000;
            newPos = Cesium.Cartesian3.fromRadians(newLongitude, newLatitude, newAltitude);
        }

        const vel = Cesium.Cartesian3.subtract(newPos, pos, new Cesium.Cartesian3());

        ut.position = new Cesium.ConstantPositionProperty(newPos);
        ut.velocity = vel;

        indexUTEntity(ut, newPos);
    }
}

export function toggleUTVisibility() {
    utVisible = !utVisible;
    for (let ut of userTerminals) {
        ut.show = utVisible;
    }
    if (!utVisible) {
        selectedUT = null;
    }
    return utVisible;
}

export function updateUTCounter() {
    const counter = document.getElementById("utCount");
    if (!counter) return;

    const air = userTerminals.filter(u => u.userTerminalType === "airborne").length;
    const sea = userTerminals.filter(u => u.userTerminalType === "maritime").length;
    counter.textContent = `Airborne: ${air} | Maritime: ${sea}`;
}

function cartesianToGeo(pos) {
    const carto = Cesium.Ellipsoid.WGS84.cartesianToCartographic(pos);
    return {
        lon: Cesium.Math.toDegrees(carto.longitude).toFixed(2),
        lat: Cesium.Math.toDegrees(carto.latitude).toFixed(2),
        altKm: (carto.height / 1000).toFixed(2)
    };
}

function speedFromVelocity(ut) {
    const speed = Cesium.Cartesian3.magnitude(ut.velocity || Cesium.Cartesian3.ZERO);
    return (speed * 3.6).toFixed(1); // m/s to km/h
}

export function getUTSpatialSummary() {
    return {
        resolution: utSpatialIndex.resolution,
        indexedCount: utSpatialIndex.size(),
        cells: utSpatialIndex.aggregateCounts()
    };
}

export function getNearbyUTs(lat, lon, ringSize = 1) {
    return utSpatialIndex.queryNearby(lat, lon, ringSize);
}

export function nearestSatelliteForUT(ut, constellation, currentTime) {
    if (!constellation?.satellites?.length || !ut?.position) return null;

    const utPos = ut.position.getValue(currentTime);
    if (!utPos) return null;

    let nearest = null;
    let bestDistance = Number.POSITIVE_INFINITY;

    constellation.satellites.forEach(sat => {
        const satPos = sat.entity.position.getValue(currentTime);
        if (!satPos) return;
        const distance = Cesium.Cartesian3.distance(utPos, satPos) / 1000; // km
        if (distance < bestDistance) {
            bestDistance = distance;
            nearest = { id: sat.name, distanceKm: distance, entity: sat.entity };
        }
    });

    return nearest;
}

export function describeUT(ut, clock, constellation) {
    if (!ut) return "UT unavailable";

    const pos = ut.position.getValue(clock.currentTime);
    if (!pos) return `${ut.name}: position unknown`;

    const geo = cartesianToGeo(pos);
    const speed = speedFromVelocity(ut);
    const nearest = nearestSatelliteForUT(ut, constellation, clock.currentTime);
    const visibility = ut.show ? "visible" : "hidden";
    const source = ut.trackSource ? `source ${ut.trackSource}` : "simulated";
    const h3Cell = ut.utH3Cell ? `, h3 ${ut.utH3Cell}` : "";
    const home = ut.homeLandingStation ? `, home ${ut.homeLandingStation.name}` : "";
    const destination = ut.destinationLandingStation ? `, dest ${ut.destinationLandingStation.name}` : "";
    const routeConstellation = ut.routeConstellation ? `, route constellation ${ut.routeConstellation}` : "";
    const originBase = ut.originBase ? `, origin ${ut.originBase.city} (${ut.originBase.code})` : "";
    const destinationBase = ut.destinationBase ? `, destination ${ut.destinationBase.city} (${ut.destinationBase.code})` : "";
    const originPort = ut.originPort ? `, origin port ${ut.originPort.city} (${ut.originPort.code})` : "";
    const destinationPort = ut.destinationPort ? `, destination port ${ut.destinationPort.city} (${ut.destinationPort.code})` : "";

    let line = `${ut.name} (${ut.userTerminalType}): ${visibility}, lat ${geo.lat} deg, lon ${geo.lon} deg, alt ${geo.altKm} km, speed ${speed} km/h, ${source}${h3Cell}${home}${destination}${routeConstellation}${originBase}${destinationBase}${originPort}${destinationPort}`;
    if (nearest) {
        line += `, nearest sat ${nearest.id} (${nearest.distanceKm.toFixed(1)} km)`;
    }

    const routeSummary = getUTRouteSummary(ut.id);
    if (routeSummary) {
        const relayText = routeSummary.relaySatellites.length
            ? routeSummary.relaySatellites.join(' -> ')
            : 'none';
        line += `, route serving ${routeSummary.servingSatellite}, relays ${relayText}, landing ${routeSummary.landingStation || 'none'}, hops ${routeSummary.hopCount}`;
    }

    return line;
}

export function setupUTClick(viewer, constellation) {
    const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);

    handler.setInputAction(click => {
        const picked = viewer.scene.pick(click.position);
        const entity = picked?.id;
        if (!entity?.isUserTerminal) return;

        selectedUT = entity;
        playUTClickSound();

        const utPanel = document.getElementById("utInfo");
        if (utPanel) {
            utPanel.innerText = describeUT(entity, viewer.clock, constellation);
        }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
}
