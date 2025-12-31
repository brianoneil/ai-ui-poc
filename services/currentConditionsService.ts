/**
 * Current Conditions Service
 * Fetches current weather conditions from IBM Weather Channel API
 * Simplified version without complex caching infrastructure
 */

import { ApiError, createApiError } from '@/utils/ApiError';
import { fetchWithRetry } from '@/utils/fetchWithRetry';
import { ValidationUtils } from '@/utils/ValidationUtils';

// ============================================
// API Response Interfaces (from IBM Weather)
// ============================================

interface CurrentConditionsApiResponse {
  snow1Hour?: number;
  snow6Hour?: number;
  snow24Hour?: number;
  temperature?: number;
  temperatureFeelsLike?: number;
  temperatureDewPoint?: number;
  windSpeed?: number;
  windDirection?: number;
  windDirectionCardinal?: string;
  windGust?: number;
  windPhrase?: string;
  relativeHumidity?: number;
  pressureAltimeter?: number;
  pressureMeanSeaLevel?: number;
  visibility?: number;
  uvIndex?: number;
  cloudCeiling?: number;
  iconCode?: number;
  wxPhraseLong?: string;
  wxPhraseShort?: string;
  validTimeLocal?: string;
  validTimeUtc?: string;
  dayOrNight?: string;
  precip1Hour?: number;
  precip6Hour?: number;
  precip24Hour?: number;
}

// ============================================
// Transformed Service Data Interfaces
// ============================================

export interface CurrentConditionsData {
  // Core temperature data
  temperature: number;
  temperatureFeelsLike: number;
  
  // Wind data
  windSpeed: number;
  windDirection: number;
  windDirectionCardinal: string;
  windGust?: number;
  windPhrase: string;
  
  // Atmosphere data
  humidity: number;
  visibility: number;
  pressure: number;
  dewpoint: number;
  uvIndex: number;
  cloudCeiling?: number;
  
  // Precipitation data
  precipitation1Hour?: number;
  precipitation24Hour?: number;
  snowfall24Hour: number;
  snowfall6Hour?: number;
  
  // Condition info
  iconCode: number;
  conditionText: string;
  conditionShort: string;
  dayOrNight: 'D' | 'N';
  isDay: boolean;
  
  // Timestamps
  validTimeLocal: string;
  validTimeUtc: string;
}

// ============================================
// Service Configuration
// ============================================

const SERVICE_NAME = 'CurrentConditionsService';

const API_CONFIG = {
  baseUrl: 'https://api.weather.com/v3/wx/observations/current',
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
 * Transform API response to our internal format
 */
function transformApiResponse(apiResponse: CurrentConditionsApiResponse): CurrentConditionsData {
  const dayOrNight = (apiResponse.dayOrNight === 'D' || apiResponse.dayOrNight === 'N') 
    ? apiResponse.dayOrNight 
    : 'D';
  
  return {
    // Core temperature data
    temperature: apiResponse.temperature ?? 0,
    temperatureFeelsLike: apiResponse.temperatureFeelsLike ?? apiResponse.temperature ?? 0,
    
    // Wind data
    windSpeed: apiResponse.windSpeed ?? 0,
    windDirection: apiResponse.windDirection ?? 0,
    windDirectionCardinal: apiResponse.windDirectionCardinal ?? 'N',
    windGust: apiResponse.windGust,
    windPhrase: apiResponse.windPhrase ?? '',
    
    // Atmosphere data
    humidity: apiResponse.relativeHumidity ?? 0,
    visibility: apiResponse.visibility ?? 10,
    pressure: apiResponse.pressureAltimeter ?? apiResponse.pressureMeanSeaLevel ?? 0,
    dewpoint: apiResponse.temperatureDewPoint ?? 0,
    uvIndex: apiResponse.uvIndex ?? 0,
    cloudCeiling: apiResponse.cloudCeiling,
    
    // Precipitation data
    precipitation1Hour: apiResponse.precip1Hour,
    precipitation24Hour: apiResponse.precip24Hour,
    snowfall24Hour: apiResponse.snow24Hour ?? 0,
    snowfall6Hour: apiResponse.snow6Hour,
    
    // Condition info
    iconCode: apiResponse.iconCode ?? 32, // Default to sunny
    conditionText: apiResponse.wxPhraseLong ?? 'Unknown',
    conditionShort: apiResponse.wxPhraseShort ?? 'Unknown',
    dayOrNight,
    isDay: dayOrNight === 'D',
    
    // Timestamps
    validTimeLocal: apiResponse.validTimeLocal ?? new Date().toISOString(),
    validTimeUtc: apiResponse.validTimeUtc ?? new Date().toISOString(),
  };
}

// ============================================
// Public API
// ============================================

/**
 * Fetch current weather conditions for a given location
 * 
 * @param geocode Location in "lat,lon" format (e.g., "37.7749,-122.4194")
 * @returns Promise<CurrentConditionsData>
 * @throws ApiError if the request fails or response is invalid
 * 
 * @example
 * ```typescript
 * const conditions = await fetchCurrentConditions("37.7749,-122.4194");
 * console.log(`Current temp: ${conditions.temperature}°F`);
 * console.log(`Conditions: ${conditions.conditionText}`);
 * ```
 */
export async function fetchCurrentConditions(geocode: string): Promise<CurrentConditionsData> {
  console.log(`[${SERVICE_NAME}] Fetching current conditions for geocode: ${geocode}`);
  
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
    
    const apiResponse: CurrentConditionsApiResponse = await response.json();
    
    // Validate response has minimum required data
    if (typeof apiResponse !== 'object' || apiResponse === null) {
      throw new ApiError(
        'Invalid current conditions API response: expected object',
        undefined,
        undefined,
        url,
        SERVICE_NAME
      );
    }
    
    // Transform to our format
    const result = transformApiResponse(apiResponse);
    
    console.log(`[${SERVICE_NAME}] Successfully fetched conditions: ${result.temperature}°F, ${result.conditionText}`);
    
    return result;
    
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw createApiError(error, SERVICE_NAME, 'fetchCurrentConditions');
  }
}

