/**
 * 7-Day Forecast Service
 * Fetches weather forecast data from IBM Weather Channel API
 * Simplified version without complex caching infrastructure
 */

import { ApiError, createApiError } from '@/utils/ApiError';
import { fetchWithRetry } from '@/utils/fetchWithRetry';
import { ValidationUtils } from '@/utils/ValidationUtils';

// ============================================
// API Response Interfaces (from IBM Weather)
// ============================================

export interface SevenDayForecastDaypart {
  cloudCover: (number | null)[];
  dayOrNight: (string | null)[];
  daypartName: (string | null)[];
  iconCode: (number | null)[];
  narrative: (string | null)[];
  precipChance: (number | null)[];
  precipType: (string | null)[];
  qpf: (number | null)[];
  qpfSnow: (number | null)[];
  relativeHumidity: (number | null)[];
  temperature: (number | null)[];
  uvIndex: (number | null)[];
  windDirection: (number | null)[];
  windDirectionCardinal: (string | null)[];
  windSpeed: (number | null)[];
  wxPhraseLong: (string | null)[];
  wxPhraseShort: (string | null)[];
}

export interface SevenDayForecastApiResponse {
  calendarDayTemperatureMax: (number | null)[];
  calendarDayTemperatureMin: (number | null)[];
  dayOfWeek: string[];
  expirationTimeUtc: number[];
  moonPhase: string[];
  moonPhaseCode: string[];
  narrative: string[];
  qpf: number[];
  qpfSnow: number[];
  sunriseTimeLocal: string[];
  sunsetTimeLocal: string[];
  temperatureMax: (number | null)[];
  temperatureMin: (number | null)[];
  validTimeLocal: string[];
  validTimeUtc: number[];
  daypart: SevenDayForecastDaypart[];
}

// ============================================
// Transformed Service Data Interfaces
// ============================================

export interface SevenDayForecastDay {
  dayOfWeek: string;
  validTimeLocal: string;
  validTimeUtc: number;
  temperatureMax: number | null;
  temperatureMin: number | null;
  narrative: string;
  iconCodeDay?: number;
  iconCodeNight?: number;
  wxPhraseShort?: string;
  wxPhraseLong?: string;
  precipChance?: number;
  qpf: number;
  qpfSnow: number;
  sunriseTimeLocal: string;
  sunsetTimeLocal: string;
  moonPhase: string;
  moonPhaseCode: string;
  humidity?: number;
  windSpeed?: number;
  windDirectionCardinal?: string;
  uvIndex?: number;
}

export interface SevenDayForecastData {
  days: SevenDayForecastDay[];
  validTimeLocal: string[];
  validTimeUtc: number[];
  expirationTimeUtc: number[];
}

// ============================================
// Service Configuration
// ============================================

const SERVICE_NAME = 'SevenDayForecastService';

// IBM Weather Channel API configuration
const API_CONFIG = {
  baseUrl: 'https://api.weather.com/v3/wx/forecast/daily/7day',
  timeout: 10000,
  retries: 2,
  units: 'e', // 'e' = imperial (Fahrenheit), 'm' = metric (Celsius)
  language: 'en-US',
  format: 'json',
};

/**
 * Get the API token from environment variables
 */
function getApiToken(): string {
  const token = process.env.EXPO_PUBLIC_SUN_API_TOKEN;
  if (!token) {
    throw new ApiError(
      'Missing EXPO_PUBLIC_SUN_API_TOKEN in environment variables',
      undefined,
      undefined,
      undefined,
      SERVICE_NAME
    );
  }
  return token;
}

/**
 * Build the API URL with all required parameters
 */
function buildApiUrl(geocode: string): string {
  const apiKey = getApiToken();
  const params = new URLSearchParams({
    geocode,
    units: API_CONFIG.units,
    language: API_CONFIG.language,
    format: API_CONFIG.format,
    apiKey,
  });
  
  return `${API_CONFIG.baseUrl}?${params.toString()}`;
}

/**
 * Validate the API response structure
 */
function validateApiResponse(response: any): response is SevenDayForecastApiResponse {
  const requiredArrays = [
    'calendarDayTemperatureMax',
    'calendarDayTemperatureMin', 
    'dayOfWeek',
    'narrative',
    'qpf',
    'qpfSnow',
    'validTimeLocal',
    'validTimeUtc',
    'daypart'
  ];

  for (const field of requiredArrays) {
    if (!Array.isArray(response[field])) {
      console.error(`[${SERVICE_NAME}] Missing or invalid array field: ${field}`);
      return false;
    }
  }

  return true;
}

