# WeatherAPI Integration

This document describes the WeatherAPI.com integration in the ai-ui Expo application.

## Overview

The application now integrates with [WeatherAPI.com](https://www.weatherapi.com/) to provide real-time weather data and forecasts.

## Features

- **Current Weather**: Display current weather conditions for any location
- **7-Day Forecast**: Show weather forecast for the next 7 days
- **Location Search**: Search for weather by city name, zipcode, or coordinates
- **Pull to Refresh**: Refresh weather data by pulling down on the screen
- **Error Handling**: Graceful error handling with retry functionality

## Architecture

### Environment Variables

The API key is stored in `.env` with the `EXPO_PUBLIC_` prefix:

```
EXPO_PUBLIC_WEATHER_API_KEY=your_api_key_here
```

This allows the key to be accessed in the client code via `process.env.EXPO_PUBLIC_WEATHER_API_KEY`.

### File Structure

```
├── types/
│   └── weather.ts              # TypeScript interfaces for WeatherAPI responses
├── services/
│   └── weather.ts              # API service functions
├── contexts/
│   └── WeatherContext.tsx      # React Context for weather state
├── hooks/
│   └── useWeather.ts           # Custom hook to access weather context
└── app/
    ├── _layout.tsx             # Root layout with WeatherProvider
    └── index.tsx               # Main screen displaying weather
```

### Components

#### 1. Weather Service (`services/weather.ts`)

Provides functions to interact with WeatherAPI:

- `getCurrentWeather(query)` - Fetch current weather
- `getForecastWeather(query, days)` - Fetch weather forecast (1-14 days)
- `searchLocations(query)` - Search for locations
- `getWeatherIconUrl(iconPath)` - Convert icon path to full URL

#### 2. Weather Context (`contexts/WeatherContext.tsx`)

Manages weather state globally:

- Fetches weather data on location change
- Provides loading and error states
- Supports manual refresh

#### 3. useWeather Hook (`hooks/useWeather.ts`)

Custom hook to access weather context:

```typescript
const { currentWeather, forecast, location, isLoading, error, setLocation, refreshWeather } = useWeather();
```

## API Endpoints Used

### Current Weather
```
GET https://api.weatherapi.com/v1/current.json?key={API_KEY}&q={location}
```

### Forecast
```
GET https://api.weatherapi.com/v1/forecast.json?key={API_KEY}&q={location}&days={1-14}
```

### Search
```
GET https://api.weatherapi.com/v1/search.json?key={API_KEY}&q={query}
```

## Usage Example

```typescript
import { useWeather } from '@/hooks/useWeather';

function MyComponent() {
  const { currentWeather, setLocation, isLoading } = useWeather();

  return (
    <View>
      {isLoading ? (
        <ActivityIndicator />
      ) : (
        <Text>{currentWeather?.current.temp_c}°C</Text>
      )}
      <Button title="Change Location" onPress={() => setLocation('London')} />
    </View>
  );
}
```

## Running the App

1. Make sure the `.env` file contains your WeatherAPI key:
   ```
   EXPO_PUBLIC_WEATHER_API_KEY=your_api_key_here
   ```

2. Start the Expo development server:
   ```bash
   npm start
   ```

3. The app will load weather data for San Francisco by default. Use the search bar to change locations.

## Features in the UI

- **Search Bar**: Enter any city name to get weather for that location
- **Current Weather Card**: Shows temperature, condition, feels-like temperature, humidity, wind speed, and UV index
- **Weather Icon**: Visual representation of current conditions
- **7-Day Forecast**: Scrollable list showing daily forecasts with icons and temperature ranges
- **Pull to Refresh**: Pull down to refresh weather data
- **Error Handling**: Displays error messages with a retry button

## Security Note

The API key is prefixed with `EXPO_PUBLIC_` which means it will be embedded in the client bundle. This is acceptable for WeatherAPI's free tier, but for production apps with sensitive keys, consider using a backend proxy to keep keys secure.

## Future Enhancements

- Add location autocomplete
- Implement geolocation to get weather for current location
- Add hourly forecast view
- Support for multiple saved locations
- Weather alerts and notifications
- Unit preference (Celsius/Fahrenheit toggle)

