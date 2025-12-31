import { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Dimensions } from 'react-native';
import { useWeather } from '@/hooks/useWeather';
import { useAgent } from '@/hooks/useAgent';
import { WeatherScreenLayout } from '@/components/layouts/WeatherScreenLayout';
import { WeatherCardCompact } from '@/components/weather/WeatherCardCompact';
import { WeatherCardStandard } from '@/components/weather/WeatherCardStandard';
import { WeatherCardDetailed } from '@/components/weather/WeatherCardDetailed';
import { WeatherMinimal } from '@/components/weather/WeatherMinimal';
import { ForecastHorizontal } from '@/components/weather/ForecastHorizontal';
import { ForecastVertical } from '@/components/weather/ForecastVertical';
import { ForecastCards } from '@/components/weather/ForecastCards';

/**
 * AI-Driven Weather Screen
 * Uses agent-decision-tree to dynamically choose layout and components
 * 
 * Now uses IBM Weather Channel API for weather data
 */
export default function WeatherScreen() {
  const { currentConditions, sevenDayForecast, locationName, isLoading, error, refreshWeather } = useWeather();
  const { uiDecision, isDeciding, decideUI } = useAgent();

  // Trigger UI decision when weather data changes
  useEffect(() => {
    if (currentConditions && sevenDayForecast) {
      const { width, height } = Dimensions.get('window');
      
      // Parse hour from local time
      const locationTime = new Date(currentConditions.validTimeLocal);
      const hour = locationTime.getHours();
      
      decideUI({
        weather: {
          temperature: currentConditions.temperature,
          condition: currentConditions.conditionText,
          isDay: currentConditions.isDay,
          humidity: currentConditions.humidity,
          windSpeed: currentConditions.windSpeed,
        },
        time: {
          hour,
          period: hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening',
        },
        screen: {
          width,
          height,
          orientation: width > height ? 'landscape' : 'portrait',
        },
        forecast: {
          days: sevenDayForecast.days.length,
        },
      });
    }
  }, [currentConditions, sevenDayForecast]);

  // Render weather component based on decision
  const renderWeatherComponent = () => {
    if (!currentConditions || !uiDecision) return null;

    // Adapt current conditions to the format weather cards expect
    const adaptedCurrent = {
      temp_f: currentConditions.temperature,
      condition: {
        text: currentConditions.conditionText,
        icon: currentConditions.iconCode, // Pass icon code - utility will convert to URL
        code: currentConditions.iconCode,
      },
      is_day: currentConditions.isDay ? 1 : 0,
      humidity: currentConditions.humidity,
      wind_mph: currentConditions.windSpeed,
      feelslike_f: currentConditions.temperatureFeelsLike,
      uv: currentConditions.uvIndex,
      wind_dir: currentConditions.windDirectionCardinal,
      pressure_in: currentConditions.pressure,
      vis_miles: currentConditions.visibility,
      temp_c: Math.round((currentConditions.temperature - 32) * 5 / 9),
      feelslike_c: Math.round((currentConditions.temperatureFeelsLike - 32) * 5 / 9),
      wind_kph: Math.round(currentConditions.windSpeed * 1.60934),
      pressure_mb: Math.round(currentConditions.pressure * 33.8639),
      vis_km: Math.round(currentConditions.visibility * 1.60934),
      precip_in: currentConditions.precipitation1Hour ?? 0,
      precip_mm: (currentConditions.precipitation1Hour ?? 0) * 25.4,
      cloud: 0,
      gust_mph: currentConditions.windGust ?? currentConditions.windSpeed,
      gust_kph: (currentConditions.windGust ?? currentConditions.windSpeed) * 1.60934,
      dewpoint_f: currentConditions.dewpoint,
      dewpoint_c: Math.round((currentConditions.dewpoint - 32) * 5 / 9),
      heatindex_f: currentConditions.temperatureFeelsLike,
      heatindex_c: Math.round((currentConditions.temperatureFeelsLike - 32) * 5 / 9),
      windchill_f: currentConditions.temperatureFeelsLike,
      windchill_c: Math.round((currentConditions.temperatureFeelsLike - 32) * 5 / 9),
      wind_degree: currentConditions.windDirection,
      last_updated: currentConditions.validTimeLocal,
      last_updated_epoch: Date.parse(currentConditions.validTimeLocal) / 1000,
    };

    // Parse location name into parts
    const locationParts = locationName.split(',').map(s => s.trim());
    const adaptedLocation = {
      name: locationParts[0] || 'Unknown',
      region: locationParts[1] || '',
      country: locationParts[2] || '',
      lat: 0,
      lon: 0,
      tz_id: '',
      localtime_epoch: Date.parse(currentConditions.validTimeLocal) / 1000,
      localtime: currentConditions.validTimeLocal,
    };

    switch (uiDecision.weatherComponentType) {
      case 'compact':
        return <WeatherCardCompact current={adaptedCurrent} location={adaptedLocation} />;
      case 'standard':
        return <WeatherCardStandard current={adaptedCurrent} location={adaptedLocation} />;
      case 'detailed':
        return <WeatherCardDetailed current={adaptedCurrent} location={adaptedLocation} />;
      case 'minimal':
        return <WeatherMinimal current={adaptedCurrent} location={adaptedLocation} />;
      default:
        return <WeatherCardStandard current={adaptedCurrent} location={adaptedLocation} />;
    }
  };

  // Render forecast component based on decision
  const renderForecastComponent = () => {
    if (!sevenDayForecast || !uiDecision) return null;

    const { days } = sevenDayForecast;

    switch (uiDecision.forecastComponentType) {
      case 'horizontal':
        return <ForecastHorizontal forecastDays={days} />;
      case 'vertical':
        return <ForecastVertical forecastDays={days} />;
      case 'cards':
        return <ForecastCards forecastDays={days} />;
      default:
        return <ForecastVertical forecastDays={days} />;
    }
  };

  if (isLoading || !currentConditions || !sevenDayForecast) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading weather...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Error: {error}</Text>
      </View>
    );
  }

  if (!uiDecision || isDeciding) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>AI is deciding the best layout...</Text>
      </View>
    );
  }

  return (
    <WeatherScreenLayout
      layoutType={uiDecision.layoutType}
      currentWeatherSlot={renderWeatherComponent()}
      forecastSlot={renderForecastComponent()}
      isRefreshing={isLoading}
      onRefresh={refreshWeather}
    />
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  errorText: {
    fontSize: 16,
    color: '#ff3b30',
    textAlign: 'center',
  },
});
