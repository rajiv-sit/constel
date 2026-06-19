import { createSpatialIndex } from '/src/h3/spatialIndex.js';
import { getGroundCandidates } from '/src/h3/groundCandidates.js';

function assert(condition, message) {
    if (!condition) {
        throw new Error(message);
    }
}

function runSpatialIndexChecks() {
    const index = createSpatialIndex({ resolution: 6 });

    index.indexAsset({ id: 'a', type: 'landing', lat: 40.0, lon: -74.0 });
    index.indexAsset({ id: 'b', type: 'landing', lat: 40.1, lon: -74.1 });

    assert(index.size() === 2, 'Spatial index should contain 2 assets');

    const nearby = index.queryNearby(40.0, -74.0, 1);
    assert(Array.isArray(nearby.results), 'Nearby query should return results array');
    assert(nearby.results.length >= 1, 'Nearby query should return at least one asset');

    index.updateAsset({ id: 'a', type: 'landing', lat: 41.0, lon: -75.0 });
    assert(index.getAssetCell('a'), 'Updated asset should still have an H3 cell');

    index.removeAsset('b');
    assert(index.size() === 1, 'Spatial index should contain 1 asset after removal');
}

function runCandidateChecks() {
    const candidates = getGroundCandidates('GPS', 38.8, -104.8, {
        maxLanding: 3,
        maxPops: 3,
        maxUTs: 3
    });

    assert(candidates.landing, 'Landing candidates should exist');
    assert(candidates.pops, 'POP candidates should exist');
    assert(candidates.uts, 'UT candidates should exist');
    assert(Array.isArray(candidates.landing.candidates), 'Landing candidates should be an array');
    assert(Array.isArray(candidates.pops.candidates), 'POP candidates should be an array');
    assert(Array.isArray(candidates.uts.candidates), 'UT candidates should be an array');
}

export function runValidationHarness() {
    const results = [];

    try {
        runSpatialIndexChecks();
        results.push('Spatial index checks: PASS');
    } catch (error) {
        results.push(`Spatial index checks: FAIL - ${error.message}`);
    }

    try {
        runCandidateChecks();
        results.push('Candidate checks: PASS');
    } catch (error) {
        results.push(`Candidate checks: FAIL - ${error.message}`);
    }

    return results;
}
