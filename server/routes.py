"""
API Routes for Satellite Estimation
Provides endpoints for position estimation, comparison, and analysis
"""

from flask import Blueprint, request, jsonify
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

# Create blueprint for estimation routes
estimation_bp = Blueprint('estimation', __name__, url_prefix='/api/satellite/estimate')

# Global calculator instance (will be set by main app)
calculator = None

def set_calculator(calc):
    """Set the calculator instance"""
    global calculator
    calculator = calc

# ==================== SGP4 Routes ====================

@estimation_bp.route('/sgp4', methods=['POST'])
def estimate_sgp4():
    """
    Estimate satellite position using SGP4
    
    Request JSON:
    {
        "tle1": "...",
        "tle2": "...",
        "time": "2021-01-01T00:00:00Z"
    }
    """
    try:
        data = request.get_json(silent=True)
        
        if not data:
            return jsonify({'error': 'No JSON data provided'}), 400
        
        required_fields = ['tle1', 'tle2', 'time']
        missing_fields = [f for f in required_fields if f not in data]
        if missing_fields:
            return jsonify({'error': f'Missing fields: {", ".join(missing_fields)}'}), 400
        
        # SGP4 is handled by JavaScript, return error
        return jsonify({
            'error': 'SGP4 estimation should be performed client-side',
            'message': 'Use SGP4Estimator in JavaScript for local estimation'
        }), 400
    
    except Exception as e:
        logger.error(f"SGP4 estimation error: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@estimation_bp.route('/sgp4/health', methods=['GET'])
def sgp4_health():
    """Health check for SGP4 (always available)"""
    return jsonify({
        'status': 'ok',
        'algorithm': 'SGP4',
        'available': True,
        'location': 'client-side'
    }), 200

# ==================== Skyfield Routes ====================

@estimation_bp.route('/skyfield', methods=['POST'])
def estimate_skyfield():
    """
    Estimate satellite position using Skyfield
    
    Request JSON:
    {
        "tle1": "...",
        "tle2": "...",
        "time": "2021-01-01T00:00:00Z"
    }
    """
    try:
        data = request.get_json(silent=True)
        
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
        logger.warning(f"Skyfield validation error: {e}")
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        logger.error(f"Skyfield estimation error: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@estimation_bp.route('/skyfield/health', methods=['GET'])
def skyfield_health():
    """Health check for Skyfield"""
    return jsonify({
        'status': 'ok' if calculator else 'unavailable',
        'algorithm': 'Skyfield',
        'available': calculator is not None
    }), 200 if calculator else 503

# ==================== Orekit Routes ====================

@estimation_bp.route('/orekit', methods=['POST'])
def estimate_orekit():
    """
    Estimate satellite position using Orekit
    
    Request JSON:
    {
        "tle1": "...",
        "tle2": "...",
        "time": "2021-01-01T00:00:00Z"
    }
    """
    try:
        data = request.get_json(silent=True)
        
        if not data:
            return jsonify({'error': 'No JSON data provided'}), 400
        
        required_fields = ['tle1', 'tle2', 'time']
        missing_fields = [f for f in required_fields if f not in data]
        if missing_fields:
            return jsonify({'error': f'Missing fields: {", ".join(missing_fields)}'}), 400
        
        # Orekit backend not yet implemented
        return jsonify({
            'error': 'Orekit backend not yet implemented',
            'message': 'Orekit Java backend service coming in Phase 3'
        }), 501
    
    except Exception as e:
        logger.error(f"Orekit estimation error: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@estimation_bp.route('/orekit/health', methods=['GET'])
def orekit_health():
    """Health check for Orekit"""
    return jsonify({
        'status': 'unavailable',
        'algorithm': 'Orekit',
        'available': False,
        'message': 'Orekit backend coming in Phase 3'
    }), 503

# ==================== Comparison Routes ====================

@estimation_bp.route('/compare', methods=['POST'])
def compare_estimators():
    """
    Compare multiple estimators
    
    Request JSON:
    {
        "tle1": "...",
        "tle2": "...",
        "time": "2021-01-01T00:00:00Z",
        "estimators": ["sgp4", "skyfield"]
    }
    """
    try:
        data = request.get_json(silent=True)
        
        if not data:
            return jsonify({'error': 'No JSON data provided'}), 400
        
        required_fields = ['tle1', 'tle2', 'time', 'estimators']
        missing_fields = [f for f in required_fields if f not in data]
        if missing_fields:
            return jsonify({'error': f'Missing fields: {", ".join(missing_fields)}'}), 400
        
        estimators = data.get('estimators', [])
        if not isinstance(estimators, list) or len(estimators) == 0:
            return jsonify({'error': 'estimators must be a non-empty list'}), 400
        
        results = []
        
        for estimator_name in estimators:
            if estimator_name == 'sgp4':
                results.append({
                    'estimator': 'sgp4',
                    'error': 'SGP4 estimation should be performed client-side'
                })
            elif estimator_name == 'skyfield':
                try:
                    if calculator is None:
                        results.append({
                            'estimator': 'skyfield',
                            'error': 'Skyfield calculator not initialized'
                        })
                    else:
                        result = calculator.estimate_position(
                            data['tle1'],
                            data['tle2'],
                            data['time']
                        )
                        results.append({
                            'estimator': 'skyfield',
                            'result': result
                        })
                except Exception as e:
                    results.append({
                        'estimator': 'skyfield',
                        'error': str(e)
                    })
            elif estimator_name == 'orekit':
                results.append({
                    'estimator': 'orekit',
                    'error': 'Orekit backend not yet implemented'
                })
            else:
                results.append({
                    'estimator': estimator_name,
                    'error': f'Unknown estimator: {estimator_name}'
                })
        
        return jsonify({
            'timestamp': datetime.utcnow().isoformat() + 'Z',
            'tle1': data['tle1'],
            'tle2': data['tle2'],
            'time': data['time'],
            'results': results
        }), 200
    
    except Exception as e:
        logger.error(f"Comparison error: {e}")
        return jsonify({'error': 'Internal server error'}), 500

@estimation_bp.route('/compare/health', methods=['GET'])
def compare_health():
    """Health check for comparison endpoint"""
    return jsonify({
        'status': 'ok',
        'endpoint': 'compare',
        'available': True
    }), 200

# ==================== Batch Routes ====================

@estimation_bp.route('/batch', methods=['POST'])
def batch_estimation():
    """
    Batch estimation for multiple times
    
    Request JSON:
    {
        "tle1": "...",
        "tle2": "...",
        "times": ["2021-01-01T00:00:00Z", "2021-01-01T01:00:00Z"],
        "estimator": "skyfield"
    }
    """
    try:
        data = request.get_json(silent=True)
        
        if not data:
            return jsonify({'error': 'No JSON data provided'}), 400
        
        required_fields = ['tle1', 'tle2', 'times', 'estimator']
        missing_fields = [f for f in required_fields if f not in data]
        if missing_fields:
            return jsonify({'error': f'Missing fields: {", ".join(missing_fields)}'}), 400
        
        times = data.get('times', [])
        if not isinstance(times, list) or len(times) == 0:
            return jsonify({'error': 'times must be a non-empty list'}), 400
        
        estimator_name = data.get('estimator', 'skyfield')
        
        results = []
        
        if estimator_name == 'skyfield':
            if calculator is None:
                return jsonify({'error': 'Skyfield calculator not initialized'}), 503
            
            for time_str in times:
                try:
                    result = calculator.estimate_position(
                        data['tle1'],
                        data['tle2'],
                        time_str
                    )
                    results.append({
                        'time': time_str,
                        'result': result,
                        'error': None
                    })
                except Exception as e:
                    results.append({
                        'time': time_str,
                        'result': None,
                        'error': str(e)
                    })
        else:
            return jsonify({'error': f'Estimator {estimator_name} not supported for batch'}), 400
        
        return jsonify({
            'timestamp': datetime.utcnow().isoformat() + 'Z',
            'estimator': estimator_name,
            'count': len(results),
            'results': results
        }), 200
    
    except Exception as e:
        logger.error(f"Batch estimation error: {e}")
        return jsonify({'error': 'Internal server error'}), 500

# ==================== Status Routes ====================

@estimation_bp.route('/status', methods=['GET'])
def status():
    """Get overall status of estimation services"""
    return jsonify({
        'timestamp': datetime.utcnow().isoformat() + 'Z',
        'services': {
            'sgp4': {
                'available': True,
                'location': 'client-side',
                'accuracy_km': 5
            },
            'skyfield': {
                'available': calculator is not None,
                'location': 'backend',
                'accuracy_km': 3
            },
            'orekit': {
                'available': False,
                'location': 'backend',
                'accuracy_km': 1,
                'status': 'coming in Phase 3'
            }
        }
    }), 200

# ==================== Error Handlers ====================

@estimation_bp.app_errorhandler(404)
def not_found(error):
    """Handle 404 errors"""
    return jsonify({'error': 'Endpoint not found'}), 404

@estimation_bp.errorhandler(500)
def internal_error(error):
    """Handle 500 errors"""
    logger.error(f"Internal server error: {error}")
    return jsonify({'error': 'Internal server error'}), 500
