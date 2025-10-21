import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import { 
  PlayIcon, 
  StopIcon, 
  MapPinIcon,
  ClockIcon,
  TruckIcon,
  SignalIcon
} from '@heroicons/react/24/outline';

export default function DriverDashboard() {
  const { user } = useAuth();
  const [tracking, setTracking] = useState(false);
  const [bus, setBus] = useState(null);
  const [location, setLocation] = useState(null);
  const [trackCount, setTrackCount] = useState(0);
  const intervalRef = useRef(null);
  const watchIdRef = useRef(null);

  useEffect(() => {
    fetchBusDetails();
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, []);

  const fetchBusDetails = async () => {
    try {
      const response = await api.get('/driver/my-bus');
      setBus(response.data.bus);
    } catch (error) {
      console.error('Failed to fetch bus:', error);
    }
  };

  const startTracking = async () => {
    try {
      await api.post('/driver/start-tracking');
      setTracking(true);
      toast.success('Tracking started');
      
      // Start real GPS tracking
      if (navigator.geolocation) {
        watchIdRef.current = navigator.geolocation.watchPosition(
          (position) => {
            const newLocation = {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
              speed: position.coords.speed ? position.coords.speed * 3.6 : 0,
              heading: position.coords.heading || 0,
              accuracy: position.coords.accuracy
            };
            setLocation(newLocation);
            sendLocation(newLocation);
          },
          (error) => {
            console.error('GPS error:', error);
            // Fallback to mock location
            startMockTracking();
          },
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
          }
        );
      } else {
        // Use mock tracking if geolocation not available
        startMockTracking();
      }
    } catch (error) {
      toast.error('Failed to start tracking');
    }
  };

  const startMockTracking = () => {
    toast.info('Using simulated GPS (real GPS not available)');
    let lat = 28.6139;
    let lng = 77.2090;
    
    intervalRef.current = setInterval(() => {
      lat += (Math.random() - 0.5) * 0.001;
      lng += (Math.random() - 0.5) * 0.001;
      const mockLocation = {
        lat,
        lng,
        speed: 20 + Math.random() * 30,
        heading: Math.random() * 360,
        accuracy: 10 + Math.random() * 20
      };
      setLocation(mockLocation);
      sendLocation(mockLocation);
    }, 5000);
  };

  const sendLocation = async (locationData) => {
    try {
      await api.post('/driver/track', locationData);
      setTrackCount(prev => prev + 1);
    } catch (error) {
      console.error('Failed to send location:', error);
    }
  };

  const stopTracking = async () => {
    try {
      await api.post('/driver/stop-tracking');
      setTracking(false);
      toast.success('Tracking stopped');
      
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      
      if (watchIdRef.current) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    } catch (error) {
      toast.error('Failed to stop tracking');
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Driver Dashboard</h1>

      {/* Bus Information */}
      {bus ? (
        <div className="card mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <TruckIcon className="h-8 w-8 text-red-600" />
              <div>
                <h2 className="text-xl font-bold">{bus.busNumber}</h2>
                <p className="text-gray-600">{bus.name}</p>
              </div>
            </div>
            
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              tracking ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
            }`}>
              {tracking ? 'Tracking Active' : 'Not Tracking'}
            </span>
          </div>

          {/* Route Information */}
          {bus.route && bus.route.length > 0 && (
            <div className="border-t pt-4">
              <h3 className="font-semibold mb-2">Route Stops:</h3>
              <div className="flex flex-wrap gap-2">
                {bus.route.map((stop, index) => (
                  <span key={stop._id} className="px-2 py-1 bg-gray-100 rounded text-sm">
                    {index + 1}. {stop.stopName}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="card mb-8">
          <p className="text-gray-600">No bus assigned. Please contact admin.</p>
        </div>
      )}

      {/* Tracking Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Tracking Control</h3>
          
          {!tracking ? (
            <button
              onClick={startTracking}
              disabled={!bus}
              className="btn-primary w-full flex items-center justify-center space-x-2"
            >
              <PlayIcon className="h-5 w-5" />
              <span>Start Tracking</span>
            </button>
          ) : (
            <button
              onClick={stopTracking}
              className="w-full px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center justify-center space-x-2"
            >
              <StopIcon className="h-5 w-5" />
              <span>Stop Tracking</span>
            </button>
          )}
        </div>

        {/* Current Location */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Current Status</h3>
          
          {location ? (
            <div className="space-y-2 text-sm">
              <div className="flex items-center space-x-2">
                <MapPinIcon className="h-4 w-4 text-gray-500" />
                <span>
                  {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
                </span>
              </div>
              
              <div className="flex items-center space-x-2">
                <SignalIcon className="h-4 w-4 text-gray-500" />
                <span>Speed: {location.speed.toFixed(1)} km/h</span>
              </div>
              
              <div className="flex items-center space-x-2">
                <ClockIcon className="h-4 w-4 text-gray-500" />
                <span>Updates sent: {trackCount}</span>
              </div>
            </div>
          ) : (
            <p className="text-gray-500">Location not available</p>
          )}
        </div>
      </div>

      {/* Instructions */}
      <div className="card bg-blue-50 border-blue-200">
        <h3 className="font-semibold text-blue-900 mb-2">Instructions:</h3>
        <ul className="space-y-1 text-sm text-blue-800">
          <li>• Start tracking when you begin your route</li>
          <li>• Keep the app open for continuous updates</li>
          <li>• Stop tracking when you complete your route</li>
          <li>• Ensure GPS/Location is enabled on your device</li>
        </ul>
      </div>
    </div>
  );
}