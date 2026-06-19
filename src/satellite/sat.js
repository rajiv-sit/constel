// -------------------------------------------------------
// Satellite Module
// -------------------------------------------------------
import * as satellite from 'https://cdn.jsdelivr.net/npm/satellite.js@5.0.0/+esm';
import { playClickSound } from '/src/network/sound.js';
import { getGroundCandidates } from '/src/h3/groundCandidates.js';
import { H3_DEBUG_LIMITS } from '/src/h3/spatialConfig.js';
import { renderGroundCandidateOverlay, clearH3Overlay } from '/src/h3/h3Overlay.js';

// ==================== Satellite Classes ====================

const ORBIT_MINUTES_BY_CONSTELLATION = {
    GPS: 90,
    Galileo: 90,
    GLONASS: 90,
    Kuiper: 45,
    Starlink: 20
};

const ESTIMATOR_LABELS = {
    'sgp4': 'SGP4',
    'skyfield': 'Skyfield',
    'orekit': 'Orekit',
    'kalman-ekf': 'Kalman EKF',
    'kalman-ukf': 'Kalman UKF'
};

const COVARIANCE_VISUALS = {
    'skyfield': {
        uncertaintyKm: 3,
        pixelSize: 34,
        label: 'Skyfield uncertainty'
    },
    'orekit': {
        uncertaintyKm: 1,
        pixelSize: 28,
        label: 'Orekit covariance'
    },
    'kalman-ekf': {
        uncertaintyKm: 0.5,
        pixelSize: 24,
        label: 'Kalman EKF covariance'
    },
    'kalman-ukf': {
        uncertaintyKm: 0.4,
        pixelSize: 22,
        label: 'Kalman UKF covariance'
    }
};

/* istanbul ignore next */
function formatEstimatorPreference(estimatorPreference) {
    return ESTIMATOR_LABELS[estimatorPreference] || estimatorPreference || 'SGP4';
}

/* istanbul ignore next */
function getCovarianceVisual(estimatorPreference) {
    return COVARIANCE_VISUALS[estimatorPreference] || null;
}

export class Satellite {
    constructor(name, tle1, tle2, options = {}) {
        this.name = name;
        this.tle1 = tle1;
        this.tle2 = tle2;
        this.estimatorPreference = options.estimatorPreference || 'sgp4';

        this.satrec = satellite.twoline2satrec(tle1, tle2);
        this.entity = null;
        this.covarianceEntity = null;
        this.customOrbit = [];
    }

    /* istanbul ignore next */
    setEstimatorPreference(estimatorPreference) {
        this.estimatorPreference = estimatorPreference;
        if (this.entity?.userData) {
            this.entity.userData.estimatorPreference = estimatorPreference;
        }
        this.updateCovarianceVisual();
    }

    /* istanbul ignore next */
    updateCovarianceVisual() {
        if (!this.covarianceEntity) return;

        const visual = getCovarianceVisual(this.estimatorPreference);
        this.covarianceEntity.show = Boolean(visual);

        if (visual) {
            this.covarianceEntity.name = `${this.name} ${visual.label}`;
            this.covarianceEntity.description =
                `${visual.label}: ${visual.uncertaintyKm} km nominal uncertainty. ` +
                'The gray halo is centered on the propagated mean state.';
            this.covarianceEntity.point.pixelSize = visual.pixelSize;
        }
    }

    /* istanbul ignore next */
    showCovarianceVisual(viewer) {
        const visual = getCovarianceVisual(this.estimatorPreference);
        if (!visual || !this.entity) return;

        if (!this.covarianceEntity) {
            this.covarianceEntity = viewer.entities.add({
                id: `${this.name}-covariance`,
                name: `${this.name} ${visual.label}`,
                position: this.entity.position,
                point: {
                    pixelSize: visual.pixelSize,
                    color: Cesium.Color.GRAY.withAlpha(0.28),
                    outline: true,
                    outlineColor: Cesium.Color.LIGHTGRAY.withAlpha(0.65),
                    outlineWidth: 2,
                    disableDepthTestDistance: Number.POSITIVE_INFINITY,
                    scaleByDistance: new Cesium.NearFarScalar(3e5, 1.0, 2e6, 0.45)
                },
                isCovarianceVolume: true
            });
        }

        this.updateCovarianceVisual();
    }

