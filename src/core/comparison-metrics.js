/**
 * Comparison Metrics Module
 * Provides tools for comparing satellite position estimations
 * 
 * Calculates differences between estimators and provides statistical analysis
 */

export class ComparisonMetrics {
    /**
     * Calculate position difference between two estimations
     * @param {Object} result1 - First estimation result
     * @param {Object} result2 - Second estimation result
     * @returns {Object} Position differences
     */
    static calculatePositionDifference(result1, result2) {
        if (!result1.position || !result2.position) {
            throw new Error('Invalid estimation results');
        }
        
        const lat1 = result1.position.latitude;
        const lon1 = result1.position.longitude;
        const alt1 = result1.position.altitude;
        
        const lat2 = result2.position.latitude;
        const lon2 = result2.position.longitude;
        const alt2 = result2.position.altitude;
        
        // Haversine distance for great circle distance
        const R = 6371; // Earth radius in km
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                  Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                  Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        const horizontalDistance = R * c;
        
        // Altitude difference
        const altitudeDifference = Math.abs(alt2 - alt1);
        
        // 3D distance
        const distance3D = Math.sqrt(horizontalDistance * horizontalDistance + 
                                    altitudeDifference * altitudeDifference);
        
        return {
            horizontal_distance_km: horizontalDistance,
            altitude_difference_km: altitudeDifference,
            total_3d_distance_km: distance3D,
            latitude_difference_deg: Math.abs(lat2 - lat1),
            longitude_difference_deg: Math.abs(lon2 - lon1)
        };
    }
    
    /**
     * Calculate velocity difference between two estimations
     * @param {Object} result1 - First estimation result
     * @param {Object} result2 - Second estimation result
     * @returns {Object|null} Velocity differences or null if not available
     */
    static calculateVelocityDifference(result1, result2) {
        if (!result1.velocity || !result2.velocity) {
            return null;
        }
        
        const vx1 = result1.velocity.vx;
        const vy1 = result1.velocity.vy;
        const vz1 = result1.velocity.vz;
        
        const vx2 = result2.velocity.vx;
        const vy2 = result2.velocity.vy;
        const vz2 = result2.velocity.vz;
        
        const dVx = vx2 - vx1;
        const dVy = vy2 - vy1;
        const dVz = vz2 - vz1;
        
        return {
            dvx_km_s: dVx,
            dvy_km_s: dVy,
            dvz_km_s: dVz,
            magnitude_km_s: Math.sqrt(dVx*dVx + dVy*dVy + dVz*dVz)
        };
    }
    
    /**
     * Calculate uncertainty difference
     * @param {Object} result1 - First estimation result
     * @param {Object} result2 - Second estimation result
     * @returns {Object|null} Uncertainty differences or null if not available
     */
    static calculateUncertaintyDifference(result1, result2) {
        if (!result1.uncertainty || !result2.uncertainty) {
            return null;
        }
        
        return {
            position_uncertainty_diff_km: Math.abs(
                result2.uncertainty.position_km - result1.uncertainty.position_km
            ),
            velocity_uncertainty_diff_km_s: result1.uncertainty.velocity_km_s && result2.uncertainty.velocity_km_s ?
                Math.abs(result2.uncertainty.velocity_km_s - result1.uncertainty.velocity_km_s) : null,
            confidence_level_diff: Math.abs(
                (result2.uncertainty.confidence_level || 0.95) - 
                (result1.uncertainty.confidence_level || 0.95)
            )
        };
    }
    
    /**
     * Compare multiple estimations
     * @param {Array<Object>} results - Array of estimation results with estimator names
     * @returns {Object} Comprehensive comparison analysis
     */
    static compareEstimations(results) {
        if (!Array.isArray(results) || results.length === 0) {
            throw new Error('Invalid results array');
        }
        
        const comparison = {
            timestamp: new Date().toISOString(),
            estimators: [],
            pairwise_differences: [],
            statistics: {},
            summary: {}
        };
        
        // Store estimator results
        for (const result of results) {
            if (result.result) {
                comparison.estimators.push({
                    name: result.estimator,
                    position: result.result.position,
                    velocity: result.result.velocity,
                    uncertainty: result.result.uncertainty,
                    computation_time_ms: result.result.metadata?.computation_time_ms
                });
            }
        }
        
        // Calculate pairwise differences
        for (let i = 0; i < results.length; i++) {
            for (let j = i + 1; j < results.length; j++) {
                if (results[i].result && results[j].result) {
                    const positionDiff = this.calculatePositionDifference(
                        results[i].result,
                        results[j].result
                    );
                    
                    const velocityDiff = this.calculateVelocityDifference(
                        results[i].result,
                        results[j].result
                    );
                    
                    const uncertaintyDiff = this.calculateUncertaintyDifference(
                        results[i].result,
                        results[j].result
                    );
                    
                    comparison.pairwise_differences.push({
                        estimator1: results[i].estimator,
                        estimator2: results[j].estimator,
                        position_difference: positionDiff,
                        velocity_difference: velocityDiff,
                        uncertainty_difference: uncertaintyDiff
                    });
                }
            }
        }
        
        // Calculate statistics
        comparison.statistics = this.calculateStatistics(comparison);
        
        // Generate summary
        comparison.summary = this.generateSummary(comparison);
        
        return comparison;
    }
    
