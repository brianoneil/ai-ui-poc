import { useContext } from 'react';
import { WeatherContext, WeatherContextType } from '@/contexts/WeatherContext';

/**
 * Custom hook to access weather context
 * Provides access to 7-day forecast data and location management
 * 
 * @throws Error if used outside of WeatherProvider
 * @returns WeatherContextType with forecast data and methods
 * 
 * @example
 * ```typescript
 * const { sevenDayForecast, isLoading, setGeocode } = useWeather();
 * 
 * // Set location by coordinates
 * setGeocode('37.7749,-122.4194', 'San Francisco, CA');
 * 
 * // Access forecast data
 * if (sevenDayForecast) {
 *   const today = sevenDayForecast.days[0];
 *   console.log(`Today's high: ${today.temperatureMax}°F`);
 * }
 * ```
 */
export function useWeather(): WeatherContextType {
  const context = useContext(WeatherContext);
  
  if (context === undefined) {
    throw new Error('useWeather must be used within a WeatherProvider');
  }
  
  return context;
}
