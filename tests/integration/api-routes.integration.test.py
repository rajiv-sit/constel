"""
Integration Tests for API Routes
Tests the Flask API endpoints for satellite estimation
"""

import unittest
import json
from unittest.mock import patch, MagicMock
import sys
import os

# Add server directory to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../server'))

# Mock skyfield before importing
sys.modules['skyfield'] = MagicMock()
sys.modules['skyfield.api'] = MagicMock()
sys.modules['skyfield.data'] = MagicMock()

from routes import estimation_bp, set_calculator

class TestAPIRoutes(unittest.TestCase):
    """Test cases for API routes"""
    
    def setUp(self):
        """Set up test client"""
        from flask import Flask
        
        self.app = Flask(__name__)
        self.app.register_blueprint(estimation_bp)
        self.client = self.app.test_client()
        self.app.config['TESTING'] = True
    
    def test_sgp4_health_check(self):
        """Test SGP4 health check endpoint"""
        response = self.client.get('/api/satellite/estimate/sgp4/health')
        
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertEqual(data['algorithm'], 'SGP4')
        self.assertTrue(data['available'])
    
    def test_skyfield_health_check_unavailable(self):
        """Test Skyfield health check when unavailable"""
        response = self.client.get('/api/satellite/estimate/skyfield/health')
        
        self.assertEqual(response.status_code, 503)
        data = json.loads(response.data)
        self.assertEqual(data['algorithm'], 'Skyfield')
        self.assertFalse(data['available'])
    
    def test_orekit_health_check(self):
        """Test Orekit health check endpoint"""
        response = self.client.get('/api/satellite/estimate/orekit/health')
        
        self.assertEqual(response.status_code, 503)
        data = json.loads(response.data)
        self.assertEqual(data['algorithm'], 'Orekit')
        self.assertFalse(data['available'])
    
    def test_compare_health_check(self):
        """Test comparison health check endpoint"""
        response = self.client.get('/api/satellite/estimate/compare/health')
        
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertTrue(data['available'])
    
    def test_status_endpoint(self):
        """Test status endpoint"""
        response = self.client.get('/api/satellite/estimate/status')
        
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertIn('services', data)
        self.assertIn('sgp4', data['services'])
        self.assertIn('skyfield', data['services'])
        self.assertIn('orekit', data['services'])
    
    def test_sgp4_estimation_endpoint(self):
        """Test SGP4 estimation endpoint"""
        payload = {
            'tle1': '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990',
            'tle2': '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12345',
            'time': '2021-01-01T00:00:00Z'
        }
        
        response = self.client.post(
            '/api/satellite/estimate/sgp4',
            data=json.dumps(payload),
            content_type='application/json'
        )
        
        # SGP4 should return error (client-side only)
        self.assertEqual(response.status_code, 400)
        data = json.loads(response.data)
        self.assertIn('error', data)
    
    def test_skyfield_estimation_no_calculator(self):
        """Test Skyfield estimation when calculator unavailable"""
        payload = {
            'tle1': '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990',
            'tle2': '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12345',
            'time': '2021-01-01T00:00:00Z'
        }
        
        response = self.client.post(
            '/api/satellite/estimate/skyfield',
            data=json.dumps(payload),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, 503)
        data = json.loads(response.data)
        self.assertIn('error', data)
    
    def test_skyfield_estimation_missing_fields(self):
        """Test Skyfield estimation with missing fields"""
        payload = {
            'tle1': '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990'
            # Missing tle2 and time
        }
        
        response = self.client.post(
            '/api/satellite/estimate/skyfield',
            data=json.dumps(payload),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, 400)
        data = json.loads(response.data)
        self.assertIn('Missing fields', data['error'])
    
    def test_orekit_estimation_endpoint(self):
        """Test Orekit estimation endpoint"""
        payload = {
            'tle1': '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990',
            'tle2': '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12345',
            'time': '2021-01-01T00:00:00Z'
        }
        
        response = self.client.post(
            '/api/satellite/estimate/orekit',
            data=json.dumps(payload),
            content_type='application/json'
        )
        
        # Orekit not yet implemented
        self.assertEqual(response.status_code, 501)
        data = json.loads(response.data)
        self.assertIn('error', data)
    
    def test_compare_endpoint_no_data(self):
        """Test comparison endpoint with no data"""
        response = self.client.post(
            '/api/satellite/estimate/compare',
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, 400)
        data = json.loads(response.data)
        self.assertIn('error', data)
    
    def test_compare_endpoint_missing_fields(self):
        """Test comparison endpoint with missing fields"""
        payload = {
            'tle1': '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990'
            # Missing other fields
        }
        
        response = self.client.post(
            '/api/satellite/estimate/compare',
            data=json.dumps(payload),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, 400)
        data = json.loads(response.data)
        self.assertIn('Missing fields', data['error'])
    
    def test_compare_endpoint_invalid_estimators(self):
        """Test comparison endpoint with invalid estimators list"""
        payload = {
            'tle1': '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990',
            'tle2': '2 25544  51.6461 339.8014 0002571  34.5857 120.4689 15.48919393 12345',
            'time': '2021-01-01T00:00:00Z',
            'estimators': []  # Empty list
        }
        
        response = self.client.post(
            '/api/satellite/estimate/compare',
            data=json.dumps(payload),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, 400)
        data = json.loads(response.data)
        self.assertIn('error', data)
    
    def test_batch_endpoint_no_data(self):
        """Test batch endpoint with no data"""
        response = self.client.post(
            '/api/satellite/estimate/batch',
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, 400)
        data = json.loads(response.data)
        self.assertIn('error', data)
    
    def test_batch_endpoint_missing_fields(self):
        """Test batch endpoint with missing fields"""
        payload = {
            'tle1': '1 25544U 98067A   21001.00000000  .00002182  00000-0  41420-4 0  9990'
            # Missing other fields
        }
        
        response = self.client.post(
            '/api/satellite/estimate/batch',
            data=json.dumps(payload),
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, 400)
        data = json.loads(response.data)
        self.assertIn('Missing fields', data['error'])
    
    def test_404_not_found(self):
        """Test 404 error handling"""
        response = self.client.get('/api/satellite/estimate/nonexistent')
        
        self.assertEqual(response.status_code, 404)
        data = json.loads(response.data)
        self.assertIn('error', data)


class TestAPIRoutesIntegration(unittest.TestCase):
    """Integration tests for API routes"""
    
    def setUp(self):
        """Set up test client"""
        from flask import Flask
        
        self.app = Flask(__name__)
        self.app.register_blueprint(estimation_bp)
        self.client = self.app.test_client()
        self.app.config['TESTING'] = True
    
    def test_response_format(self):
        """Test that responses are valid JSON"""
        response = self.client.get('/api/satellite/estimate/status')
        
        self.assertEqual(response.content_type, 'application/json')
        try:
            data = json.loads(response.data)
            self.assertIsInstance(data, dict)
        except json.JSONDecodeError:
            self.fail("Response is not valid JSON")
    
    def test_error_response_format(self):
        """Test that error responses have correct format"""
        response = self.client.get('/api/satellite/estimate/nonexistent')
        
        self.assertEqual(response.content_type, 'application/json')
        data = json.loads(response.data)
        self.assertIn('error', data)


if __name__ == '__main__':
    unittest.main()
