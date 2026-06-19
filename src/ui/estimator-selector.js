/**
 * Estimator Selector UI Component
 * Provides controls for selecting and switching between satellite estimators
 */

import { estimatorManager } from '../core/estimator-manager.js';

export class EstimatorSelector {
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
            showMetadata: options.showMetadata !== false,
            enablePreferences: options.enablePreferences !== false,
            storageKey: options.storageKey || 'estimator-preference',
            ...options
        };
        
        this.currentEstimator = estimatorManager.getActiveEstimator();
        this.availableEstimators = estimatorManager.getAvailableEstimators();
        this.onChangeCallback = null;
        
        this.initializeSelector();
        this.loadPreferences();
    }
    
    /**
     * Initialize the selector UI
     * @private
     */
    initializeSelector() {
        this.container.innerHTML = `
            <div class="estimator-selector">
                <div class="selector-header">
                    <h3>Estimator Selection</h3>
                </div>
                
                <div class="selector-controls">
                    <div class="dropdown-container">
                        <label for="estimatorDropdown">Algorithm:</label>
                        <select id="estimatorDropdown" class="estimator-dropdown">
                            ${this.availableEstimators.map(est => `
                                <option value="${est}" ${est === this.currentEstimator ? 'selected' : ''}>
                                    ${this.formatEstimatorName(est)}
                                </option>
                            `).join('')}
                        </select>
                    </div>
                    
                    <div class="quick-buttons">
                        ${this.availableEstimators.map(est => `
                            <button class="btn-quick-switch ${est === this.currentEstimator ? 'active' : ''}" 
                                    data-estimator="${est}"
                                    title="Switch to ${this.formatEstimatorName(est)}">
                                ${est.toUpperCase()}
                            </button>
                        `).join('')}
                    </div>
                </div>
                
                <div class="selector-metadata" id="metadataSection"></div>
                
                <div class="selector-preferences">
                    <label>
                        <input type="checkbox" id="savePreference" ${this.options.enablePreferences ? 'checked' : ''}>
                        Remember my choice
                    </label>
                </div>
            </div>
        `;
        
        this.attachEventListeners();
        this.applyStyles();
        this.updateMetadata();
    }
    
    /**
     * Attach event listeners
     * @private
     */
    attachEventListeners() {
        const dropdown = this.container.querySelector('#estimatorDropdown');
        const quickButtons = this.container.querySelectorAll('.btn-quick-switch');
        const savePreference = this.container.querySelector('#savePreference');
        
        if (dropdown) {
            dropdown.addEventListener('change', (e) => this.switchEstimator(e.target.value));
        }
        
        quickButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                this.switchEstimator(btn.dataset.estimator);
            });
        });
        
        if (savePreference) {
            savePreference.addEventListener('change', (e) => {
                if (e.target.checked) {
                    this.savePreferences();
                } else {
                    this.clearPreferences();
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
            .estimator-selector {
                background: white;
                border: 1px solid #ddd;
                border-radius: 8px;
                padding: 15px;
                margin: 10px 0;
                box-shadow: 0 2px 8px rgba(0,0,0,0.1);
                font-family: Arial, sans-serif;
            }
            
            .selector-header {
                margin-bottom: 15px;
                border-bottom: 2px solid #007bff;
                padding-bottom: 10px;
            }
            
            .selector-header h3 {
                margin: 0;
                color: #333;
                font-size: 16px;
            }
            
            .selector-controls {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 15px;
                margin-bottom: 15px;
            }
            
            .dropdown-container {
                display: flex;
                flex-direction: column;
                gap: 5px;
            }
            
            .dropdown-container label {
                font-weight: bold;
                color: #333;
                font-size: 14px;
            }
            
            .estimator-dropdown {
                padding: 8px 12px;
                border: 1px solid #ddd;
                border-radius: 4px;
                font-size: 14px;
                background: white;
                cursor: pointer;
            }
            
            .estimator-dropdown:hover {
                border-color: #007bff;
            }
            
            .estimator-dropdown:focus {
                outline: none;
                border-color: #007bff;
                box-shadow: 0 0 0 3px rgba(0,123,255,0.25);
            }
            
            .quick-buttons {
                display: flex;
                gap: 8px;
                flex-wrap: wrap;
                align-items: flex-end;
            }
            
            .btn-quick-switch {
                padding: 8px 12px;
                border: 2px solid #ddd;
                border-radius: 4px;
                background: white;
                color: #333;
                font-weight: bold;
                cursor: pointer;
                transition: all 0.3s ease;
                font-size: 12px;
            }
            
            .btn-quick-switch:hover {
                border-color: #007bff;
                color: #007bff;
            }
            
            .btn-quick-switch.active {
                background: #007bff;
                color: white;
                border-color: #007bff;
            }
            
            .selector-metadata {
                background: #f8f9fa;
                padding: 12px;
                border-radius: 4px;
                margin-bottom: 15px;
                border-left: 4px solid #007bff;
            }
            
            .metadata-item {
                display: grid;
                grid-template-columns: 150px 1fr;
                gap: 10px;
                margin-bottom: 8px;
                font-size: 13px;
            }
            
            .metadata-label {
                font-weight: bold;
                color: #666;
            }
            
            .metadata-value {
                color: #333;
            }
            
            .selector-preferences {
                padding: 10px;
                background: #f8f9fa;
                border-radius: 4px;
            }
            
            .selector-preferences label {
                display: flex;
                align-items: center;
                gap: 8px;
                cursor: pointer;
                font-size: 13px;
                color: #666;
            }
            
            .selector-preferences input[type="checkbox"] {
                cursor: pointer;
            }
        `;
        
        document.head.appendChild(style);
    }
    
    /**
     * Switch to different estimator
     * @param {string} estimatorName - Name of estimator to switch to
     */
    switchEstimator(estimatorName) {
        try {
            estimatorManager.setActiveEstimator(estimatorName);
            this.currentEstimator = estimatorName;
            
            // Update UI
            this.updateDropdown();
            this.updateQuickButtons();
            this.updateMetadata();
            
            // Save preference if enabled
            if (this.options.enablePreferences) {
                this.savePreferences();
            }
            
            // Call callback
            if (this.onChangeCallback) {
                this.onChangeCallback(estimatorName);
            }
        } catch (error) {
            console.error(`Failed to switch estimator: ${error.message}`);
        }
    }
    
    /**
     * Update dropdown selection
     * @private
     */
    updateDropdown() {
        const dropdown = this.container.querySelector('#estimatorDropdown');
        if (dropdown) {
            dropdown.value = this.currentEstimator;
        }
    }
    
    /**
     * Update quick button states
     * @private
     */
    updateQuickButtons() {
        const buttons = this.container.querySelectorAll('.btn-quick-switch');
        buttons.forEach(btn => {
            if (btn.dataset.estimator === this.currentEstimator) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }
    
    /**
     * Update metadata display
     * @private
     */
    updateMetadata() {
        if (!this.options.showMetadata) {
            return;
        }
        
        const metadata = estimatorManager.getEstimatorMetadata(this.currentEstimator);
        const section = this.container.querySelector('#metadataSection');
        
        if (!metadata || !section) {
            return;
        }
        
        let html = '';
        
        html += `
            <div class="metadata-item">
                <div class="metadata-label">Algorithm</div>
                <div class="metadata-value">${metadata.algorithm}</div>
            </div>
            <div class="metadata-item">
                <div class="metadata-label">Accuracy</div>
                <div class="metadata-value">±${metadata.accuracy_km} km</div>
            </div>
            <div class="metadata-item">
                <div class="metadata-label">Velocity</div>
                <div class="metadata-value">${metadata.velocity_available ? '✓ Available' : '✗ Not available'}</div>
            </div>
            <div class="metadata-item">
                <div class="metadata-label">Uncertainty</div>
                <div class="metadata-value">${metadata.uncertainty_available ? '✓ Available' : '✗ Not available'}</div>
            </div>
            <div class="metadata-item">
                <div class="metadata-label">Backend</div>
                <div class="metadata-value">${metadata.backend_required ? 'Required' : 'Not required'}</div>
            </div>
        `;
        
        section.innerHTML = html;
    }
    
    /**
     * Format estimator name for display
     * @private
     * @param {string} name - Estimator name
     * @returns {string} Formatted name
     */
    formatEstimatorName(name) {
        const names = {
            'sgp4': 'SGP4 (Fast, Local)',
            'skyfield': 'Skyfield (Balanced)',
            'orekit': 'Orekit (Professional)'
        };
        
        return names[name] || name.charAt(0).toUpperCase() + name.slice(1);
    }
    
    /**
     * Save preferences to localStorage
     */
    savePreferences() {
        if (this.options.enablePreferences) {
            localStorage.setItem(this.options.storageKey, this.currentEstimator);
        }
    }
    
    /**
     * Load preferences from localStorage
     * @private
     */
    loadPreferences() {
        if (this.options.enablePreferences) {
            const saved = localStorage.getItem(this.options.storageKey);
            if (saved && this.availableEstimators.includes(saved)) {
                this.switchEstimator(saved);
            }
        }
    }
    
    /**
     * Clear preferences from localStorage
     */
    clearPreferences() {
        if (this.options.enablePreferences) {
            localStorage.removeItem(this.options.storageKey);
        }
    }
    
    /**
     * Set change callback
     * @param {Function} callback - Callback function
     */
    onChange(callback) {
        this.onChangeCallback = callback;
    }
    
    /**
     * Get current estimator
     * @returns {string} Current estimator name
     */
    getCurrentEstimator() {
        return this.currentEstimator;
    }
    
    /**
     * Destroy selector
     */
    destroy() {
        this.container.innerHTML = '';
    }
}
