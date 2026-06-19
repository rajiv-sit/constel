"""
Skyfield Backend Service
Provides satellite position estimation using Skyfield library

Endpoints:
  POST /api/satellite/estimate/skyfield - Estimate position
  GET /api/satellite/estimate/skyfield/health - Health check
"""

from flask import Flask, request, jsonify
from datetime import datetime
import logging
import json

# Try to import skyfield, provide helpful error if not available
try:
    from skyfield import api, wgs84
    from skyfield.data import hipparcos
    SKYFIELD_AVAILABLE = True
except ImportError:
    SKYFIELD_AVAILABLE = False
    print("WARNING: Skyfield not installed. Install with: pip install skyfield")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create Flask app
app = Flask(__name__)

class SkyfieldCalculator:
    """Skyfield satellite position calculator"""
    
    def __init__(self):
        """Initialize Skyfield calculator with ephemeris data"""
        if not SKYFIELD_AVAILABLE:
            raise RuntimeError("Skyfield library not available")
        
        try:
            logger.info("Loading Skyfield ephemeris data...")
            self.ts = api.load.timescale()
            self.eph = api.load('de421.bsp')
            self.earth = self.eph['earth']
            logger.info("Skyfield ephemeris data loaded successfully")
        except Exception as e:
            logger.error(f"Failed to load Skyfield data: {e}")
            raise
    
    def estimate_position(self, tle_line1, tle_line2, time_iso):
        """
        Estimate satellite position using Skyfield
        
        Args:
            tle_line1 (str): First line of TLE
            tle_line2 (str): Second line of TLE
            time_iso (str): ISO format time string (e.g., "2021-01-01T00:00:00Z")
        
        Returns:
            dict: Position, velocity, and uncertainty data
        
        Raises:
            ValueError: If TLE or time is invalid
        """
        try:
            # Parse TLE
            from skyfield.api import load
            satellites = load.tle_file_lines([tle_line1, tle_line2])
            sat = satellites[0]
            
            # Parse time
            t = self.ts.iso(time_iso)
            
            # Compute position
            astrometric = sat.at(t).apparent_from(self.earth)
            
            # Get geocentric position
            geocentric = astrometric.apparent_geocentric_position
            
            # Convert to lat/lon/alt
            lat, lon = wgs84.latlong_of(geocentric)
            alt = wgs84.height_of(geocentric)
            
            # Get velocity (in AU/day, convert to km/s)
            velocity = astrometric.apparent_geocentric_velocity.au_per_d
            # 1 AU = 149,597,870.7 km, 1 day = 86,400 seconds
            velocity_km_s = [v * 149597870.7 / 86400 for v in velocity]
            
            return {
                'position': {
                    'latitude': lat.degrees,
                    'longitude': lon.degrees,
                    'altitude': alt.km
                },
                'velocity': {
                    'vx': velocity_km_s[0],
                    'vy': velocity_km_s[1],
                    'vz': velocity_km_s[2]
                },
                'uncertainty': {
                    'position_km': 3.0,  # Skyfield typical accuracy
                    'velocity_km_s': 0.05,
                    'confidence_level': 0.95
                }
            }
        except Exception as e:
            logger.error(f"Skyfield estimation failed: {e}")
            raise ValueError(f"Skyfield estimation failed: {str(e)}")

# Initialize calculator
calculator = None

def init_calculator():
    """Initialize the Skyfield calculator"""
    global calculator
    try:
        calculator = SkyfieldCalculator()
        logger.info("Skyfield calculator initialized")
    except Exception as e:
        logger.error(f"Failed to initialize Skyfield calculator: {e}")
        calculator = None

# Routes

@app.route('/api/satellite/estimate/skyfield', methods=['POST'])
def estimate_position():
    """
    Estimate satellite position using Skyfield
    
    Request JSON:
    {
        "tle1": "1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990",
        "tle2": "2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12345",
        "time": "2021-01-01T00:00:00Z"
    }
    
    Response JSON:
    {
        "position": {
            "latitude": 51.6461,
            "longitude": 339.8014,
            "altitude": 408.5
        },
        "velocity": {
            "vx": 7.5,
            "vy": -0.3,
            "vz": 0.1
        },
        "uncertainty": {
            "position_km": 3.0,
            "velocity_km_s": 0.05,
            "confidence_level": 0.95
        }
    }
    """
    try:
        data = request.get_json(silent=True)
        
        # Validate input
        if not data:
            return jsonify({'error': 'No JSON data provided'}), 400
        
        required_fields = ['tle1', 'tle2', 'time']
        missing_fields = [f for f in required_fields if f not in data]
        if missing_fields:
            return jsonify({'error': f'Missing fields: {", ".join(missing_fields)}'}), 400

        if calculator is None:
            return jsonify({'error': 'Skyfield calculator not initialized'}), 503
        
        # Estimate position
        result = calculator.estimate_position(
            data['tle1'],
            data['tle2'],
            data['time']
        )
        
        return jsonify(result), 200
    
    except ValueError as e:
        logger.warning(f"Validation error: {e}")
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        logger.error(f"Unexpected error: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/api/satellite/estimate/skyfield/health', methods=['GET'])
def health_check():
    """
    Health check endpoint
    
    Response JSON:
    {
        "status": "ok",
        "algorithm": "Skyfield",
        "available": true
    }
    """
    return jsonify({
        'status': 'ok' if calculator else 'unavailable',
        'algorithm': 'Skyfield',
        'available': calculator is not None
    }), 200 if calculator else 503

@app.errorhandler(404)
def not_found(error):
    """Handle 404 errors"""
    return jsonify({'error': 'Endpoint not found'}), 404

@app.errorhandler(500)
def internal_error(error):
    """Handle 500 errors"""
    logger.error(f"Internal server error: {error}")
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    # Initialize calculator on startup
    init_calculator()
    
    if calculator:
        logger.info("Starting Skyfield backend service on port 3002")
        app.run(host='0.0.0.0', port=3002, debug=False)
    else:
        logger.error("Failed to initialize Skyfield calculator. Exiting.")
        exit(1)