    /* istanbul ignore next */
    hideCovarianceVisual(viewer) {
        if (!this.covarianceEntity) return;

        viewer.entities.remove(this.covarianceEntity);
        this.covarianceEntity = null;
    }

    computeOrbit(minutes = 90, startTime = new Date()) {
        this.customOrbit = [];
        for (let m = 0; m <= minutes; m++) {
            const date = new Date(startTime.getTime() + m * 60000);
            const eci = satellite.propagate(this.satrec, date);
            if (!eci.position) continue;

            const gmst = satellite.gstime(date);
            const geo = satellite.eciToGeodetic(eci.position, gmst);

            const cart = Cesium.Cartesian3.fromDegrees(
                Cesium.Math.toDegrees(geo.longitude),
                Cesium.Math.toDegrees(geo.latitude),
                geo.height * 1000
            );
            this.customOrbit.push(cart);
        }
    }

    addToViewer(viewer) {
        this.entity = viewer.entities.add({
            id: this.name,
            name: this.name,
            point: { color: Cesium.Color.RED, pixelSize: 6 },
            label: {
                text: this.name,
                font: "12px sans-serif",
                fillColor: Cesium.Color.LIME,
                show: true,
                showBackground: true,
                backgroundColor: Cesium.Color.fromAlpha(Cesium.Color.BLACK, 0.5),
                pixelOffset: new Cesium.Cartesian2(0, -12),
                verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
                disableDepthTestDistance: Number.POSITIVE_INFINITY,
                eyeOffset: new Cesium.Cartesian3(0, 0, -20),
                scaleByDistance: new Cesium.NearFarScalar(3e5, 1.2, 2e6, 0.0),
                translucencyByDistance: new Cesium.NearFarScalar(3e5, 1.0, 2e6, 0.1),
                distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0.0, 2000000.0)
            },
            customOrbit: this.customOrbit,
            userData: {
                satrec: this.satrec,
                estimatorPreference: this.estimatorPreference
            },
            isMySatellite: true
        });

    }

    updatePosition(currentDate) {
        const eci = satellite.propagate(this.satrec, currentDate);
        if (!eci.position || !this.entity) return;

        const gmst = satellite.gstime(currentDate);
        const geo = satellite.eciToGeodetic(eci.position, gmst);

        const cart = Cesium.Cartesian3.fromDegrees(
            Cesium.Math.toDegrees(geo.longitude),
            Cesium.Math.toDegrees(geo.latitude),
            geo.height * 1000
        );

        this.entity.position = new Cesium.ConstantPositionProperty(cart);
        if (this.covarianceEntity) {
            this.covarianceEntity.position = new Cesium.ConstantPositionProperty(cart);
        }
    }
}

export class KuiperSatellite extends Satellite {
    computeOrbit(minutes = 90) {
        super.computeOrbit(minutes, new Date());
    }
}

export class StarlinkSatellite extends Satellite {}

// ==================== Constellation Manager ====================

export class Constellation {
    constructor(viewer) {
        this.viewer = viewer;
        this.satellites = [];
        this.prevPos = null;
        this.prevTime = null;
        this.highlightedOrbit = null;
        this.currentSat = null;
        this.estimatorPreference = 'sgp4';
        this.lastHighlightedInfoUpdateMs = 0;
        this.lastCandidateOverlayUpdateMs = 0;
    }

    /* istanbul ignore next */
    setEstimatorPreference(estimatorPreference) {
        this.estimatorPreference = estimatorPreference;
        this.satellites.forEach(sat => sat.setEstimatorPreference(estimatorPreference));
        if (this.currentSat) {
            if (getCovarianceVisual(estimatorPreference)) {
                this.currentSat.showCovarianceVisual(this.viewer);
            } else {
                this.currentSat.hideCovarianceVisual(this.viewer);
            }
        }
    }

    async fetchTLEText(url, timeoutMs = 10000) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

