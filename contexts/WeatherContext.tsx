import { getCurrentWeather, getForecastWeather } from '@/services/weather';
import type { CurrentWeatherResponse, ForecastWeatherResponse } from '@/types/weather';
import React, { createContext, ReactNode, useEffect, useState } from 'react';

export interface WeatherContextType {
  currentWeather: CurrentWeatherResponse | null;
  forecast: ForecastWeatherResponse | null;
  location: string;
  isLoading: boolean;
  error: string | null;
  setLocation: (location: string) => void;
  refreshWeather: () => Promise<void>;
}

export const WeatherContext = createContext<WeatherContextType | undefined>(undefined);

interface WeatherProviderProps {
  children: ReactNode;
  defaultLocation?: string;
}

export function WeatherProvider({
  children,
  defaultLocation = ''
}: WeatherProviderProps) {
  const [currentWeather, setCurrentWeather] = useState<CurrentWeatherResponse | null>(null);
  const [forecast, setForecast] = useState<ForecastWeatherResponse | null>(null);
  const [location, setLocation] = useState<string>(defaultLocation);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchWeather = async (loc: string) => {
    console.log('🌍 fetchWeather called for:', loc);
    setIsLoading(true);
    setError(null);

    try {
      console.log('🌍 Fetching weather data from API...');
      // Fetch both current weather and forecast in parallel
      const [currentData, forecastData] = await Promise.all([
        getCurrentWeather(loc),
        getForecastWeather(loc, 7), // Get 7-day forecast
      ]);

      console.log('🌍 Weather data received:', currentData.location.name);
      setCurrentWeather(currentData);
      setForecast(forecastData);
      console.log('🌍 Weather state updated');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch weather data';
      setError(errorMessage);
      console.error('🌍 Weather fetch error:', err);
    } finally {
      setIsLoading(false);
      console.log('🌍 fetchWeather complete');
    }
  };

  const refreshWeather = async () => {
    await fetchWeather(location);
  };

  // Fetch weather when location changes
  useEffect(() => {
    console.log('🌍 WeatherContext: location changed to:', location);
    if (location) {
      console.log('🌍 WeatherContext: Fetching weather for:', location);
      fetchWeather(location);
    } else {
      console.log('🌍 WeatherContext: Location is empty, not fetching');
    }
  }, [location]);

  const value: WeatherContextType = {
    currentWeather,
    forecast,
    location,
    isLoading,
    error,
    setLocation,
    refreshWeather,
  };

  return (
    <WeatherContext.Provider value={value}>
      {children}
    </WeatherContext.Provider>
  );
}

