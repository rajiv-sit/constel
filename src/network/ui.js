import { toggleUTVisibility, updateUTCounter, describeUT, selectedUT, isUTVisible } from '/src/ut/ut.js';
import { playClickSound } from '/src/network/sound.js';
import { viewer } from '/src/core/cesium.js';
import { getGroundCandidates } from '/src/h3/groundCandidates.js';
import { H3_DEBUG_LIMITS } from '/src/h3/spatialConfig.js';
import { renderGroundCandidateOverlay, clearH3Overlay } from '/src/h3/h3Overlay.js';

function formatCandidateList(title, candidates) {
    if (!candidates.length) {
        return `${title}: none`;
    }

    const lines = candidates.map(candidate => {
        const name = candidate.name || candidate.metadata?.name || candidate.id;
        return `- ${name} (${candidate.distanceKm.toFixed(1)} km)`;
    });

    return `${title}:\n${lines.join('\n')}`;
}

function buildUTCandidateSummary(constellation, ut) {
    if (!constellation?.satellites?.length || !ut?.position) {
        return '';
    }

    const pos = ut.position.getValue(viewer.clock.currentTime);
    if (!pos) return '';

    const carto = Cesium.Ellipsoid.WGS84.cartesianToCartographic(pos);
    const lat = Cesium.Math.toDegrees(carto.latitude);
    const lon = Cesium.Math.toDegrees(carto.longitude);

    const candidates = getGroundCandidates(
        document.getElementById('constellationSelect')?.value || 'GPS',
        lat,
        lon,
        {
            maxLanding: H3_DEBUG_LIMITS.candidateList,
            maxPops: H3_DEBUG_LIMITS.candidateList,
            maxUTs: H3_DEBUG_LIMITS.candidateList,
            excludeUTId: ut.id
        }
    );

    renderGroundCandidateOverlay(viewer, candidates, {
        lat,
        lon,
        alt: carto.height,
        type: 'ut',
        label: ut.name || 'Selected UT'
    });

    return [
        '',
        `Nearby landing H3 cell: ${candidates.landing.originCell}`,
        formatCandidateList('Landing candidates', candidates.landing.candidates),
        '',
        `Nearby POP H3 cell: ${candidates.pops.originCell}`,
        formatCandidateList('POP candidates', candidates.pops.candidates),
        '',
        `Nearby UT H3 cell: ${candidates.uts.originCell}`,
        formatCandidateList('UT candidates', candidates.uts.candidates.filter(candidate => candidate.id !== ut.id))
    ].join('\n');
}

export function setupToolbar() {
    const toggleBtn = document.getElementById("toggleToolbar");
    const toolbarContent = document.getElementById("toolbarContent");
    toggleBtn.addEventListener("click", () => {
        toolbarContent.classList.toggle("collapsed");
        toggleBtn.textContent = toolbarContent.classList.contains("collapsed") ? "+" : "-";
    });
}

export function setupUTToggle(constellation) {
    const utButton = document.getElementById("toggleUTs");
    utButton.textContent = "Show UTs";
    const utDiv = document.getElementById("utInfo");
    if (utDiv) utDiv.innerText = "Click a UT to display info";

    utButton.addEventListener("click", () => {
        const visible = toggleUTVisibility();
        updateUTCounter();
        playClickSound();

        if (!visible) {
            if (utDiv) utDiv.innerText = "UTs hidden";
        } else {
            updateUTInfoPanel(constellation);
        }

        utButton.textContent = visible ? "Hide UTs" : "Show UTs";
    });
}

export function updateUTInfoPanel(constellation) {
    const utDiv = document.getElementById("utInfo");
    if (!utDiv) return;

    if (!isUTVisible()) {
        clearH3Overlay(viewer);
        utDiv.innerText = "UTs hidden";
        return;
    }

    if (!selectedUT) {
        clearH3Overlay(viewer);
        utDiv.innerText = "Click a UT to display info";
        return;
    }

    const baseDescription = describeUT(selectedUT, viewer.clock, constellation);
    const candidateSummary = buildUTCandidateSummary(constellation, selectedUT);
    utDiv.innerText = `${baseDescription}${candidateSummary}`;
}
