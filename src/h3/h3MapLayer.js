// H3 Map Layer for Cesium
// Renders H3 hexagonal grid as a map layer with customizable resolution
// Uses h3-js from CDN (window.h3)

let h3Entities = [];
let h3Visible = false;
let currentResolution = 2;

// Get h3 from global scope (loaded via CDN in index.html)
// The UMD bundle exports functions directly on window.h3
const h3 = window.h3;

if (!h3) {
    console.error('H3 library not loaded. Make sure h3-js CDN script is included in index.html');
}

// Helper to get all H3 cells at a given resolution
function getAllH3CellsAtResolution(resolution) {
    if (!h3 || !h3.getRes0Cells) {
        console.error('H3 library not properly loaded');
        return [];
    }
    
    try {
        // Get all resolution-0 cells (122 cells covering the globe)
        const res0Cells = h3.getRes0Cells(resolution);
        
        if (resolution === 0) {
            return res0Cells;
        }
        
        // For higher resolutions, we need to get children of each res-0 cell
        const allCells = [];
        for (const cell of res0Cells) {
            // Get all children at target resolution
            const children = h3.cellToChildren(cell, resolution);
            allCells.push(...children);
        }
        
        return allCells;
    } catch (e) {
        console.error('Error getting H3 cells:', e);
        return [];
    }
}

// Light brown color scheme for H3 hexagons
const H3_COLORS = {
    outline: '#D2B48C',                   // Light brown (tan) outline
    outlineWidth: 2
};

/**
 * Generate H3 cells for a given resolution
 * @param {number} resolution - H3 resolution (0-15)
 * @returns {string[]} Array of H3 cell indices
 */
export function generateH3Cells(resolution) {
    try {
        if (!h3) {
            console.error('H3 library not loaded');
            return [];
        }
        
        // Get all resolution-0 cells (122 cells covering the globe)
        const res0Cells = h3.getRes0Cells();
        
        if (resolution === 0) {
            return res0Cells;
        }
        
        // For higher resolutions, get children of each res-0 cell
        const allCells = [];
        for (const cell of res0Cells) {
            try {
                // Get all children at target resolution
                const children = h3.cellToChildren(cell, resolution);
                allCells.push(...children);
            } catch (e) {
                console.warn(`Failed to get children for cell ${cell}:`, e);
            }
        }
        
        console.log(`Generated ${allCells.length} H3 cells at resolution ${resolution}`);
        return allCells;
    } catch (e) {
        console.error('Failed to generate H3 cells:', e);
        return [];
    }
}

/**
 * Render H3 hexagons as Cesium polygon entities
 * @param {Cesium.Viewer} viewer - Cesium viewer instance
 * @param {string[]} h3Cells - Array of H3 cell indices
 */
export function renderH3Hexagons(viewer, h3Cells) {
    // Clear previous entities before rendering new ones
    clearH3Layer(viewer);
    
    let renderedCount = 0;
    
    for (const cellIndex of h3Cells) {
        try {
            // Get hexagon boundary (vertices in [lat, lng] format)
            const boundary = h3.cellToBoundary(cellIndex);
            
            // Convert to Cesium Cartesian3 positions
            const positions = boundary.map(([lat, lng]) => 
                Cesium.Cartesian3.fromDegrees(lng, lat)
            );
            
            // Create polygon entity with dark brown outline only (no fill)
            const entity = viewer.entities.add({
                polyline: {
                    // Close the polygon by adding the first position at the end
                    positions: [...positions, positions[0]],
                    width: H3_COLORS.outlineWidth,
                    material: Cesium.Color.fromCssColorString(H3_COLORS.outline),
                    clampToGround: true
                },
                isH3Cell: true,
                h3Index: cellIndex
            });
            
            h3Entities.push(entity);
            renderedCount++;
        } catch (e) {
            console.warn(`Failed to render H3 cell ${cellIndex}:`, e);
        }
    }
    
    console.log(`Rendered ${renderedCount} H3 hexagons at resolution ${currentResolution}`);
    return renderedCount;
}

/**
 * Clear all H3 entities from the viewer
 * @param {Cesium.Viewer} viewer - Cesium viewer instance
 */
export function clearH3Layer(viewer) {
    h3Entities.forEach(entity => {
        try {
            viewer.entities.remove(entity);
        } catch (e) {
            console.warn('Failed to remove H3 entity:', e);
        }
    });
    h3Entities = [];
}

/**
 * Toggle H3 layer visibility
 * @param {Cesium.Viewer} viewer - Cesium viewer instance
 * @param {number} resolution - H3 resolution (0-15)
 * @returns {boolean} New visibility state
 */
export function toggleH3Layer(viewer, resolution = 2) {
    h3Visible = !h3Visible;
    currentResolution = resolution;
    
    if (h3Visible) {
        const cells = generateH3Cells(resolution);
        renderH3Hexagons(viewer, cells);
    } else {
        clearH3Layer(viewer);
    }
    
    return h3Visible;
}

/**
 * Refresh H3 layer with a new resolution
 * @param {Cesium.Viewer} viewer - Cesium viewer instance
 * @param {number} resolution - H3 resolution (0-15)
 * @returns {number} Number of cells rendered
 */
export function refreshH3Layer(viewer, resolution) {
    currentResolution = resolution;
    
    if (!h3Visible) {
        h3Visible = true;
    }
    
    const cells = generateH3Cells(resolution);
    const count = renderH3Hexagons(viewer, cells);
    return count;
}

/**
 * Get current H3 layer visibility state
 * @returns {boolean} Visibility state
 */
export function isH3LayerVisible() {
    return h3Visible;
}

/**
 * Get current H3 resolution
 * @returns {number} Current resolution
 */
export function getCurrentResolution() {
    return currentResolution;
}

/**
 * Get count of rendered H3 entities
 * @returns {number} Number of rendered entities
 */
export function getRenderedCount() {
    return h3Entities.length;
}
