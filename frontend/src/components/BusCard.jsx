import React from 'react';
import { Link } from 'react-router-dom';
import { MapPinIcon, ClockIcon, UserIcon } from '@heroicons/react/24/outline';

export default function BusCard({ bus, currentLocation }) {
  const isActive = bus.active;
  const lastUpdate = currentLocation?.timestamp 
    ? new Date(currentLocation.timestamp).toLocaleTimeString() 
    : 'N/A';

  return (
    <div className="card hover:shadow-lg transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-bold text-gray-900">{bus.busNumber}</h3>
          <p className="text-gray-600">{bus.name}</p>
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
          isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
        }`}>
          {isActive ? 'Active' : 'Inactive'}
        </span>
      </div>

      <div className="space-y-2 mb-4">
        {bus.driver && (
          <div className="flex items-center text-sm text-gray-600">
            <UserIcon className="h-4 w-4 mr-2" />
            <span>{bus.driver.name}</span>
          </div>
        )}
        
        {currentLocation && (
          <>
            <div className="flex items-center text-sm text-gray-600">
              <MapPinIcon className="h-4 w-4 mr-2" />
              <span>
                {currentLocation.coords.lat.toFixed(4)}, {currentLocation.coords.lng.toFixed(4)}
              </span>
            </div>
            
            <div className="flex items-center text-sm text-gray-600">
              <ClockIcon className="h-4 w-4 mr-2" />
              <span>Last updated: {lastUpdate}</span>
            </div>
            
            {currentLocation.speed && (
              <div className="text-sm text-gray-600">
                Speed: {currentLocation.speed.toFixed(1)} km/h
              </div>
            )}
          </>
        )}
      </div>

      <Link 
        to={`/map/${bus.busNumber}`}
        className="btn-primary w-full text-center"
      >
        View on Map
      </Link>
    </div>
  );
}