/**
 * Transform API response to our internal format
 * Extracts and organizes day-by-day forecast data
 */
function transformApiResponse(apiResponse: SevenDayForecastApiResponse): SevenDayForecastData {
  const days: SevenDayForecastDay[] = [];
  
  // Process each day
  for (let i = 0; i < apiResponse.dayOfWeek.length; i++) {
    // Extract day icon code and short phrase from dayparts
    let iconCodeDay: number | undefined;
    let iconCodeNight: number | undefined;
    let wxPhraseShort: string | undefined;
    let wxPhraseLong: string | undefined;
    let precipChance: number | undefined;
    let humidity: number | undefined;
    let windSpeed: number | undefined;
    let windDirectionCardinal: string | undefined;
    let uvIndex: number | undefined;
    
    // Daypart is an array with the first element containing all the data
    // Each day has 2 dayparts: day (index i*2) and night (index i*2+1)
    if (apiResponse.daypart && apiResponse.daypart[0]) {
      const daypartData = apiResponse.daypart[0];
      const daypartIndex = i * 2; // Day index
      const nightIndex = daypartIndex + 1; // Night index
      
      // Extract day icon code (prefer day, fallback to night)
      if (daypartData.iconCode) {
        if (daypartData.iconCode[daypartIndex] !== null) {
          iconCodeDay = daypartData.iconCode[daypartIndex] ?? undefined;
        }
        if (daypartData.iconCode[nightIndex] !== null) {
          iconCodeNight = daypartData.iconCode[nightIndex] ?? undefined;
        }
        // Use day icon as primary, or night if day is null
        if (iconCodeDay === undefined && iconCodeNight !== undefined) {
          iconCodeDay = iconCodeNight;
        }
      }
      
      // Extract weather phrase (prefer day)
      if (daypartData.wxPhraseShort) {
        wxPhraseShort = daypartData.wxPhraseShort[daypartIndex] ?? 
                        daypartData.wxPhraseShort[nightIndex] ?? 
                        undefined;
      }
      
      if (daypartData.wxPhraseLong) {
        wxPhraseLong = daypartData.wxPhraseLong[daypartIndex] ?? 
                       daypartData.wxPhraseLong[nightIndex] ?? 
                       undefined;
      }
      
      // Extract precipitation chance (use higher of day/night)
      if (daypartData.precipChance) {
        const dayPrecip = daypartData.precipChance[daypartIndex];
        const nightPrecip = daypartData.precipChance[nightIndex];
        precipChance = Math.max(dayPrecip ?? 0, nightPrecip ?? 0);
      }
      
      // Extract humidity (prefer day)
      if (daypartData.relativeHumidity) {
        humidity = daypartData.relativeHumidity[daypartIndex] ?? 
                   daypartData.relativeHumidity[nightIndex] ?? 
                   undefined;
      }
      
      // Extract wind speed (prefer day)
      if (daypartData.windSpeed) {
        windSpeed = daypartData.windSpeed[daypartIndex] ?? 
                    daypartData.windSpeed[nightIndex] ?? 
                    undefined;
      }
      
      // Extract wind direction (prefer day)
      if (daypartData.windDirectionCardinal) {
        windDirectionCardinal = daypartData.windDirectionCardinal[daypartIndex] ?? 
                                daypartData.windDirectionCardinal[nightIndex] ?? 
                                undefined;
      }
      
      // Extract UV index (prefer day)
      if (daypartData.uvIndex) {
        uvIndex = daypartData.uvIndex[daypartIndex] ?? undefined;
      }
    }

    const day: SevenDayForecastDay = {
      dayOfWeek: apiResponse.dayOfWeek[i],
      validTimeLocal: apiResponse.validTimeLocal[i],
      validTimeUtc: apiResponse.validTimeUtc[i],
      temperatureMax: apiResponse.calendarDayTemperatureMax[i],
      temperatureMin: apiResponse.calendarDayTemperatureMin[i],
      narrative: apiResponse.narrative[i],
      iconCodeDay,
      iconCodeNight,
      wxPhraseShort,
      wxPhraseLong,
      precipChance,
      qpf: apiResponse.qpf[i],
      qpfSnow: apiResponse.qpfSnow[i],
      sunriseTimeLocal: apiResponse.sunriseTimeLocal[i],
      sunsetTimeLocal: apiResponse.sunsetTimeLocal[i],
      moonPhase: apiResponse.moonPhase[i],
      moonPhaseCode: apiResponse.moonPhaseCode[i],
      humidity,
      windSpeed,
      windDirectionCardinal,
      uvIndex,
    };
    
    days.push(day);
  }

  return {
    days,
    validTimeLocal: apiResponse.validTimeLocal,
    validTimeUtc: apiResponse.validTimeUtc,
    expirationTimeUtc: apiResponse.expirationTimeUtc
  };
}

