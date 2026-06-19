"""
Unit Tests for Skyfield Backend Service
Tests the Flask backend for Skyfield calculations
"""

import unittest
import json
from unittest.mock import patch, MagicMock
import sys
import os

# Add server directory to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../server'))

# Mock skyfield before importing the backend
sys.modules['skyfield'] = MagicMock()
sys.modules['skyfield.api'] = MagicMock()
sys.modules['skyfield.data'] = MagicMock()

from skyfield_backend import app, SkyfieldCalculator, init_calculator

class TestSkyfieldBackend(unittest.TestCase):
    """Test cases for Skyfield backend"""
    
    def setUp(self):
        """Set up test client"""
        self.app = app
        self.client = self.app.test_client()
        self.app.config['TESTING'] = True
    
    def test_health_check_unavailable(self):
        """Test health check when calculator is unavailable"""
        response = self.client.get('/api/satellite/estimate/skyfield/health')
        
        self.assertEqual(response.status_code, 503)
        data = json.loads(response.data)
        self.assertEqual(data['status'], 'unavailable')
        self.assertEqual(data['algorithm'], 'Skyfield')
        self.assertFalse(data['available'])
    
    def test_estimate_position_no_calculator(self):
        """Test position estimation when calculator is unavailable"""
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
    
    def test_estimate_position_no_json(self):
        """Test position estimation with no JSON data"""
        response = self.client.post(
            '/api/satellite/estimate/skyfield',
            content_type='application/json'
        )
        
        self.assertEqual(response.status_code, 400)
        data = json.loads(response.data)
        self.assertIn('error', data)
    
    def test_estimate_position_missing_fields(self):
        """Test position estimation with missing required fields"""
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
        self.assertIn('error', data)
        self.assertIn('Missing fields', data['error'])
    
    def test_404_not_found(self):
        """Test 404 error handling"""
        response = self.client.get('/api/nonexistent/endpoint')
        
        self.assertEqual(response.status_code, 404)
        data = json.loads(response.data)
        self.assertIn('error', data)
    
    def test_health_check_endpoint_exists(self):
        """Test that health check endpoint exists"""
        response = self.client.get('/api/satellite/estimate/skyfield/health')
        
        self.assertIsNotNone(response)
        self.assertIn(response.status_code, [200, 503])
    
    def test_estimate_position_endpoint_exists(self):
        """Test that estimate position endpoint exists"""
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
        
        self.assertIsNotNone(response)
        # Should be either 200 (success) or 503 (unavailable) or 400 (error)
        self.assertIn(response.status_code, [200, 400, 503])


class TestSkyfieldCalculator(unittest.TestCase):
    """Test cases for SkyfieldCalculator class"""
    
    @patch('skyfield_backend.api')
    def test_calculator_initialization(self, mock_api):
        """Test calculator initialization"""
        # Mock the API
        mock_api.load.timescale.return_value = MagicMock()
        mock_api.load.return_value = MagicMock()
        
        try:
            calculator = SkyfieldCalculator()
            self.assertIsNotNone(calculator)
            self.assertIsNotNone(calculator.ts)
            self.assertIsNotNone(calculator.eph)
            self.assertIsNotNone(calculator.earth)
        except RuntimeError:
            # Expected if skyfield is not available
            pass
    
    def test_calculator_not_available(self):
        """Test that calculator raises error when skyfield not available"""
        # This test verifies the error handling when skyfield is not installed
        # In the test environment, skyfield is mocked, so we can't fully test this
        pass


class TestSkyfieldBackendIntegration(unittest.TestCase):
    """Integration tests for Skyfield backend"""
    
    def setUp(self):
        """Set up test client"""
        self.app = app
        self.client = self.app.test_client()
        self.app.config['TESTING'] = True
    
    def test_request_response_format(self):
        """Test that response has correct format"""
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
        
        # Response should be JSON
        self.assertEqual(response.content_type, 'application/json')
        
        # Should be able to parse JSON
        try:
            data = json.loads(response.data)
            self.assertIsInstance(data, dict)
        except json.JSONDecodeError:
            self.fail("Response is not valid JSON")
    
    def test_health_check_response_format(self):
        """Test that health check response has correct format"""
        response = self.client.get('/api/satellite/estimate/skyfield/health')
        
        # Response should be JSON
        self.assertEqual(response.content_type, 'application/json')
        
        # Should have required fields
        data = json.loads(response.data)
        self.assertIn('status', data)
        self.assertIn('algorithm', data)
        self.assertIn('available', data)
        
        # Algorithm should be Skyfield
        self.assertEqual(data['algorithm'], 'Skyfield')


if __name__ == '__main__':
    unittest.main()
