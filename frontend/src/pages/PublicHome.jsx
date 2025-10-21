import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MagnifyingGlassIcon, MapPinIcon } from '@heroicons/react/24/outline';
import api from '../services/api';
import BusCard from '../components/BusCard';
import toast from 'react-hot-toast';

export default function PublicHome() {
  const navigate = useNavigate();
  const [searchType, setSearchType] = useState('number');
  const [busNumber, setBusNumber] = useState('');
  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [activeBuses, setActiveBuses] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchActiveBuses();
  }, []);

  const fetchActiveBuses = async () => {
    try {
      const response = await api.get('/buses');
      setActiveBuses(response.data.buses.filter(bus => bus.active));
    } catch (error) {
      console.error('Failed to fetch buses:', error);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (searchType === 'number') {
        if (!busNumber) {
          toast.error('Please enter a bus number');
          return;
        }
        navigate(`/map/${busNumber}`);
      } else {
        if (!source || !destination) {
          toast.error('Please enter both source and destination');
          return;
        }
        navigate(`/search?source=${source}&dest=${destination}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Hero Section */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Track Your Bus in Real-Time
        </h1>
        <p className="text-xl text-gray-600">
          Find your bus location instantly with our live tracking system
        </p>
      </div>

      {/* Search Section */}
      <div className="max-w-3xl mx-auto mb-12">
        <div className="card">
          <div className="flex justify-center mb-6">
            <div className="inline-flex rounded-lg border border-gray-200">
              <button
                onClick={() => setSearchType('number')}
                className={`px-4 py-2 rounded-l-lg ${
                  searchType === 'number' 
                    ? 'bg-red-600 text-white' 
                    : 'bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                By Bus Number
              </button>
              <button
                onClick={() => setSearchType('route')}
                className={`px-4 py-2 rounded-r-lg ${
                  searchType === 'route' 
                    ? 'bg-red-600 text-white' 
                    : 'bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                By Route
              </button>
            </div>
          </div>

          <form onSubmit={handleSearch}>
            {searchType === 'number' ? (
              <div className="relative">
                <input
                  type="text"
                  placeholder="Enter bus number (e.g., EX-101)"
                  value={busNumber}
                  onChange={(e) => setBusNumber(e.target.value.toUpperCase())}
                  className="input pl-10"
                />
                <MagnifyingGlassIcon className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Enter source station"
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    className="input pl-10"
                  />
                  <MapPinIcon className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                </div>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Enter destination station"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="input pl-10"
                  />
                  <MapPinIcon className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full mt-6"
            >
              {loading ? 'Searching...' : 'Search Bus'}
            </button>
          </form>
        </div>
      </div>

      {/* Active Buses */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          Currently Active Buses ({activeBuses.length})
        </h2>
        
        {activeBuses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeBuses.map((bus) => (
              <BusCard 
                key={bus._id} 
                bus={bus} 
                currentLocation={bus.currentLocation}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-gray-100 rounded-lg">
            <p className="text-gray-600">No active buses at the moment</p>
          </div>
        )}
      </div>
    </div>
  );
}