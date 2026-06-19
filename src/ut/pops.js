import { createSpatialIndex } from '/src/h3/spatialIndex.js';
import { H3_RESOLUTIONS } from '/src/h3/spatialConfig.js';

const popSites = {
    Starlink: [
        { name: 'Los Angeles POP, USA', lat: 34.0522, lon: -118.2437 },
        { name: 'Chicago POP, USA', lat: 41.8781, lon: -87.6298 },
        { name: 'London POP, GBR', lat: 51.5074, lon: -0.1278 },
        { name: 'Frankfurt POP, DEU', lat: 50.1109, lon: 8.6821 }
    ],
    Kuiper: [
        { name: 'Seattle POP, USA', lat: 47.6062, lon: -122.3321 },
        { name: 'Ashburn POP, USA', lat: 39.0438, lon: -77.4874 },
        { name: 'Dublin POP, IRL', lat: 53.3498, lon: -6.2603 },
        { name: 'Singapore POP, SGP', lat: 1.3521, lon: 103.8198 }
    ],
    Galileo: [
        { name: 'Munich POP, DEU', lat: 48.1351, lon: 11.5820 },
        { name: 'Rome POP, ITA', lat: 41.9028, lon: 12.4964 },
        { name: 'Paris POP, FRA', lat: 48.8566, lon: 2.3522 }
    ],
    GPS: [
        { name: 'Denver POP, USA', lat: 39.7392, lon: -104.9903 },
        { name: 'Honolulu POP, USA', lat: 21.3069, lon: -157.8583 },
        { name: 'London POP, GBR', lat: 51.5074, lon: -0.1278 }
    ],
    GLONASS: [
        { name: 'Moscow POP, RUS', lat: 55.7558, lon: 37.6173 },
        { name: 'Novosibirsk POP, RUS', lat: 55.0084, lon: 82.9357 },
        { name: 'Vladivostok POP, RUS', lat: 43.1155, lon: 131.8855 }
    ]
};

const popSpatialIndexes = new Map();

function getPopAssetId(constellationName, idx) {
    return `pop_${constellationName}_${idx}`;
}

function buildPopSpatialIndex(constellationName) {
    if (popSpatialIndexes.has(constellationName)) {
        return popSpatialIndexes.get(constellationName);
    }

    const index = createSpatialIndex({ resolution: H3_RESOLUTIONS.pops });
    const sites = popSites[constellationName] || [];

    sites.forEach((site, idx) => {
        index.indexAsset({
            id: getPopAssetId(constellationName, idx),
            type: 'pop',
            constellation: constellationName,
            name: site.name,
            lat: site.lat,
            lon: site.lon,
            metadata: { originalIndex: idx }
        });
    });

    popSpatialIndexes.set(constellationName, index);
    return index;
}

export function getPopSites(constellationName) {
    return popSites[constellationName] || [];
}

export function getPopSpatialIndex(constellationName) {
    return buildPopSpatialIndex(constellationName);
}

export function getNearbyPops(constellationName, lat, lon, ringSize = 1) {
    const index = buildPopSpatialIndex(constellationName);
    return index.queryNearby(lat, lon, ringSize);
}

export function getPopSpatialSummary(constellationName) {
    const index = buildPopSpatialIndex(constellationName);
    return {
        constellation: constellationName,
        resolution: index.resolution,
        indexedCount: index.size(),
        cells: index.aggregateCounts()
    };
}