        try {
            const response = await fetch(url, {
                signal: controller.signal,
                cache: "no-store"
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status} while fetching ${url}`);
            }

            const text = await response.text();
            if (!text || !text.trim()) {
                throw new Error(`Empty TLE response from ${url}`);
            }

            return text;
        } finally {
            clearTimeout(timeoutId);
        }
    }

    async fetchTLEFromSources(urls, selected) {
        let lastError = null;

        for (const url of urls) {
            try {
                document.getElementById("status").innerText = `Fetching live ${selected} data...`;
                return await this.fetchTLEText(url);
            } catch (error) {
                lastError = error;
                console.warn(`Failed to fetch ${selected} from ${url}:`, error);
            }
        }

        throw lastError || new Error(`Unable to fetch live ${selected} data`);
    }

    async loadFromTLE(urls, SatelliteClass, selected) {
        const sourceList = Array.isArray(urls) ? urls : [urls];
        const text = await this.fetchTLEFromSources(sourceList, selected);
        const lines = text
            .split(/\r?\n/)
            .map(line => line.trim())
            .filter(line => line !== "");

        if (lines.length < 3) {
            throw new Error(`Invalid TLE payload for ${selected}`);
        }

        this.clearAll();
        document.getElementById("status").innerText = `Rendering ${selected} satellites...`;

        const orbitMinutes = ORBIT_MINUTES_BY_CONSTELLATION[selected] ?? 45;
        const validTriplets = [];
        for (let i = 0; i + 2 < lines.length; i += 3) {
            const name = lines[i];
            const tle1 = lines[i + 1];
            const tle2 = lines[i + 2];

            if (!tle1.startsWith("1 ") || !tle2.startsWith("2 ")) {
                continue;
            }

            validTriplets.push([name, tle1, tle2]);
        }

        for (let i = 0; i < validTriplets.length; i++) {
            const [name, tle1, tle2] = validTriplets[i];
            const sat = new SatelliteClass(name, tle1, tle2, {
                estimatorPreference: this.estimatorPreference
            });
            sat.computeOrbit(orbitMinutes);
            sat.addToViewer(this.viewer);
            this.satellites.push(sat);

            if ((i + 1) % 5 === 0 || i === validTriplets.length - 1) {
                document.getElementById("status").innerText =
                    `Rendering ${selected} satellites... ${this.satellites.length}/${validTriplets.length}`;
                await new Promise(resolve => requestAnimationFrame(resolve));
            }
        }

        if (this.satellites.length === 0) {
            throw new Error(`No valid satellites found for ${selected}`);
        }
    }

    async loadSelected(selected) {
        let url = "";
        let Class = Satellite;

        switch (selected) {
            case "Starlink":
                url = "http://localhost:8010/api/tle?group=starlink";
                Class = StarlinkSatellite;
                break;
            case "Kuiper":
                url = "https://celestrak.org/NORAD/elements/gp.php?GROUP=kuiper&FORMAT=tle";
                Class = KuiperSatellite;
                break;
            case "GPS":
                url = "https://celestrak.org/NORAD/elements/gp.php?GROUP=gps-ops&FORMAT=tle";
                break;
            case "Galileo":
                url = "https://celestrak.org/NORAD/elements/gp.php?GROUP=galileo&FORMAT=tle";
                break;
            case "GLONASS":
                url = "https://celestrak.org/NORAD/elements/gp.php?GROUP=glo-ops&FORMAT=tle";
                break;
            default:
                console.error("Unknown constellation:", selected);
                return;
        }

        document.getElementById("status").innerText = `Loading ${selected}...`;
        document.getElementById("satInfo").innerText = "Click a satellite for info";

        await this.loadFromTLE(url, Class, selected);

        document.getElementById("status").innerText =
            `${selected} loaded - ${this.satellites.length} satellites - estimator ${formatEstimatorPreference(this.estimatorPreference)}`;

        this.viewer.trackedEntity = this.satellites[0]?.entity || null;
    }

    updateAll(currentDate) {
        this.satellites.forEach(sat => sat.updatePosition(currentDate));
    }

    clearAll() {
        // Remove satellite entities
        this.satellites.forEach(s => {
            if (s.covarianceEntity) this.viewer.entities.remove(s.covarianceEntity);
            this.viewer.entities.remove(s.entity);
        });
        this.satellites = [];

        // Remove highlighted orbit and reset label
        if (this.highlightedOrbit) {
            this.viewer.entities.remove(this.highlightedOrbit);
            this.highlightedOrbit = null;
        }
        if (this.currentSat?.covarianceEntity) {
            this.currentSat.hideCovarianceVisual(this.viewer);
        }
        if (this.currentSat?.entity?.label) {
            const lbl = this.currentSat.entity.label;
            lbl.show = true;
            lbl.text = this.currentSat.name;
            lbl.fillColor = Cesium.Color.LIME;
            lbl.backgroundColor = Cesium.Color.fromAlpha(Cesium.Color.BLACK, 0.5);
            lbl.scaleByDistance = new Cesium.NearFarScalar(3e5, 1.2, 2e6, 0.0);
            lbl.translucencyByDistance = new Cesium.NearFarScalar(3e5, 1.0, 2e6, 0.1);
            lbl.distanceDisplayCondition = new Cesium.DistanceDisplayCondition(0.0, 2000000.0);
        }
        this.currentSat = null;

        // Reset speed tracking
        this.prevPos = null;
        this.prevTime = null;
    }

    highlightSatellite(satellite) {
        // Remove previous highlight
        if (this.highlightedOrbit) {
            this.viewer.entities.remove(this.highlightedOrbit);
        }
        if (this.currentSat?.covarianceEntity) {
            this.currentSat.hideCovarianceVisual(this.viewer);
        }
        if (this.currentSat?.entity?.label) {
            const lbl = this.currentSat.entity.label;
            lbl.show = true;
            lbl.text = this.currentSat.name;
            lbl.fillColor = Cesium.Color.LIME;
            lbl.backgroundColor = Cesium.Color.fromAlpha(Cesium.Color.BLACK, 0.5);
            lbl.scaleByDistance = new Cesium.NearFarScalar(3e5, 1.2, 2e6, 0.0);
            lbl.translucencyByDistance = new Cesium.NearFarScalar(3e5, 1.0, 2e6, 0.1);
            lbl.distanceDisplayCondition = new Cesium.DistanceDisplayCondition(0.0, 2000000.0);
        }

        // Add new orbit polyline
        this.highlightedOrbit = this.viewer.entities.add({
            polyline: {
                positions: satellite.customOrbit,
                width: 2,
                material: Cesium.Color.CYAN,
                clampToGround: false
            },
            satelliteId: satellite.entity.id
        });

        // Reset speed tracking for highlighted
        this.prevPos = null;
        this.prevTime = null;
        this.lastHighlightedInfoUpdateMs = 0;
        this.lastCandidateOverlayUpdateMs = 0;
        this.currentSat = satellite;
        satellite.showCovarianceVisual(this.viewer);
    }

    updateHighlightedInfo(viewer, currentDate) {
        if (!this.highlightedOrbit || !this.highlightedOrbit.satelliteId) return;

        const updateMs = currentDate.getTime();
        if (this.lastHighlightedInfoUpdateMs && updateMs - this.lastHighlightedInfoUpdateMs < 500) {
            return;
        }
        this.lastHighlightedInfoUpdateMs = updateMs;

        const sat = this.satellites.find(s => s.entity.id === this.highlightedOrbit.satelliteId);
        if (!sat) return;

        const pos = sat.entity.position.getValue(viewer.clock.currentTime);
        if (!pos) return;

        const carto = Cesium.Ellipsoid.WGS84.cartesianToCartographic(pos);
        const lon = Cesium.Math.toDegrees(carto.longitude).toFixed(2);
        const lat = Cesium.Math.toDegrees(carto.latitude).toFixed(2);
        const alt = (carto.height / 1000).toFixed(2);

        let speedKmh = 0;
        const now = currentDate.getTime();
        if (this.prevPos && this.prevTime) {
            const distanceMeters = Cesium.Cartesian3.distance(this.prevPos, pos);
            const dtHours = (now - this.prevTime) / (1000 * 3600);
            if (dtHours > 0) speedKmh = (distanceMeters / 1000) / dtHours;
        }

        this.prevPos = Cesium.Cartesian3.clone(pos);
        this.prevTime = now;

        const selectedConstellation = document.getElementById("constellationSelect")?.value || "GPS";
        const candidates = getGroundCandidates(selectedConstellation, Number(lat), Number(lon), {
            maxLanding: H3_DEBUG_LIMITS.candidateList,
            maxPops: H3_DEBUG_LIMITS.candidateList,
            maxUTs: H3_DEBUG_LIMITS.candidateList
        });

        const landingSummary = candidates.landing.candidates.length
            ? candidates.landing.candidates.map(candidate => `${candidate.name} (${candidate.distanceKm.toFixed(1)} km)`).join('\n')
            : 'None';
        const popSummary = candidates.pops.candidates.length
            ? candidates.pops.candidates.map(candidate => `${candidate.name} (${candidate.distanceKm.toFixed(1)} km)`).join('\n')
            : 'None';
        const utSummary = candidates.uts.candidates.length
            ? candidates.uts.candidates.map(candidate => `${candidate.name || candidate.metadata?.name || candidate.id} (${candidate.distanceKm.toFixed(1)} km)`).join('\n')
            : 'None';
        const covarianceVisual = getCovarianceVisual(sat.estimatorPreference);
        const covarianceSummary = covarianceVisual
            ? `${covarianceVisual.label}: ${covarianceVisual.uncertaintyKm} km nominal`
            : 'Not available for selected estimator';
        const labelText =
            `ID: ${sat.name}\nEstimator: ${formatEstimatorPreference(sat.estimatorPreference)}\nCovariance: ${covarianceSummary}\nLon: ${lon} deg\nLat: ${lat} deg\nAlt: ${alt} km\nSpeed: ${speedKmh.toFixed(2)} km/h\n\nLanding H3: ${candidates.landing.originCell}\n${landingSummary}\n\nPOP H3: ${candidates.pops.originCell}\n${popSummary}\n\nUT H3: ${candidates.uts.originCell}\n${utSummary}`;

        if (!this.lastCandidateOverlayUpdateMs || updateMs - this.lastCandidateOverlayUpdateMs >= 5000) {
            renderGroundCandidateOverlay(viewer, candidates, {
                lat: Number(lat),
                lon: Number(lon),
                alt: carto.height,
                type: 'satellite',
                label: sat.name || 'Selected Satellite'
            });
            this.lastCandidateOverlayUpdateMs = updateMs;
        }
        document.getElementById("satInfo").innerText = labelText;

        if (sat.entity?.label) {
            const lbl = sat.entity.label;
            lbl.show = true;
            lbl.text = labelText;
            lbl.fillColor = Cesium.Color.CYAN;
            lbl.showBackground = true;
            lbl.backgroundColor = Cesium.Color.fromAlpha(Cesium.Color.BLACK, 0.6);
            lbl.pixelOffset = new Cesium.Cartesian2(0, -12);
            lbl.verticalOrigin = Cesium.VerticalOrigin.BOTTOM;
            lbl.disableDepthTestDistance = Number.POSITIVE_INFINITY;
            lbl.scaleByDistance = undefined;
            lbl.translucencyByDistance = undefined;
            lbl.distanceDisplayCondition = undefined;
            lbl.eyeOffset = new Cesium.Cartesian3(0, 0, -30);
        }
    }
}

// ==================== Satellite Click Handling ====================

export function setupSatelliteClick(viewer, constellation) {
    const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);

    handler.setInputAction(click => {
        const picked = viewer.scene.pick(click.position);
        const entity = picked?.id || null;

        if (!entity?.isMySatellite) {
            // Remove orbit if clicked outside
            if (constellation.highlightedOrbit) {
                viewer.entities.remove(constellation.highlightedOrbit);
                constellation.highlightedOrbit = null;
            }
            if (constellation.currentSat?.covarianceEntity) {
                constellation.currentSat.hideCovarianceVisual(viewer);
            }
            clearH3Overlay(viewer);
            if (constellation.currentSat?.entity?.label) {
                const lbl = constellation.currentSat.entity.label;
                lbl.show = true;
                lbl.text = constellation.currentSat.name;
                lbl.fillColor = Cesium.Color.LIME;
                lbl.backgroundColor = Cesium.Color.fromAlpha(Cesium.Color.BLACK, 0.5);
                lbl.scaleByDistance = new Cesium.NearFarScalar(3e5, 1.2, 2e6, 0.0);
                lbl.translucencyByDistance = new Cesium.NearFarScalar(3e5, 1.0, 2e6, 0.1);
                lbl.distanceDisplayCondition = new Cesium.DistanceDisplayCondition(0.0, 2000000.0);
            }
            constellation.prevPos = null;
            constellation.prevTime = null;
            constellation.currentSat = null;
            return;
        }

        const sat = constellation.satellites.find(s => s.entity.id === entity.id);
        if (!sat) return;

        playClickSound();

        // Highlight this satellite
        constellation.highlightSatellite(sat);

        // Immediately update info
        constellation.updateHighlightedInfo(viewer, new Date());
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
}
