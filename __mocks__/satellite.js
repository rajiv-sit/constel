/**
 * Mock for satellite.js library
 * Provides mock implementations of satellite.js functions
 */

export const twoline2satrec = jest.fn((tle1, tle2) => {
  // Validate TLE format
  if (!tle1 || !tle2) {
    return { error: 1 };
  }
  
  // Check TLE line lengths (should be 69 characters)
  if (tle1.length !== 69 || tle2.length !== 69) {
    return { error: 1 };
  }
  
  // Check TLE line format
  if (!tle1.startsWith('1 ') || !tle2.startsWith('2 ')) {
    return { error: 1 };
  }
  
  return {
    error: 0,
    satnum: 25544,
    epochyr: 21,
    epochdays: 1.0,
    ndot: 0.00002182,
    nddot: 0,
    bstar: 0.000041420,
    inclo: 0.9016,
    nodeo: 5.9314,
    ecco: 0.0002571,
    argpo: 0.6027,
    mo: 2.1062,
    no: 0.0015,
  };
});

export const propagate = jest.fn((satrec, date) => {
  if (!satrec || satrec.error) {
    return { position: null, velocity: null };
  }
  
  // Generate position based on date to simulate satellite movement
  const dateNum = date ? date.getTime() : 0;
  const offset = (dateNum % 86400000) / 86400000; // 0-1 based on time of day
  
  // Return mock ECI position and velocity with variation
  return {
    position: {
      x: -6045.7 + (offset * 100),
      y: 3490.0 + (offset * 100),
      z: 3066.0 + (offset * 100),
    },
    velocity: {
      x: -3.457 + (offset * 0.1),
      y: 6.618 + (offset * 0.1),
      z: 2.533 + (offset * 0.1),
    },
    error: 0,
  };
});

export const gstime = jest.fn((date) => {
  return 0.5;
});

export const eciToGeodetic = jest.fn((eci, gmst) => {
  const offset = eci ? (eci.x + 6045.7) / 100 : 0;

  // Return in radians (as satellite.js does)
  // Note: 5.9314 radians = 339.84 degrees, which wraps to -20.16 degrees
  return {
    latitude: 0.9016 + (offset * 0.01),  // radians
    longitude: -0.3522 + (offset * 0.01), // radians
    height: 408.5 + offset,     // km
  };
});

export const ecfToLla = jest.fn((ecf) => {
  return {
    latitude: 0.9016,
    longitude: 5.9314,
    height: 408.5,
  };
});

export const degreesLat = jest.fn((radians) => {
  return (radians * 180) / Math.PI;
});

export const degreesLong = jest.fn((radians) => {
  return (radians * 180) / Math.PI;
});

export const radiansDegrees = jest.fn((degrees) => {
  return (degrees * Math.PI) / 180;
});

export const radiansLat = jest.fn((degrees) => {
  return (degrees * Math.PI) / 180;
});

export const radiansLong = jest.fn((degrees) => {
  return (degrees * Math.PI) / 180;
});

export const validateTLE = jest.fn((tle1, tle2) => {
  if (!tle1 || !tle2) return false;
  if (tle1.length !== 69 || tle2.length !== 69) return false;
  return true;
});

export default {
  twoline2satrec,
  propagate,
  gstime,
  eciToGeodetic,
  ecfToLla,
  degreesLat,
  degreesLong,
  radiansDegrees,
  radiansLat,
  radiansLong,
  validateTLE,
};
