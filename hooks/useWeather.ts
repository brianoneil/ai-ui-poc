import { useContext } from 'react';
import { WeatherContext, WeatherContextType } from '@/contexts/WeatherContext';

/**
 * Custom hook to access weather context
 * @throws Error if used outside of WeatherProvider
 * @returns WeatherContextType
 */
export function useWeather(): WeatherContextType {
  const context = useContext(WeatherContext);
  
  if (context === undefined) {
    throw new Error('useWeather must be used within a WeatherProvider');
  }
  
  return context;
}

