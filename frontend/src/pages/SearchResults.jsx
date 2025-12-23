import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../services/api';
import BusCard from '../components/BusCard';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';

export default function SearchResults() {
  const [searchParams] = useSearchParams();
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const source = searchParams.get('source');
  const dest = searchParams.get('dest');

  useEffect(() => {
    if (source && dest) {
      searchBuses();
    }
  }, [source, dest]);

  const searchBuses = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/buses/search?source=${source}&dest=${dest}`);
      setBuses(response.data.buses);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <Link to="/" className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-6">
        <ArrowLeftIcon className="h-5 w-5 mr-2" />
        Back to Search
      </Link>

      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Search Results</h1>
        <p className="text-gray-600">
          Buses from <span className="font-semibold">{source}</span> to{' '}
          <span className="font-semibold">{dest}</span>
        </p>
      </div>

      {buses.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {buses.map((bus) => (
            <BusCard 
              key={bus._id} 
              bus={bus} 
              currentLocation={bus.currentLocation}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-gray-100 rounded-lg">
          <p className="text-gray-600 text-lg">
            No buses found for this route
          </p>
          <p className="text-gray-500 mt-2">
            Try searching with different stations
          </p>
        </div>
      )}
    </div>
  );
}