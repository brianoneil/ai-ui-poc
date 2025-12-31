import { CurrentConditionsData, fetchCurrentConditions } from '@/services/currentConditionsService';
import { fetchSevenDayForecast, SevenDayForecastData } from '@/services/sevenDayForecastService';
import React, { createContext, ReactNode, useEffect, useState } from 'react';

export interface WeatherContextType {
  // Current conditions data (IBM Weather Channel)
  currentConditions: CurrentConditionsData | null;
  
  // 7-Day Forecast data (IBM Weather Channel)
  sevenDayForecast: SevenDayForecastData | null;
  
  // Location as "lat,lon" format for API calls
  geocode: string;
  
  // Location display name (city, region, country)
  locationName: string;
  
  // Loading and error states
  isLoading: boolean;
  error: string | null;
  
  // Methods
  setGeocode: (geocode: string, locationName?: string) => void;
  refreshWeather: () => Promise<void>;
}

export const WeatherContext = createContext<WeatherContextType | undefined>(undefined);

interface WeatherProviderProps {
  children: ReactNode;
  defaultGeocode?: string;
  defaultLocationName?: string;
}

export function WeatherProvider({
  children,
  defaultGeocode = '',
  defaultLocationName = ''
}: WeatherProviderProps) {
  const [currentConditions, setCurrentConditions] = useState<CurrentConditionsData | null>(null);
  const [sevenDayForecast, setSevenDayForecast] = useState<SevenDayForecastData | null>(null);
  const [geocode, setGeocodeState] = useState<string>(defaultGeocode);
  const [locationName, setLocationName] = useState<string>(defaultLocationName);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch weather data from IBM Weather Channel API
   * Fetches both current conditions and 7-day forecast in parallel
   */
  const fetchWeather = async (coords: string) => {
    if (!coords) {
      console.log('🌍 WeatherContext: No geocode provided, skipping fetch');
      return;
    }

    console.log('🌍 WeatherContext: Fetching weather for geocode:', coords);
    setIsLoading(true);
    setError(null);

    try {
      // Fetch current conditions and 7-day forecast in parallel
      const [conditions, forecast] = await Promise.all([
        fetchCurrentConditions(coords),
        fetchSevenDayForecast(coords),
      ]);
      
      console.log('🌍 WeatherContext: Received current conditions:', conditions.temperature + '°F', conditions.conditionText);
      console.log('🌍 WeatherContext: Received 7-day forecast:', forecast.days.length, 'days');
      
      setCurrentConditions(conditions);
      setSevenDayForecast(forecast);
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch weather data';
      setError(errorMessage);
      console.error('🌍 WeatherContext: Error fetching weather:', err);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Set the location geocode and optionally the display name
   * @param newGeocode - Location in "lat,lon" format
   * @param newLocationName - Optional display name (e.g., "San Francisco, CA")
   */
  const setGeocode = (newGeocode: string, newLocationName?: string) => {
    console.log('🌍 WeatherContext: Setting geocode:', newGeocode);
    setGeocodeState(newGeocode);
    if (newLocationName) {
      setLocationName(newLocationName);
    }
  };

  /**
   * Refresh weather data for current location
   */
  const refreshWeather = async () => {
    if (geocode) {
      await fetchWeather(geocode);
    }
  };

  // Fetch weather when geocode changes
  useEffect(() => {
    if (geocode) {
      fetchWeather(geocode);
    }
  }, [geocode]);

  const value: WeatherContextType = {
    currentConditions,
    sevenDayForecast,
    geocode,
    locationName,
    isLoading,
    error,
    setGeocode,
    refreshWeather,
  };

  return (
    <WeatherContext.Provider value={value}>
      {children}
    </WeatherContext.Provider>
  );
}
