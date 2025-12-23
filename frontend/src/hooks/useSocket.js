import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'

export default function useSocket(onUpdate) {
  const socket = useRef(null)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    const socketUrl = import.meta.env.VITE_API_SOCKET || 'http://localhost:4000'
    
    socket.current = io(socketUrl, {
      transports: ['websocket'],
      reconnection: true
    })

    socket.current.on('connect', () => {
      console.log('Socket connected')
      setConnected(true)
      socket.current.emit('joinPublic')
    })

    socket.current.on('disconnect', () => {
      console.log('Socket disconnected')
      setConnected(false)
    })

    socket.current.on('track-update', (data) => {
      console.log('Track update received:', data)
      if (onUpdate) {
        onUpdate(data)
      }
    })

    return () => {
      if (socket.current) {
        socket.current.disconnect()
      }
    }
  }, [onUpdate])

  return { socket: socket.current, connected }
}