    /**
     * Calculate statistics from comparison
     * @private
     * @param {Object} comparison - Comparison object
     * @returns {Object} Statistics
     */
    static calculateStatistics(comparison) {
        const stats = {
            estimator_count: comparison.estimators.length,
            pairwise_comparison_count: comparison.pairwise_differences.length,
            average_position_difference_km: 0,
            max_position_difference_km: 0,
            min_position_difference_km: Infinity,
            average_computation_time_ms: 0
        };
        
        if (comparison.pairwise_differences.length > 0) {
            const distances = comparison.pairwise_differences.map(
                d => d.position_difference.total_3d_distance_km
            );
            
            stats.average_position_difference_km = 
                distances.reduce((a, b) => a + b, 0) / distances.length;
            for (const distance of distances) {
                if (distance > stats.max_position_difference_km) {
                    stats.max_position_difference_km = distance;
                }
                if (distance < stats.min_position_difference_km) {
                    stats.min_position_difference_km = distance;
                }
            }
        }
        
        if (comparison.estimators.length > 0) {
            const times = comparison.estimators
                .filter(e => e.computation_time_ms)
                .map(e => e.computation_time_ms);
            
            if (times.length > 0) {
                stats.average_computation_time_ms = 
                    times.reduce((a, b) => a + b, 0) / times.length;
            }
        }
        
        return stats;
    }
    
    /**
     * Generate summary from comparison
     * @private
     * @param {Object} comparison - Comparison object
     * @returns {Object} Summary
     */
    static generateSummary(comparison) {
        const computationTimes = comparison.estimators
            .map(e => e.computation_time_ms)
            .filter(time => typeof time === 'number' && Number.isFinite(time));

        const summary = {
            estimators_compared: comparison.estimators.map(e => e.name),
            total_comparisons: comparison.pairwise_differences.length,
            accuracy_range_km: {
                min: Number.isFinite(comparison.statistics.min_position_difference_km)
                    ? comparison.statistics.min_position_difference_km
                    : 0,
                max: comparison.statistics.max_position_difference_km,
                average: comparison.statistics.average_position_difference_km
            },
            performance_range_ms: {
                min: computationTimes.length > 0 ? Math.min(...computationTimes) : 0,
                max: computationTimes.length > 0 ? Math.max(...computationTimes) : 0,
                average: comparison.statistics.average_computation_time_ms
            },
            recommendations: this.generateRecommendations(comparison)
        };
        
        return summary;
    }
    
    /**
     * Generate recommendations based on comparison
     * @private
     * @param {Object} comparison - Comparison object
     * @returns {Array<Object>} Recommendations
     */
    static generateRecommendations(comparison) {
        const recommendations = [];
        
        // Check for large differences
        if (comparison.statistics.average_position_difference_km > 10) {
            recommendations.push({
                level: 'warning',
                message: `Large position differences detected (avg ${comparison.statistics.average_position_difference_km.toFixed(2)} km). Verify TLE data.`
            });
        }
        
        // Check for performance differences
        const times = comparison.estimators.map(e => e.computation_time_ms || 0);
        const maxTime = Math.max(...times);
        const minTime = Math.min(...times);
        
        if (maxTime > minTime * 10) {
            recommendations.push({
                level: 'info',
                message: `Significant performance variation detected. Consider using faster algorithm for real-time applications.`
            });
        }
        
        // Check for uncertainty availability
        const withUncertainty = comparison.estimators.filter(e => e.uncertainty).length;
        if (withUncertainty < comparison.estimators.length) {
            recommendations.push({
                level: 'info',
                message: `Some estimators don't provide uncertainty estimates. Consider using algorithms with uncertainty quantification.`
            });
        }
        
        return recommendations;
    }
    
    /**
     * Format comparison results for display
     * @param {Object} comparison - Comparison object
     * @returns {Object} Formatted results
     */
    static formatForDisplay(comparison) {
        return {
            timestamp: comparison.timestamp,
            estimators: comparison.estimators.map(e => ({
                name: e.name,
                position: {
                    lat: e.position.latitude.toFixed(4),
                    lon: e.position.longitude.toFixed(4),
                    alt: e.position.altitude.toFixed(2)
                },
                velocity: e.velocity ? {
                    vx: e.velocity.vx.toFixed(3),
                    vy: e.velocity.vy.toFixed(3),
                    vz: e.velocity.vz.toFixed(3)
                } : null,
                uncertainty: e.uncertainty ? {
                    position: e.uncertainty.position_km.toFixed(2),
                    velocity: e.uncertainty.velocity_km_s?.toFixed(3),
                    confidence: (e.uncertainty.confidence_level * 100).toFixed(0) + '%'
                } : null,
                computation_time: e.computation_time_ms?.toFixed(2) + ' ms'
            })),
            differences: comparison.pairwise_differences.map(d => ({
                comparison: d.comparison || `${d.estimator1} vs ${d.estimator2}`,
                position_diff_km: this.getDifferenceValue(d, 'total_3d_distance_km', 'position_diff_km').toFixed(3),
                horizontal_diff_km: this.getDifferenceValue(d, 'horizontal_distance_km', 'horizontal_diff_km').toFixed(3),
                altitude_diff_km: this.getDifferenceValue(d, 'altitude_difference_km', 'altitude_diff_km').toFixed(3)
            })),
            summary: comparison.summary
        };
    }

    /**
     * Read a numeric difference value from either raw metrics or formatted fixtures.
     * @private
     */
    static getDifferenceValue(diff, metricKey, formattedKey) {
        const rawValue = diff.position_difference?.[metricKey] ?? diff[formattedKey] ?? 0;
        const numericValue = Number(rawValue);
        return Number.isFinite(numericValue) ? numericValue : 0;
    }
}
