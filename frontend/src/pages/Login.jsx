import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import OTPInput from '../components/OTPInput';
import { PhoneIcon, EnvelopeIcon, KeyIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

export default function Login() {
  const navigate = useNavigate();
  const { login, sendOTP, verifyOTP } = useAuth();
  const [loginType, setLoginType] = useState('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [showOTP, setShowOTP] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const result = await login(email, password);
    if (result.success) {
      if (result.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    }
    
    setLoading(false);
  };

  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!phone || phone.length < 10) {
      toast.error('Please enter a valid phone number');
      return;
    }
    
    setLoading(true);
    try {
      const response = await sendOTP(phone);
      setShowOTP(true);
      
      // Show OTP in development mode
      if (response.otp) {
        toast.success(`Development OTP: ${response.otp}`, { duration: 10000 });
      }
    } catch (error) {
      console.error('Failed to send OTP:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (otp) => {
    setLoading(true);
    
    const result = await verifyOTP(phone, otp);
    if (result.success) {
      if (result.role === 'driver') {
        navigate('/driver');
      } else {
        navigate('/');
      }
    }
    
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-gray-100 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome Back</h1>
          <p className="text-gray-600">Sign in to continue to Where is My Bus</p>
        </div>

        <div className="card">
          {/* Login Type Selector */}
          <div className="flex rounded-lg border border-gray-200 mb-6">
            <button
              onClick={() => {
                setLoginType('email');
                setShowOTP(false);
              }}
              className={`flex-1 px-4 py-2 rounded-l-lg flex items-center justify-center space-x-2 ${
                loginType === 'email'
                  ? 'bg-red-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <EnvelopeIcon className="h-5 w-5" />
              <span>Email</span>
            </button>
            <button
              onClick={() => {
                setLoginType('phone');
                setShowOTP(false);
              }}
              className={`flex-1 px-4 py-2 rounded-r-lg flex items-center justify-center space-x-2 ${
                loginType === 'phone'
                  ? 'bg-red-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <PhoneIcon className="h-5 w-5" />
              <span>Phone (Driver)</span>
            </button>
          </div>

          {/* Email Login Form */}
          {loginType === 'email' && (
            <form onSubmit={handleEmailLogin}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@whereismybus.com"
                      className="input pl-10"
                      required
                    />
                    <EnvelopeIcon className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="input pl-10"
                    />
                    <KeyIcon className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full mt-6"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>

              <div className="mt-4 text-center text-sm text-gray-600">
                Demo: admin@whereismybus.com / admin123
              </div>
            </form>
          )}

          {/* Phone Login Form */}
          {loginType === 'phone' && !showOTP && (
            <form onSubmit={handleSendOTP}>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9999999901"
                    className="input pl-10"
                    required
                  />
                  <PhoneIcon className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full mt-6"
              >
                {loading ? 'Sending OTP...' : 'Send OTP'}
              </button>

              <div className="mt-4 text-center text-sm text-gray-600">
                Demo drivers: 9999999901, 9999999902, 9999999903
              </div>
            </form>
          )}

          {/* OTP Verification */}
          {loginType === 'phone' && showOTP && (
            <div>
              <div className="text-center mb-6">
                <p className="text-gray-600">
                  Enter the 6-digit OTP sent to
                </p>
                <p className="font-semibold text-gray-900">{phone}</p>
              </div>

              <OTPInput length={6} onComplete={handleVerifyOTP} />

              <button
                onClick={() => setShowOTP(false)}
                className="w-full mt-6 text-gray-600 hover:text-gray-900"
              >
                Change Phone Number
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}