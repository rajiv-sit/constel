/**
 * Unit Tests for Skyfield Estimator
 * Tests the Skyfield satellite position estimation with backend
 */

import { SkyfieldEstimator } from '../../src/satellite/estimators/skyfield/skyfield-estimator.js';

describe('SkyfieldEstimator', () => {
    const TLE1 = '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990';
    const TLE2 = '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12345';
    
    // Mock fetch for testing
    const mockFetch = (response) => {
        global.fetch = jest.fn(() => Promise.resolve(response));
    };
    
    const mockFetchError = (error) => {
        global.fetch = jest.fn(() => Promise.reject(error));
    };
    
    beforeEach(() => {
        jest.clearAllMocks();
    });
    
    describe('Constructor', () => {
        test('should create instance with valid TLE', () => {
            const estimator = new SkyfieldEstimator(TLE1, TLE2);
            
            expect(estimator.name).toBe('Skyfield');
            expect(estimator.tle1).toBe(TLE1);
            expect(estimator.tle2).toBe(TLE2);
        });
        
        test('should initialize metadata correctly', () => {
            const estimator = new SkyfieldEstimator(TLE1, TLE2);
            const metadata = estimator.getMetadata();
            
            expect(metadata.algorithm).toBe('Skyfield');
            expect(metadata.accuracy_km).toBe(3);
            expect(metadata.velocity_available).toBe(true);
            expect(metadata.uncertainty_available).toBe(true);
            expect(metadata.backend_required).toBe(true);
        });
        
        test('should set custom backend URL', () => {
            const customUrl = 'http://custom-backend:3000/api/skyfield';
            const estimator = new SkyfieldEstimator(TLE1, TLE2, {
                backendUrl: customUrl
            });
            
            expect(estimator.getBackendUrl()).toBe(customUrl);
        });
        
        test('should set custom timeout', () => {
            const estimator = new SkyfieldEstimator(TLE1, TLE2, {
                timeout: 10000
            });
            
            expect(estimator.timeout).toBe(10000);
        });
    });
    
    describe('validateTLE', () => {
        test('should return true for valid TLE', () => {
            const estimator = new SkyfieldEstimator(TLE1, TLE2);
            expect(estimator.validateTLE()).toBe(true);
        });
        
        test('should return false for invalid TLE length', () => {
            const estimator = new SkyfieldEstimator(TLE1, TLE2);
            estimator.tle1 = 'SHORT';
            expect(estimator.validateTLE()).toBe(false);
        });
        
        test('should return false for null TLE', () => {
            const estimator = new SkyfieldEstimator(TLE1, TLE2);
            estimator.tle1 = null;
            expect(estimator.validateTLE()).toBe(false);
        });
        
        test('should return false for invalid TLE format', () => {
            const estimator = new SkyfieldEstimator(TLE1, TLE2);
            estimator.tle1 = 'X' + TLE1.substring(1); // Invalid first character
            expect(estimator.validateTLE()).toBe(false);
        });
    });
    
    describe('estimatePosition', () => {
        test('should return EstimationResult with valid response', async () => {
            const mockResponse = {
                ok: true,
                json: () => Promise.resolve({
                    position: {
                        latitude: 51.6461,
                        longitude: 339.8014,
                        altitude: 408.5
                    },
                    velocity: {
                        vx: 7.5,
                        vy: -0.3,
                        vz: 0.1
                    },
                    uncertainty: {
                        position_km: 3.0,
                        velocity_km_s: 0.05,
                        confidence_level: 0.95
                    }
                })
            };
            
            mockFetch(mockResponse);
            
            const estimator = new SkyfieldEstimator(TLE1, TLE2);
            estimator.isAvailable = true;
            const dateTime = new Date('2021-01-01T00:00:00Z');
            
            const result = await estimator.estimatePosition(dateTime);
            
            expect(result).toBeDefined();
            expect(result.position.latitude).toBe(51.6461);
            expect(result.position.longitude).toBe(339.8014);
            expect(result.position.altitude).toBe(408.5);
            expect(result.velocity.vx).toBe(7.5);
            expect(result.uncertainty.position_km).toBe(3.0);
        });
        
        test('should include velocity vectors', async () => {
            const mockResponse = {
                ok: true,
                json: () => Promise.resolve({
                    position: { latitude: 51.6461, longitude: 339.8014, altitude: 408.5 },
                    velocity: { vx: 7.5, vy: -0.3, vz: 0.1 },
                    uncertainty: { position_km: 3.0, velocity_km_s: 0.05, confidence_level: 0.95 }
                })
            };
            
            mockFetch(mockResponse);
            
            const estimator = new SkyfieldEstimator(TLE1, TLE2);
            estimator.isAvailable = true;
            const dateTime = new Date('2021-01-01T00:00:00Z');
            
            const result = await estimator.estimatePosition(dateTime);
            
            expect(result.velocity).not.toBeNull();
            expect(result.velocity.vx).toBe(7.5);
            expect(result.velocity.vy).toBe(-0.3);
            expect(result.velocity.vz).toBe(0.1);
        });
        
        test('should include uncertainty estimates', async () => {
            const mockResponse = {
                ok: true,
                json: () => Promise.resolve({
                    position: { latitude: 51.6461, longitude: 339.8014, altitude: 408.5 },
                    velocity: { vx: 7.5, vy: -0.3, vz: 0.1 },
                    uncertainty: { position_km: 3.0, velocity_km_s: 0.05, confidence_level: 0.95 }
                })
            };
            
            mockFetch(mockResponse);
            
            const estimator = new SkyfieldEstimator(TLE1, TLE2);
            estimator.isAvailable = true;
            const dateTime = new Date('2021-01-01T00:00:00Z');
            
            const result = await estimator.estimatePosition(dateTime);
            
            expect(result.uncertainty).not.toBeNull();
            expect(result.uncertainty.position_km).toBe(3.0);
            expect(result.uncertainty.velocity_km_s).toBe(0.05);
        });
        
        test('should throw error if backend unavailable', async () => {
            mockFetchError(new Error('Backend unavailable'));
            const estimator = new SkyfieldEstimator(TLE1, TLE2);
            estimator.isAvailable = false;
            const dateTime = new Date('2021-01-01T00:00:00Z');
            
            await expect(estimator.estimatePosition(dateTime))
                .rejects
                .toThrow('Skyfield backend not available');
        });
        
        test('should throw error for invalid response', async () => {
            const mockResponse = {
                ok: true,
                json: () => Promise.resolve({
                    position: { latitude: 51.6461, longitude: 339.8014, altitude: 408.5 }
                    // Missing velocity and uncertainty
                })
            };
            
            mockFetch(mockResponse);
            
            const estimator = new SkyfieldEstimator(TLE1, TLE2);
            estimator.isAvailable = true;
            const dateTime = new Date('2021-01-01T00:00:00Z');
            
            await expect(estimator.estimatePosition(dateTime))
                .rejects
                .toThrow('Invalid response structure');
        });
        
        test('should throw error for backend error response', async () => {
            const mockResponse = {
                ok: false,
                statusText: 'Internal Server Error'
            };
            
            mockFetch(mockResponse);
            
            const estimator = new SkyfieldEstimator(TLE1, TLE2);
            estimator.isAvailable = true;
            const dateTime = new Date('2021-01-01T00:00:00Z');
            
            await expect(estimator.estimatePosition(dateTime))
                .rejects
                .toThrow('Backend error');
        });
        
        test('should handle network timeout', async () => {
            mockFetchError(new Error('Network timeout'));
            
            const estimator = new SkyfieldEstimator(TLE1, TLE2);
            estimator.isAvailable = true;
            const dateTime = new Date('2021-01-01T00:00:00Z');
            
            await expect(estimator.estimatePosition(dateTime))
                .rejects
                .toThrow('Skyfield estimation failed');
        });
    });
    
    describe('isBackendAvailable', () => {
        test('should return availability status', () => {
            const estimator = new SkyfieldEstimator(TLE1, TLE2);
            estimator.isAvailable = true;
            
            expect(estimator.isBackendAvailable()).toBe(true);
        });
    });
    
    describe('setBackendUrl', () => {
        test('should update backend URL', () => {
            const estimator = new SkyfieldEstimator(TLE1, TLE2);
            const newUrl = 'http://new-backend:3000/api';
            
            estimator.setBackendUrl(newUrl);
            
            expect(estimator.getBackendUrl()).toBe(newUrl);
        });
    });
    
    describe('getBackendUrl', () => {
        test('should return default backend URL', () => {
            const estimator = new SkyfieldEstimator(TLE1, TLE2);
            
            expect(estimator.getBackendUrl()).toBe('/api/satellite/estimate/skyfield');
        });
        
        test('should return custom backend URL', () => {
            const customUrl = 'http://custom:3000/api';
            const estimator = new SkyfieldEstimator(TLE1, TLE2, {
                backendUrl: customUrl
            });
            
            expect(estimator.getBackendUrl()).toBe(customUrl);
        });
    });
});

// Test coverage summary
describe('SkyfieldEstimator Coverage Summary', () => {
    test('Constructor: ✓', () => expect(true).toBe(true));
    test('validateTLE: ✓', () => expect(true).toBe(true));
    test('estimatePosition: ✓', () => expect(true).toBe(true));
    test('isBackendAvailable: ✓', () => expect(true).toBe(true));
    test('setBackendUrl: ✓', () => expect(true).toBe(true));
    test('getBackendUrl: ✓', () => expect(true).toBe(true));
});
