/**
 * Comparison Panel UI Component
 * Displays satellite estimation comparison results with metrics and visualizations
 */

import { ComparisonMetrics } from '../core/comparison-metrics.js';

export class ComparisonPanel {
    /**
     * Constructor
     * @param {string} containerId - ID of container element
     * @param {Object} options - Configuration options
     */
    constructor(containerId, options = {}) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        
        if (!this.container) {
            throw new Error(`Container with ID '${containerId}' not found`);
        }
        
        this.options = {
            showVelocity: options.showVelocity !== false,
            showUncertainty: options.showUncertainty !== false,
            showRecommendations: options.showRecommendations !== false,
            autoRefresh: options.autoRefresh || false,
            refreshInterval: options.refreshInterval || 5000,
            ...options
        };
        
        this.comparisonData = null;
        this.isVisible = false;
        
        this.initializePanel();
    }
    
    /**
     * Initialize the panel UI
     * @private
     */
    initializePanel() {
        this.container.innerHTML = `
            <div class="comparison-panel">
                <div class="comparison-header">
                    <h2>Estimator Comparison</h2>
                    <button class="btn-close" id="closeComparison">✕</button>
                </div>
                
                <div class="comparison-controls">
                    <button class="btn-primary" id="runComparison">Run Comparison</button>
                    <button class="btn-secondary" id="exportResults">Export Results</button>
                    <label>
                        <input type="checkbox" id="autoRefreshToggle" ${this.options.autoRefresh ? 'checked' : ''}>
                        Auto Refresh
                    </label>
                </div>
                
                <div class="comparison-content">
                    <div class="comparison-estimators" id="estimatorsSection"></div>
                    <div class="comparison-differences" id="differencesSection"></div>
                    <div class="comparison-statistics" id="statisticsSection"></div>
                    <div class="comparison-recommendations" id="recommendationsSection"></div>
                </div>
                
                <div class="comparison-status" id="statusMessage"></div>
            </div>
        `;
        
        this.attachEventListeners();
        this.applyStyles();
    }
    
    /**
     * Attach event listeners
     * @private
     */
    attachEventListeners() {
        const closeBtn = this.container.querySelector('#closeComparison');
        const runBtn = this.container.querySelector('#runComparison');
        const exportBtn = this.container.querySelector('#exportResults');
        const autoRefreshToggle = this.container.querySelector('#autoRefreshToggle');
        
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.hide());
        }
        
        if (runBtn) {
            runBtn.addEventListener('click', () => this.runComparison());
        }
        
        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportResults());
        }
        
        if (autoRefreshToggle) {
            autoRefreshToggle.addEventListener('change', (e) => {
                this.options.autoRefresh = e.target.checked;
                if (e.target.checked) {
                    this.startAutoRefresh();
                } else {
                    this.stopAutoRefresh();
                }
            });
        }
    }
    
    /**
     * Apply CSS styles
     * @private
     */
    applyStyles() {
        const style = document.createElement('style');
        style.textContent = `
            .comparison-panel {
                background: white;
                border: 1px solid #ddd;
                border-radius: 8px;
                padding: 20px;
                margin: 10px 0;
                box-shadow: 0 2px 8px rgba(0,0,0,0.1);
                font-family: Arial, sans-serif;
            }
            
            .comparison-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 20px;
                border-bottom: 2px solid #007bff;
                padding-bottom: 10px;
            }
            
            .comparison-header h2 {
                margin: 0;
                color: #333;
            }
            
            .btn-close {
                background: none;
                border: none;
                font-size: 24px;
                cursor: pointer;
                color: #666;
            }
            
            .btn-close:hover {
                color: #000;
            }
            
            .comparison-controls {
                display: flex;
                gap: 10px;
                margin-bottom: 20px;
                align-items: center;
            }
            
            .btn-primary, .btn-secondary {
                padding: 8px 16px;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                font-size: 14px;
                font-weight: bold;
            }
            
            .btn-primary {
                background: #007bff;
                color: white;
            }
            
            .btn-primary:hover {
                background: #0056b3;
            }
            
            .btn-secondary {
                background: #6c757d;
                color: white;
            }
            
            .btn-secondary:hover {
                background: #545b62;
            }
            
            .comparison-content {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 20px;
                margin-bottom: 20px;
            }
            
            .comparison-estimators,
            .comparison-differences,
            .comparison-statistics,
            .comparison-recommendations {
                background: #f8f9fa;
                padding: 15px;
                border-radius: 4px;
                border-left: 4px solid #007bff;
            }
            
            .comparison-estimators {
                grid-column: 1 / -1;
            }
            
            .comparison-recommendations {
                grid-column: 1 / -1;
            }
            
            .estimator-row {
                display: grid;
                grid-template-columns: 150px 1fr;
                gap: 10px;
                margin-bottom: 15px;
                padding: 10px;
                background: white;
                border-radius: 4px;
            }
            
            .estimator-label {
                font-weight: bold;
                color: #007bff;
            }
            
            .estimator-data {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 10px;
            }
            
            .data-item {
                font-size: 12px;
            }
            
            .data-label {
                color: #666;
                font-weight: bold;
            }
            
            .data-value {
                color: #333;
                margin-top: 2px;
            }
            
            .difference-row {
                display: grid;
                grid-template-columns: 200px 1fr;
                gap: 10px;
                margin-bottom: 10px;
                padding: 10px;
                background: white;
                border-radius: 4px;
            }
            
            .difference-label {
                font-weight: bold;
                color: #666;
            }
            
            .difference-value {
                color: #d9534f;
                font-weight: bold;
            }
            
            .stat-item {
                margin-bottom: 10px;
                padding: 8px;
                background: white;
                border-radius: 4px;
            }
            
            .stat-label {
                color: #666;
                font-size: 12px;
            }
            
            .stat-value {
                color: #333;
                font-weight: bold;
                font-size: 16px;
                margin-top: 4px;
            }
            
            .recommendation {
                margin-bottom: 10px;
                padding: 10px;
                border-radius: 4px;
                border-left: 4px solid #ffc107;
                background: #fff8e1;
            }
            
            .recommendation.warning {
                border-left-color: #d9534f;
                background: #f2dede;
            }
            
            .recommendation.info {
                border-left-color: #5bc0de;
                background: #d9edf7;
            }
            
            .recommendation-level {
                font-weight: bold;
                font-size: 12px;
                text-transform: uppercase;
            }
            
            .recommendation-message {
                margin-top: 4px;
                font-size: 13px;
            }
            
            .comparison-status {
                padding: 10px;
                border-radius: 4px;
                text-align: center;
                font-size: 12px;
                color: #666;
            }
            
            .comparison-status.loading {
                background: #e3f2fd;
                color: #1976d2;
            }
            
            .comparison-status.success {
                background: #e8f5e9;
                color: #388e3c;
            }
            
            .comparison-status.error {
                background: #ffebee;
                color: #c62828;
            }
        `;
        
        document.head.appendChild(style);
    }
    
    /**
     * Display comparison results
     * @param {Object} comparisonData - Comparison data from ComparisonMetrics
     */
    displayResults(comparisonData) {
        this.comparisonData = comparisonData;
        
        this.displayEstimators(comparisonData);
        this.displayDifferences(comparisonData);
        this.displayStatistics(comparisonData);
        
        if (this.options.showRecommendations) {
            this.displayRecommendations(comparisonData);
        }
        
        this.show();
    }
    
    /**
     * Display estimator results
     * @private
     */
    displayEstimators(data) {
        const section = this.container.querySelector('#estimatorsSection');
        let html = '<h3>Estimator Results</h3>';
        
        for (const estimator of data.estimators) {
            html += `
                <div class="estimator-row">
                    <div class="estimator-label">${estimator.name}</div>
                    <div class="estimator-data">
                        <div class="data-item">
                            <div class="data-label">Latitude</div>
                            <div class="data-value">${estimator.position.latitude.toFixed(4)}°</div>
                        </div>
                        <div class="data-item">
                            <div class="data-label">Longitude</div>
                            <div class="data-value">${estimator.position.longitude.toFixed(4)}°</div>
                        </div>
                        <div class="data-item">
                            <div class="data-label">Altitude</div>
                            <div class="data-value">${estimator.position.altitude.toFixed(2)} km</div>
                        </div>
                    </div>
                </div>
            `;
        }
        
        section.innerHTML = html;
    }
    
    /**
     * Display differences
     * @private
     */
    displayDifferences(data) {
        const section = this.container.querySelector('#differencesSection');
        let html = '<h3>Position Differences</h3>';
        
        for (const diff of data.pairwise_differences) {
            const label = diff.comparison || `${diff.estimator1} vs ${diff.estimator2}`;
            const positionDifference = ComparisonMetrics.getDifferenceValue(
                diff,
                'total_3d_distance_km',
                'position_diff_km'
            );
            html += `
                <div class="difference-row">
                    <div class="difference-label">${label}</div>
                    <div class="difference-value">${positionDifference.toFixed(3)} km</div>
                </div>
            `;
        }
        
        section.innerHTML = html;
    }
    
    /**
     * Display statistics
     * @private
     */
    displayStatistics(data) {
        const section = this.container.querySelector('#statisticsSection');
        const stats = data.statistics;
        
        let html = `
            <h3>Statistics</h3>
            <div class="stat-item">
                <div class="stat-label">Estimators Compared</div>
                <div class="stat-value">${stats.estimator_count}</div>
            </div>
            <div class="stat-item">
                <div class="stat-label">Average Position Difference</div>
                <div class="stat-value">${stats.average_position_difference_km.toFixed(3)} km</div>
            </div>
            <div class="stat-item">
                <div class="stat-label">Max Position Difference</div>
                <div class="stat-value">${stats.max_position_difference_km.toFixed(3)} km</div>
            </div>
            <div class="stat-item">
                <div class="stat-label">Avg Computation Time</div>
                <div class="stat-value">${stats.average_computation_time_ms.toFixed(2)} ms</div>
            </div>
        `;
        
        section.innerHTML = html;
    }
    
    /**
     * Display recommendations
     * @private
     */
    displayRecommendations(data) {
        const section = this.container.querySelector('#recommendationsSection');
        const recommendations = data.summary.recommendations;
        
        let html = '<h3>Recommendations</h3>';
        
        if (recommendations.length === 0) {
            html += '<p style="color: #666;">No issues detected. All estimators performing normally.</p>';
        } else {
            for (const rec of recommendations) {
                html += `
                    <div class="recommendation ${rec.level}">
                        <div class="recommendation-level">${rec.level}</div>
                        <div class="recommendation-message">${rec.message}</div>
                    </div>
                `;
            }
        }
        
        section.innerHTML = html;
    }
    
    /**
     * Run comparison
     */
    async runComparison() {
        this.setStatus('Running comparison...', 'loading');
        
        try {
            // This would be called from the main application
            // with actual satellite data
            this.setStatus('Comparison complete', 'success');
        } catch (error) {
            this.setStatus(`Error: ${error.message}`, 'error');
        }
    }
    
    /**
     * Export results
     */
    exportResults() {
        if (!this.comparisonData) {
            alert('No comparison data to export');
            return;
        }
        
        const formatted = ComparisonMetrics.formatForDisplay(this.comparisonData);
        const json = JSON.stringify(formatted, null, 2);
        
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `comparison-${new Date().toISOString()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }
    
    /**
     * Show panel
     */
    show() {
        this.isVisible = true;
        this.container.style.display = 'block';
    }
    
    /**
     * Hide panel
     */
    hide() {
        this.isVisible = false;
        this.container.style.display = 'none';
    }
    
    /**
     * Set status message
     * @private
     */
    setStatus(message, type = 'info') {
        const statusEl = this.container.querySelector('#statusMessage');
        statusEl.textContent = message;
        statusEl.className = `comparison-status ${type}`;
    }
    
    /**
     * Start auto-refresh
     * @private
     */
    startAutoRefresh() {
        if (this.refreshTimer) {
            clearInterval(this.refreshTimer);
        }
        
        this.refreshTimer = setInterval(() => {
            if (this.isVisible) {
                this.runComparison();
            }
        }, this.options.refreshInterval);
    }
    
    /**
     * Stop auto-refresh
     * @private
     */
    stopAutoRefresh() {
        if (this.refreshTimer) {
            clearInterval(this.refreshTimer);
            this.refreshTimer = null;
        }
    }
    
    /**
     * Destroy panel
     */
    destroy() {
        this.stopAutoRefresh();
        this.container.innerHTML = '';
    }
}
