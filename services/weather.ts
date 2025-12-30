import type {
  CurrentWeatherResponse,
  ForecastWeatherResponse,
  SearchLocation,
} from '@/types/weather';

const API_KEY = process.env.EXPO_PUBLIC_WEATHER_API_KEY;
const BASE_URL = 'https://api.weatherapi.com/v1';

/**
 * Fetch current weather for a location
 * @param query - Location query (city name, zipcode, lat,lon, etc.)
 * @returns Current weather data
 */
export async function getCurrentWeather(
  query: string
): Promise<CurrentWeatherResponse> {
  if (!API_KEY) {
    throw new Error('Weather API key is not configured');
  }

  const url = `${BASE_URL}/current.json?key=${API_KEY}&q=${encodeURIComponent(query)}`;

  const response = await fetch(url);

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(
      error.error?.message || `Failed to fetch weather: ${response.statusText}`
    );
  }

  return response.json();
}

/**
 * Fetch weather forecast for a location
 * @param query - Location query (city name, zipcode, lat,lon, etc.)
 * @param days - Number of days (1-14)
 * @returns Forecast weather data
 */
export async function getForecastWeather(
  query: string,
  days: number = 3
): Promise<ForecastWeatherResponse> {
  if (!API_KEY) {
    throw new Error('Weather API key is not configured');
  }

  // Clamp days between 1 and 14
  const clampedDays = Math.max(1, Math.min(14, days));

  const url = `${BASE_URL}/forecast.json?key=${API_KEY}&q=${encodeURIComponent(query)}&days=${clampedDays}`;

  const response = await fetch(url);

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(
      error.error?.message || `Failed to fetch forecast: ${response.statusText}`
    );
  }

  return response.json();
}

/**
 * Search for locations
 * @param query - Search query
 * @returns Array of matching locations
 */
export async function searchLocations(
  query: string
): Promise<SearchLocation[]> {
  if (!API_KEY) {
    throw new Error('Weather API key is not configured');
  }

  if (!query || query.trim().length < 2) {
    return [];
  }

  const url = `${BASE_URL}/search.json?key=${API_KEY}&q=${encodeURIComponent(query)}`;

  const response = await fetch(url);

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(
      error.error?.message || `Failed to search locations: ${response.statusText}`
    );
  }

  return response.json();
}

/**
 * Get weather icon URL from WeatherAPI
 * @param iconPath - Icon path from API response (e.g., "//cdn.weatherapi.com/weather/64x64/day/113.png")
 * @returns Full HTTPS URL
 */
export function getWeatherIconUrl(iconPath: string): string {
  if (iconPath.startsWith('//')) {
    return `https:${iconPath}`;
  }
  return iconPath;
}

