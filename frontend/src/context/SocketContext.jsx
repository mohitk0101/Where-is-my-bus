import React, { createContext, useContext, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const socketRef = useRef(null);
  const { user } = useAuth();

  useEffect(() => {
    // Connect to socket server
    socketRef.current = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000');

    socketRef.current.on('connect', () => {
      console.log('Socket connected');
      
      // Join appropriate rooms based on role
      if (user?.role === 'admin') {
        socketRef.current.emit('joinAdmin');
      } else if (user?.role === 'driver') {
        socketRef.current.emit('joinDriver', user.id);
      } else {
        socketRef.current.emit('joinPublic');
      }
    });

    socketRef.current.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [user]);

  const onLocationUpdate = (callback) => {
    if (socketRef.current) {
      socketRef.current.on('location-update', callback);
      return () => socketRef.current.off('location-update', callback);
    }
  };

  const onBusStatusChange = (callback) => {
    if (socketRef.current) {
      socketRef.current.on('bus-active', callback);
      socketRef.current.on('bus-inactive', callback);
      return () => {
        socketRef.current.off('bus-active', callback);
        socketRef.current.off('bus-inactive', callback);
      };
    }
  };

  return (
    <SocketContext.Provider value={{
      socket: socketRef.current,
      onLocationUpdate,
      onBusStatusChange
    }}>
      {children}
    </SocketContext.Provider>
  );
};