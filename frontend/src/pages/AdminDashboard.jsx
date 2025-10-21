import React, { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { 
  PlusIcon, 
  TrashIcon, 
  PencilIcon,
  TruckIcon,
  UserGroupIcon,
  ChartBarIcon,
  MapPinIcon
} from '@heroicons/react/24/outline';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [buses, setBuses] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [showBusForm, setShowBusForm] = useState(false);
  const [showDriverForm, setShowDriverForm] = useState(false);
  const [selectedTab, setSelectedTab] = useState('overview');

  // Bus form state
  const [busForm, setBusForm] = useState({
    busNumber: '',
    name: '',
    type: 'regular',
    capacity: 50,
    driverPhone: '',
    routeStops: []
  });

  // Driver form state
  const [driverForm, setDriverForm] = useState({
    name: '',
    phone: '',
    email: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, busesRes, driversRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/buses'),
        api.get('/admin/drivers')
      ]);
      
      setStats(statsRes.data.stats);
      setBuses(busesRes.data.buses);
      setDrivers(driversRes.data.drivers);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load dashboard data');
    }
  };

  const handleCreateBus = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/buses', busForm);
      toast.success('Bus created successfully');
      setShowBusForm(false);
      setBusForm({
        busNumber: '',
        name: '',
        type: 'regular',
        capacity: 50,
        driverPhone: '',
        routeStops: []
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create bus');
    }
  };

  const handleDeleteBus = async (busId) => {
    if (!confirm('Are you sure you want to delete this bus?')) return;
    
    try {
      await api.delete(`/admin/buses/${busId}`);
      toast.success('Bus deleted successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete bus');
    }
  };

  const handleCreateDriver = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/drivers', driverForm);
      toast.success('Driver created successfully');
      setShowDriverForm(false);
      setDriverForm({ name: '', phone: '', email: '' });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create driver');
    }
  };

  const handleDeleteDriver = async (driverId) => {
    if (!confirm('Are you sure you want to delete this driver?')) return;
    
    try {
      await api.delete(`/admin/drivers/${driverId}`);
      toast.success('Driver deleted successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete driver');
    }
  };

  const addRouteStop = () => {
    setBusForm({
      ...busForm,
      routeStops: [...busForm.routeStops, {
        stopName: '',
        coords: { lat: '', lng: '' }
      }]
    });
  };

  const updateRouteStop = (index, field, value) => {
    const stops = [...busForm.routeStops];
    if (field === 'lat' || field === 'lng') {
      stops[index].coords[field] = parseFloat(value) || 0;
    } else {
      stops[index][field] = value;
    }
    setBusForm({ ...busForm, routeStops: stops });
  };

  const removeRouteStop = (index) => {
    setBusForm({
      ...busForm,
      routeStops: busForm.routeStops.filter((_, i) => i !== index)
    });
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Admin Dashboard</h1>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="card bg-blue-50 border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-600 text-sm font-medium">Total Buses</p>
                <p className="text-2xl font-bold text-blue-900">{stats.totalBuses}</p>
              </div>
              <TruckIcon className="h-10 w-10 text-blue-500" />
            </div>
          </div>
          
          <div className="card bg-green-50 border-green-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-600 text-sm font-medium">Active Buses</p>
                <p className="text-2xl font-bold text-green-900">{stats.activeBuses}</p>
              </div>
              <ChartBarIcon className="h-10 w-10 text-green-500" />
            </div>
          </div>
          
          <div className="card bg-purple-50 border-purple-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-600 text-sm font-medium">Total Drivers</p>
                <p className="text-2xl font-bold text-purple-900">{stats.totalDrivers}</p>
              </div>
              <UserGroupIcon className="h-10 w-10 text-purple-500" />
            </div>
          </div>
          
          <div className="card bg-orange-50 border-orange-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-600 text-sm font-medium">Recent Tracks</p>
                <p className="text-2xl font-bold text-orange-900">{stats.recentTracks}</p>
              </div>
              <MapPinIcon className="h-10 w-10 text-orange-500" />
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setSelectedTab('overview')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              selectedTab === 'overview'
                ? 'border-red-500 text-red-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setSelectedTab('buses')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              selectedTab === 'buses'
                ? 'border-red-500 text-red-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Buses ({buses.length})
          </button>
          <button
            onClick={() => setSelectedTab('drivers')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              selectedTab === 'drivers'
                ? 'border-red-500 text-red-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Drivers ({drivers.length})
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {selectedTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Active Buses</h3>
            {buses.filter(b => b.active).length > 0 ? (
              <div className="space-y-3">
                {buses.filter(b => b.active).map(bus => (
                  <div key={bus._id} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <div>
                      <p className="font-medium">{bus.busNumber}</p>
                      <p className="text-sm text-gray-600">{bus.name}</p>
                    </div>
                    {bus.driver && (
                      <p className="text-sm text-gray-600">
                        Driver: {bus.driver.name}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">No active buses</p>
            )}
          </div>
          
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
            <p className="text-gray-500">Activity log coming soon...</p>
          </div>
        </div>
      )}

      {selectedTab === 'buses' && (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold">Manage Buses</h2>
            <button
              onClick={() => setShowBusForm(true)}
              className="btn-primary flex items-center space-x-2"
            >
              <PlusIcon className="h-5 w-5" />
              <span>Add Bus</span>
            </button>
          </div>

          {/* Bus Form Modal */}
          {showBusForm && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
                <h3 className="text-xl font-bold mb-4">Create New Bus</h3>
                
                <form onSubmit={handleCreateBus}>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Bus Number*</label>
                      <input
                        type="text"
                        value={busForm.busNumber}
                        onChange={(e) => setBusForm({...busForm, busNumber: e.target.value})}
                        className="input"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-1">Bus Name*</label>
                      <input
                        type="text"
                        value={busForm.name}
                        onChange={(e) => setBusForm({...busForm, name: e.target.value})}
                        className="input"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-1">Type</label>
                      <select
                        value={busForm.type}
                        onChange={(e) => setBusForm({...busForm, type: e.target.value})}
                        className="input"
                      >
                        <option value="regular">Regular</option>
                        <option value="express">Express</option>
                        <option value="luxury">Luxury</option>
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-1">Capacity</label>
                      <input
                        type="number"
                        value={busForm.capacity}
                        onChange={(e) => setBusForm({...busForm, capacity: parseInt(e.target.value)})}
                        className="input"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-1">Driver Phone</label>
                      <input
                        type="tel"
                        value={busForm.driverPhone}
                        onChange={(e) => setBusForm({...busForm, driverPhone: e.target.value})}
                        className="input"
                        placeholder="Optional"
                      />
                    </div>
                  </div>

                  {/* Route Stops */}
                  <div className="mb-4">
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium">Route Stops</label>
                      <button
                        type="button"
                        onClick={addRouteStop}
                        className="text-sm text-blue-600 hover:text-blue-700"
                      >
                        + Add Stop
                      </button>
                    </div>
                    
                    {busForm.routeStops.map((stop, index) => (
                      <div key={index} className="flex gap-2 mb-2">
                        <input
                          type="text"
                          placeholder="Stop name"
                          value={stop.stopName}
                          onChange={(e) => updateRouteStop(index, 'stopName', e.target.value)}
                          className="input flex-1"
                        />
                        <input
                          type="number"
                          placeholder="Latitude"
                          value={stop.coords.lat}
                          onChange={(e) => updateRouteStop(index, 'lat', e.target.value)}
                          className="input w-32"
                          step="any"
                        />
                        <input
                          type="number"
                          placeholder="Longitude"
                          value={stop.coords.lng}
                          onChange={(e) => updateRouteStop(index, 'lng', e.target.value)}
                          className="input w-32"
                          step="any"
                        />
                        <button
                          type="button"
                          onClick={() => removeRouteStop(index)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <TrashIcon className="h-5 w-5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end space-x-3">
                    <button
                      type="button"
                      onClick={() => setShowBusForm(false)}
                      className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn-primary">
                      Create Bus
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Buses List */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {buses.map(bus => (
              <div key={bus._id} className="card">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold text-lg">{bus.busNumber}</h3>
                    <p className="text-gray-600">{bus.name}</p>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    bus.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    {bus.active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                
                <div className="text-sm text-gray-600 space-y-1 mb-3">
                  <p>Type: {bus.type}</p>
                  <p>Capacity: {bus.capacity}</p>
                  {bus.driver && <p>Driver: {bus.driver.name}</p>}
                  <p>Stops: {bus.route?.length || 0}</p>
                </div>
                
                <button
                  onClick={() => handleDeleteBus(bus._id)}
                  className="text-red-600 hover:text-red-700 text-sm flex items-center"
                >
                  <TrashIcon className="h-4 w-4 mr-1" />
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedTab === 'drivers' && (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold">Manage Drivers</h2>
            <button
              onClick={() => setShowDriverForm(true)}
              className="btn-primary flex items-center space-x-2"
            >
              <PlusIcon className="h-5 w-5" />
              <span>Add Driver</span>
            </button>
          </div>

          {/* Driver Form Modal */}
          {showDriverForm && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-lg max-w-md w-full p-6">
                <h3 className="text-xl font-bold mb-4">Create New Driver</h3>
                
                <form onSubmit={handleCreateDriver}>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Name*</label>
                      <input
                        type="text"
                        value={driverForm.name}
                        onChange={(e) => setDriverForm({...driverForm, name: e.target.value})}
                        className="input"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-1">Phone*</label>
                      <input
                        type="tel"
                        value={driverForm.phone}
                        onChange={(e) => setDriverForm({...driverForm, phone: e.target.value})}
                        className="input"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium mb-1">Email</label>
                      <input
                        type="email"
                        value={driverForm.email}
                        onChange={(e) => setDriverForm({...driverForm, email: e.target.value})}
                        className="input"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end space-x-3 mt-6">
                    <button
                      type="button"
                      onClick={() => setShowDriverForm(false)}
                      className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn-primary">
                      Create Driver
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Drivers List */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {drivers.map(driver => (
              <div key={driver._id} className="card">
                <div className="mb-3">
                  <h3 className="font-bold text-lg">{driver.name}</h3>
                  <p className="text-gray-600">{driver.phone}</p>
                  {driver.email && <p className="text-gray-600 text-sm">{driver.email}</p>}
                </div>
                
                {driver.assignedBus ? (
                  <p className="text-sm text-green-600 mb-3">
                    Assigned to: {driver.assignedBus.busNumber}
                  </p>
                ) : (
                  <p className="text-sm text-gray-500 mb-3">No bus assigned</p>
                )}
                
                <button
                  onClick={() => handleDeleteDriver(driver._id)}
                  className="text-red-600 hover:text-red-700 text-sm flex items-center"
                >
                  <TrashIcon className="h-4 w-4 mr-1" />
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}