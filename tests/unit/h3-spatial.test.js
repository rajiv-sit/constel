import { H3_QUERY_DEFAULTS, H3_RESOLUTIONS, H3_DEBUG_LIMITS } from '../../common/constants/h3.js';
import { createSpatialIndex } from '../../src/h3/spatialIndex.js';
import { getLandingSpatialSummary, getNearbyLandingSites } from '../../src/ut/lands.js';
import { getPopSpatialSummary, getNearbyPops } from '../../src/ut/pops.js';
import {
    getGroundCandidates,
    getLandingCandidatesForSatellite,
    getPopCandidatesForSatellite,
    getUTCandidatesForPoint
} from '../../src/h3/groundCandidates.js';

describe('H3 common constants', () => {
    test('centralizes H3 resolution and query defaults', () => {
        expect(H3_RESOLUTIONS).toEqual({ landing: 6, pops: 6, uts: 7 });
        expect(H3_QUERY_DEFAULTS.maxLanding).toBeGreaterThan(0);
        expect(H3_QUERY_DEFAULTS.maxPops).toBeGreaterThan(0);
        expect(H3_QUERY_DEFAULTS.maxUTs).toBeGreaterThan(0);
        expect(H3_DEBUG_LIMITS.summaryCells).toBeGreaterThan(0);
    });

    test('exports immutable H3 defaults', () => {
        expect(Object.isFrozen(H3_RESOLUTIONS)).toBe(true);
        expect(Object.isFrozen(H3_QUERY_DEFAULTS)).toBe(true);
        expect(Object.isFrozen(H3_DEBUG_LIMITS)).toBe(true);
    });
});

describe('H3 spatial index', () => {
    test('indexes, queries, updates, removes, and clears assets', () => {
        const index = createSpatialIndex({ resolution: 2 });
        const firstAsset = { id: 'asset-1', lat: 40, lon: -105, name: 'First' };
        const firstCell = index.indexAsset(firstAsset);

        expect(firstCell).toBeTruthy();
        expect(index.size()).toBe(1);
        expect(index.getAssetCell('asset-1')).toBe(firstCell);
        expect(index.queryCell(firstCell)[0]).toMatchObject({ id: 'asset-1', h3Cell: firstCell });

        const nearby = index.queryNearby(40, -105, 1);
        expect(nearby.originCell).toBe(firstCell);
        expect(nearby.nearbyCells).toContain(firstCell);
        expect(nearby.results.some(asset => asset.id === 'asset-1')).toBe(true);

        const secondCell = index.updateAsset({ ...firstAsset, lat: -20, lon: 130 });
        expect(secondCell).not.toBe(firstCell);
        expect(index.queryCell(firstCell)).toHaveLength(0);
        expect(index.getAssetCell('asset-1')).toBe(secondCell);

        expect(index.aggregateCounts()).toEqual([
            expect.objectContaining({ cell: secondCell, count: 1 })
        ]);
        expect(index.removeAsset('asset-1')).toBe(true);
        expect(index.removeAsset('missing')).toBe(false);
        expect(index.size()).toBe(0);

        index.indexAsset({ id: 'asset-2', lat: 0, lon: 0 });
        index.clear();
        expect(index.size()).toBe(0);
    });

    test('rejects malformed assets deterministically', () => {
        const index = createSpatialIndex({ resolution: 3 });

        expect(index.indexAsset(null)).toBeNull();
        expect(index.indexAsset({ id: 'missing-lat', lon: 0 })).toBeNull();
        expect(index.indexAsset({ id: 'missing-lon', lat: 0 })).toBeNull();
        expect(index.indexAsset({ lat: 0, lon: 0 })).toBeNull();
        expect(index.size()).toBe(0);
    });
});

describe('H3 ground-side candidates', () => {
    test('summarizes landing stations and POPs through shared H3 indexes', () => {
        const landingSummary = getLandingSpatialSummary('GPS');
        const popSummary = getPopSpatialSummary('GPS');

        expect(landingSummary).toMatchObject({
            constellation: 'GPS',
            resolution: H3_RESOLUTIONS.landing,
            indexedCount: 3
        });
        expect(landingSummary.cells.length).toBeGreaterThan(0);

        expect(popSummary).toMatchObject({
            constellation: 'GPS',
            resolution: H3_RESOLUTIONS.pops,
            indexedCount: 3
        });
        expect(popSummary.cells.length).toBeGreaterThan(0);
    });

    test('queries nearby landing stations and POPs', () => {
        const landing = getNearbyLandingSites('GPS', 38.8339, -104.8214, 1);
        const pops = getNearbyPops('GPS', 39.7392, -104.9903, 1);

        expect(landing.results.some(asset => asset.name.includes('Colorado Springs'))).toBe(true);
        expect(pops.results.some(asset => asset.name.includes('Denver'))).toBe(true);
    });

    test('returns sorted and bounded ground candidates', () => {
        const candidates = getGroundCandidates('GPS', 39.7392, -104.9903, {
            maxLanding: 1,
            maxPops: 1,
            maxUTs: 1,
            landingRingSize: 60,
            popRingSize: 60,
            maxLandingDistanceKm: 1000,
            maxPopDistanceKm: 1000
        });

        expect(candidates.queryPoint).toEqual({ lat: 39.7392, lon: -104.9903 });
        expect(candidates.landing.candidates).toHaveLength(1);
        expect(candidates.landing.candidates[0].name).toContain('Colorado Springs');
        expect(candidates.pops.candidates).toHaveLength(1);
        expect(candidates.pops.candidates[0].name).toContain('Denver');
        expect(candidates.uts.candidates).toHaveLength(0);
    });

    test('exposes satellite-specific candidate wrappers', () => {
        expect(getLandingCandidatesForSatellite('GPS', 38.8339, -104.8214).candidates.length).toBeGreaterThan(0);
        expect(getPopCandidatesForSatellite('GPS', 39.7392, -104.9903).candidates.length).toBeGreaterThan(0);
        expect(getUTCandidatesForPoint(0, 0).candidates).toEqual([]);
    });
});
