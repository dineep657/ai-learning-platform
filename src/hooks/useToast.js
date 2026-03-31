// hooks/useToast.js — Toast notification system
import { useState, useCallback } from 'react'

export function useToast() {
  const [toasts, setToasts] = useState([])

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random()
    const newToast = { id, message, type, duration }
    
    setToasts(prev => [...prev, newToast])
    
    // Auto remove after duration
    setTimeout(() => {
      removeToast(id)
    }, duration)
    
    return id
  }, [])

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const success = useCallback((message, duration) => 
    addToast(message, 'success', duration), [addToast])
  
  const error = useCallback((message, duration) => 
    addToast(message, 'error', duration), [addToast])
  
  const info = useCallback((message, duration) => 
    addToast(message, 'info', duration), [addToast])

  return { toasts, addToast, removeToast, success, error, info }
}
