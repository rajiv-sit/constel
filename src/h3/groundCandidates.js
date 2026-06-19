import { getNearbyLandingSites } from '/src/ut/lands.js';
import { getNearbyPops } from '/src/ut/pops.js';
import { getNearbyUTs } from '/src/ut/ut.js';
import { H3_QUERY_DEFAULTS } from '/src/h3/spatialConfig.js';

function haversineKm(lat1, lon1, lat2, lon2) {
    const toRad = deg => deg * Math.PI / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function sortByDistance(lat, lon, assets) {
    return assets
        .map(asset => ({
            ...asset,
            distanceKm: haversineKm(lat, lon, asset.lat, asset.lon)
        }))
        .sort((a, b) => a.distanceKm - b.distanceKm);
}

function filterByMaxDistance(assets, maxDistanceKm) {
    if (typeof maxDistanceKm !== 'number' || maxDistanceKm <= 0) {
        return assets;
    }
    return assets.filter(asset => asset.distanceKm <= maxDistanceKm);
}

export function getGroundCandidates(constellationName, lat, lon, options = {}) {
    const {
        landingRingSize = H3_QUERY_DEFAULTS.landingRingSize,
        popRingSize = H3_QUERY_DEFAULTS.popRingSize,
        utRingSize = H3_QUERY_DEFAULTS.utRingSize,
        maxLanding = H3_QUERY_DEFAULTS.maxLanding,
        maxPops = H3_QUERY_DEFAULTS.maxPops,
        maxUTs = H3_QUERY_DEFAULTS.maxUTs,
        maxLandingDistanceKm = H3_QUERY_DEFAULTS.maxLandingDistanceKm,
        maxPopDistanceKm = H3_QUERY_DEFAULTS.maxPopDistanceKm,
        maxUTDistanceKm = H3_QUERY_DEFAULTS.maxUTDistanceKm,
        excludeUTId = null
    } = options;

    const landingQuery = getNearbyLandingSites(constellationName, lat, lon, landingRingSize);
    const popQuery = getNearbyPops(constellationName, lat, lon, popRingSize);
    const utQuery = getNearbyUTs(lat, lon, utRingSize);

    const landingCandidates = filterByMaxDistance(
        sortByDistance(lat, lon, landingQuery.results),
        maxLandingDistanceKm
    ).slice(0, maxLanding);
    const popCandidates = filterByMaxDistance(
        sortByDistance(lat, lon, popQuery.results),
        maxPopDistanceKm
    ).slice(0, maxPops);
    const utCandidates = filterByMaxDistance(
        sortByDistance(
            lat,
            lon,
            excludeUTId ? utQuery.results.filter(candidate => candidate.id !== excludeUTId) : utQuery.results
        ),
        maxUTDistanceKm
    ).slice(0, maxUTs);

    return {
        queryPoint: { lat, lon },
        landing: {
            originCell: landingQuery.originCell,
            searchedCells: landingQuery.nearbyCells,
            candidates: landingCandidates
        },
        pops: {
            originCell: popQuery.originCell,
            searchedCells: popQuery.nearbyCells,
            candidates: popCandidates
        },
        uts: {
            originCell: utQuery.originCell,
            searchedCells: utQuery.nearbyCells,
            candidates: utCandidates
        }
    };
}

export function getLandingCandidatesForSatellite(constellationName, lat, lon, options = {}) {
    return getGroundCandidates(constellationName, lat, lon, options).landing;
}

export function getPopCandidatesForSatellite(constellationName, lat, lon, options = {}) {
    return getGroundCandidates(constellationName, lat, lon, options).pops;
}

export function getUTCandidatesForPoint(lat, lon, options = {}) {
    const {
        utRingSize = H3_QUERY_DEFAULTS.utRingSize,
        maxUTs = H3_QUERY_DEFAULTS.maxUTs,
        maxUTDistanceKm = H3_QUERY_DEFAULTS.maxUTDistanceKm
    } = options;
    const utQuery = getNearbyUTs(lat, lon, utRingSize);

    return {
        originCell: utQuery.originCell,
        searchedCells: utQuery.nearbyCells,
        candidates: filterByMaxDistance(
            sortByDistance(lat, lon, utQuery.results),
            maxUTDistanceKm
        ).slice(0, maxUTs)
    };
}
