import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';
import { ArrowLeftIcon, ExclamationCircleIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

// Fix Leaflet icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.3/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.3/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.3/dist/images/marker-shadow.png',
});

const busIcon = L.icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/3448/3448339.png',
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -40]
});

const stopIcon = L.icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/2776/2776067.png',
  iconSize: [25, 25],
  iconAnchor: [12, 25],
  popupAnchor: [0, -25]
});

export default function MapView() {
  const { busNumber } = useParams();
  const { onLocationUpdate } = useSocket();
  const [bus, setBus] = useState(null);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [route, setRoute] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mapCenter, setMapCenter] = useState([28.6139, 77.2090]);

  useEffect(() => {
    fetchBusDetails();
  }, [busNumber]);

  useEffect(() => {
    if (!bus) return;
    
    const unsubscribe = onLocationUpdate((data) => {
      if (data.busId === bus._id) {
        setCurrentLocation({
          coords: data.coords,
          timestamp: data.timestamp,
          speed: data.speed
        });
        toast.success('Bus location updated!');
      }
    });

    return unsubscribe;
  }, [bus, onLocationUpdate]);

  const fetchBusDetails = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/buses/by-number/${busNumber}`);
      setBus(response.data.bus);
      setRoute(response.data.route || []);
      
      if (response.data.currentLocation) {
        setCurrentLocation(response.data.currentLocation);
        setMapCenter([
          response.data.currentLocation.coords.lat,
          response.data.currentLocation.coords.lng
        ]);
      }
    } catch (error) {
      console.error('Failed to fetch bus:', error);
      toast.error('Bus not found');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  if (!bus) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-12">
          <ExclamationCircleIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Bus Not Found</h2>
          <p className="text-gray-600 mb-6">
            The bus number "{busNumber}" does not exist in our system.
          </p>
          <Link to="/" className="btn-primary">
            Go Back to Search
          </Link>
        </div>
      </div>
    );
  }

  const routeCoords = route.map(point => [point.coords.lat, point.coords.lng]);

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <div className="bg-white shadow-md px-4 py-3">
        <div className="container mx-auto flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <Link to="/" className="text-gray-600 hover:text-gray-900">
              <ArrowLeftIcon className="h-6 w-6" />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                {bus.busNumber} - {bus.name}
              </h1>
              <p className="text-sm text-gray-600">
                {bus.active ? (
                  <span className="text-green-600">● Active</span>
                ) : (
                  <span className="text-gray-500">● Inactive</span>
                )}
                {currentLocation && (
                  <span className="ml-3">
                    Speed: {currentLocation.speed?.toFixed(1) || 0} km/h
                  </span>
                )}
              </p>
            </div>
          </div>
          
          {currentLocation && (
            <div className="text-sm text-gray-600">
              Last Updated: {new Date(currentLocation.timestamp).toLocaleTimeString()}
            </div>
          )}
        </div>
      </div>

      {/* Map */}
      <div className="flex-1">
        <MapContainer center={mapCenter} zoom={13} className="h-full w-full">
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />
          
          {/* Bus current location */}
          {currentLocation && (
            <>
              <Marker 
                position={[currentLocation.coords.lat, currentLocation.coords.lng]}
                icon={busIcon}
              >
                <Popup>
                  <div className="text-center">
                    <strong>{bus.busNumber}</strong><br/>
                    {bus.name}<br/>
                    {bus.driver && `Driver: ${bus.driver.name}`}<br/>
                    Speed: {currentLocation.speed?.toFixed(1) || 0} km/h
                  </div>
                </Popup>
              </Marker>
              
              {/* Accuracy circle */}
              <Circle
                center={[currentLocation.coords.lat, currentLocation.coords.lng]}
                radius={50}
                pathOptions={{ color: 'blue', fillColor: 'blue', fillOpacity: 0.1 }}
              />
            </>
          )}
          
          {/* Route stops */}
          {route.map((stop, index) => (
            <Marker
              key={stop._id}
              position={[stop.coords.lat, stop.coords.lng]}
              icon={stopIcon}
            >
              <Popup>
                <div className="text-center">
                  <strong>Stop {index + 1}</strong><br/>
                  {stop.stopName}
                </div>
              </Popup>
            </Marker>
          ))}
          
          {/* Route line */}
          {routeCoords.length > 0 && (
            <Polyline
              positions={routeCoords}
              pathOptions={{ color: 'red', weight: 3, opacity: 0.7 }}
            />
          )}
        </MapContainer>
      </div>
    </div>
  );
}