// ============================================
// Public API
// ============================================

/**
 * Fetch 7-day weather forecast for a given location
 * 
 * @param geocode Location in "lat,lon" format (e.g., "37.7749,-122.4194")
 * @returns Promise<SevenDayForecastData>
 * @throws ApiError if the request fails or response is invalid
 * 
 * @example
 * ```typescript
 * const forecast = await fetchSevenDayForecast("37.7749,-122.4194");
 * console.log(forecast.days[0].temperatureMax); // Today's high temp
 * ```
 */
export async function fetchSevenDayForecast(geocode: string): Promise<SevenDayForecastData> {
  console.log(`[${SERVICE_NAME}] Fetching 7-day forecast for geocode: ${geocode}`);
  
  // Validate geocode format
  const validation = ValidationUtils.validateCoordinates(geocode);
  if (!validation.isValid) {
    throw new ApiError(
      `Invalid geocode format: ${validation.errors.join(', ')}`,
      undefined,
      undefined,
      undefined,
      SERVICE_NAME
    );
  }

  const url = buildApiUrl(geocode);
  
  try {
    const response = await fetchWithRetry(
      url, 
      {}, 
      API_CONFIG.timeout, 
      API_CONFIG.retries
    );
    
    if (!response.ok) {
      let errorMessage = `HTTP ${response.status} ${response.statusText}`;
      try {
        const errorBody = await response.text();
        if (errorBody) {
          errorMessage += `: ${errorBody.substring(0, 200)}`;
        }
      } catch {
        // Ignore error reading body
      }
      
      throw new ApiError(
        errorMessage,
        response.status,
        response.statusText,
        url,
        SERVICE_NAME
      );
    }
    
    const apiResponse = await response.json();
    
    // Validate response structure
    if (!validateApiResponse(apiResponse)) {
      throw new ApiError(
        'Malformed 7-day forecast API response: missing required data',
        undefined,
        undefined,
        url,
        SERVICE_NAME
      );
    }
    
    // Transform to our format
    const result = transformApiResponse(apiResponse);
    
    console.log(`[${SERVICE_NAME}] Successfully fetched ${result.days.length}-day forecast`);
    
    return result;
    
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw createApiError(error, SERVICE_NAME, 'fetchSevenDayForecast');
  }
}

/**
 * Get weather icon URL from IBM Weather icon code
 * IBM Weather uses numeric icon codes (1-47) that map to weather conditions
 * 
 * @param iconCode The numeric icon code from the API
 * @param size Icon size: 'small' (31x31), 'medium' (42x42), or 'large' (94x94)
 * @returns Full URL to the weather icon
 */
export function getWeatherIconUrl(iconCode: number, size: 'small' | 'medium' | 'large' = 'large'): string {
  const sizeMap = {
    small: '31',
    medium: '42',
    large: '94',
  };
  const iconSize = sizeMap[size];
  
  // IBM Weather icons are hosted on weather.com CDN
  // Format: https://a.aeriscdn.com/wxicons/v2/{size}/{code}.png (alternative)
  // Or the weather.com CDN format
  return `https://weather.com/images/v2/icons/h${iconCode}.png`;
}

/**
 * Get a simple weather icon URL that's more reliable
 * Uses a common weather icon mapping
 */
export function getSimpleWeatherIconUrl(iconCode: number): string {
  // Weather.com icon CDN
  const paddedCode = iconCode.toString().padStart(2, '0');
  return `https://www.weather.com/images/v3.0/wxicons/v2/svg/${paddedCode}.svg`;
}

