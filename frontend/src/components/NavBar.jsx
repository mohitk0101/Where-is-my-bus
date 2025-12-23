import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  HomeIcon, 
  MapIcon, 
  UserIcon, 
  ArrowRightOnRectangleIcon,
  CogIcon
} from '@heroicons/react/24/outline';

export default function NavBar() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="bg-gray-900 text-white shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <MapIcon className="h-8 w-8 text-red-500" />
            <span className="font-bold text-xl">Where is My Bus</span>
          </Link>

          {/* Navigation Links */}
          <div className="flex items-center space-x-6">
            <Link to="/" className="flex items-center space-x-1 hover:text-red-400 transition">
              <HomeIcon className="h-5 w-5" />
              <span>Home</span>
            </Link>

            {isAuthenticated ? (
              <>
                {user?.role === 'driver' && (
                  <Link to="/driver" className="flex items-center space-x-1 hover:text-red-400 transition">
                    <UserIcon className="h-5 w-5" />
                    <span>Dashboard</span>
                  </Link>
                )}
                
                {user?.role === 'admin' && (
                  <Link to="/admin" className="flex items-center space-x-1 hover:text-red-400 transition">
                    <CogIcon className="h-5 w-5" />
                    <span>Admin</span>
                  </Link>
                )}
                
                <div className="flex items-center space-x-3">
                  <span className="text-sm text-gray-300">
                    {user?.name || user?.email || user?.phone}
                  </span>
                  <button
                    onClick={handleLogout}
                    className="flex items-center space-x-1 px-3 py-1 bg-red-600 rounded hover:bg-red-700 transition"
                  >
                    <ArrowRightOnRectangleIcon className="h-4 w-4" />
                    <span>Logout</span>
                  </button>
                </div>
              </>
            ) : (
              <Link 
                to="/login" 
                className="px-4 py-2 bg-red-600 rounded hover:bg-red-700 transition"
              >
                Login
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}