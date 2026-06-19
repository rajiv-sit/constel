/**
 * Jest Setup File
 * Configures test environment and global mocks
 */

// Mock localStorage
const localStorageData = new Map();
const localStorageMock = {
  getItem: jest.fn((key) => localStorageData.has(key) ? localStorageData.get(key) : null),
  setItem: jest.fn((key, value) => localStorageData.set(key, String(value))),
  removeItem: jest.fn((key) => localStorageData.delete(key)),
  clear: jest.fn(() => localStorageData.clear()),
};
global.localStorage = localStorageMock;

// Mock fetch with proper error handling
global.fetch = jest.fn((url, options) => {
  // Simulate backend unavailable for specific URLs
  if (url && (url.includes('unavailable') || url.includes('invalid'))) {
    return Promise.reject(new Error('Backend unavailable'));
  }
  
  // Default successful response
  return Promise.resolve({
    ok: true,
    status: 200,
    json: () => Promise.resolve({
      position: { latitude: 51.6461, longitude: 339.8014, altitude: 408.5 },
      velocity: { vx: 7.5, vy: -0.3, vz: 0.1 },
      uncertainty: { position_km: 5.0, velocity_km_s: 0.1, confidence_level: 0.95 }
    })
  });
});

// Mock URL
global.URL = {
  createObjectURL: jest.fn(() => 'blob:mock'),
  revokeObjectURL: jest.fn(),
};

// Mock performance
if (!global.performance) {
  global.performance = {
    now: jest.fn(() => Date.now()),
  };
}

// Suppress console errors in tests
const originalError = console.error;
beforeAll(() => {
  console.error = (...args) => {
    if (
      typeof args[0] === 'string' &&
      (args[0].includes('Not implemented: HTMLFormElement.prototype.submit') ||
        args[0].includes('Not implemented: HTMLFormElement.prototype.reset'))
    ) {
      return;
    }
    originalError.call(console, ...args);
  };
});

afterAll(() => {
  console.error = originalError;
});

// Clear mocks after each test
afterEach(() => {
  jest.clearAllMocks();
  localStorageData.clear();
  localStorageMock.getItem.mockClear();
  localStorageMock.setItem.mockClear();
  localStorageMock.removeItem.mockClear();
  localStorageMock.clear.mockClear();
});
