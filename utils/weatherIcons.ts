/**
 * Weather Icon Utilities
 * Converts IBM Weather Channel icon codes to image URLs
 */

/**
 * Get weather icon URL from IBM Weather icon code
 * IBM Weather uses numeric icon codes (1-47) that map to weather conditions
 * 
 * @param iconCode The numeric icon code from the API (1-47)
 * @returns Full URL to the weather icon SVG
 * 
 * @example
 * ```typescript
 * const url = getWeatherIconUrl(32); // Returns sunny icon URL
 * ```
 */
export function getWeatherIconUrl(iconCode: number | string | undefined): string {
  if (iconCode === undefined || iconCode === null || iconCode === '') {
    // Default to partly cloudy if no icon code
    return 'https://www.weather.com/images/v3.0/wxicons/v2/svg/30.svg';
  }

  // Handle string URLs (legacy WeatherAPI.com format)
  if (typeof iconCode === 'string') {
    if (iconCode.startsWith('//')) {
      return `https:${iconCode}`;
    }
    if (iconCode.startsWith('http')) {
      return iconCode;
    }
    // Try to parse as number
    const parsed = parseInt(iconCode, 10);
    if (!isNaN(parsed)) {
      iconCode = parsed;
    } else {
      // Return default icon for invalid strings
      return 'https://www.weather.com/images/v3.0/wxicons/v2/svg/30.svg';
    }
  }

  // Ensure iconCode is within valid range (1-47)
  const code = Math.max(1, Math.min(47, Math.round(iconCode as number)));
  const paddedCode = code.toString().padStart(2, '0');
  
  return `https://www.weather.com/images/v3.0/wxicons/v2/svg/${paddedCode}.svg`;
}

/**
 * IBM Weather Icon Code Reference:
 * 
 * Clear/Sunny:
 * 32 - Sunny
 * 31 - Clear (night)
 * 33 - Fair (night)
 * 34 - Fair (day)
 * 
 * Cloudy:
 * 26 - Cloudy
 * 27 - Mostly Cloudy (night)
 * 28 - Mostly Cloudy (day)
 * 29 - Partly Cloudy (night)
 * 30 - Partly Cloudy (day)
 * 
 * Rain:
 * 11 - Showers
 * 12 - Rain
 * 39 - Scattered Showers (day)
 * 40 - Heavy Rain
 * 45 - Scattered Showers (night)
 * 
 * Thunderstorms:
 * 3 - Strong Storms
 * 4 - Thunderstorms
 * 37 - Isolated Thunderstorms (day)
 * 38 - Scattered Thunderstorms
 * 47 - Isolated Thunderstorms (night)
 * 
 * Snow:
 * 5 - Rain/Snow
 * 7 - Wintry Mix
 * 13 - Flurries
 * 14 - Snow
 * 15 - Blowing Snow
 * 16 - Snow
 * 41 - Scattered Snow Showers (day)
 * 42 - Heavy Snow
 * 43 - Blizzard
 * 46 - Scattered Snow Showers (night)
 * 
 * Other:
 * 19 - Dust
 * 20 - Fog
 * 21 - Haze
 * 22 - Smoke
 */

