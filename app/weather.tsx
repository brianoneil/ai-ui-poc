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
 */
export default function WeatherScreen() {
  const { currentWeather, forecast, isLoading, error, refreshWeather } = useWeather();
  const { uiDecision, isDeciding, decideUI } = useAgent();

  // Trigger UI decision when weather data changes
  useEffect(() => {
    if (currentWeather && forecast) {
      const { width, height } = Dimensions.get('window');
      const hour = new Date().getHours();
      
      decideUI({
        weather: {
          temperature: currentWeather.current.temp_f,
          condition: currentWeather.current.condition.text,
          isDay: currentWeather.current.is_day === 1,
          humidity: currentWeather.current.humidity,
          windSpeed: currentWeather.current.wind_mph,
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
          days: forecast.forecast.forecastday.length,
        },
      });
    }
  }, [currentWeather, forecast]);

  // Render weather component based on decision
  const renderWeatherComponent = () => {
    if (!currentWeather || !uiDecision) return null;

    const { current } = currentWeather;
    const { location } = currentWeather;

    switch (uiDecision.weatherComponentType) {
      case 'compact':
        return <WeatherCardCompact current={current} location={location} />;
      case 'standard':
        return <WeatherCardStandard current={current} location={location} />;
      case 'detailed':
        return <WeatherCardDetailed current={current} location={location} />;
      case 'minimal':
        return <WeatherMinimal current={current} location={location} />;
      default:
        return <WeatherCardStandard current={current} location={location} />;
    }
  };

  // Render forecast component based on decision
  const renderForecastComponent = () => {
    if (!forecast || !uiDecision) return null;

    const { forecastday } = forecast.forecast;

    switch (uiDecision.forecastComponentType) {
      case 'horizontal':
        return <ForecastHorizontal forecastDays={forecastday} />;
      case 'vertical':
        return <ForecastVertical forecastDays={forecastday} />;
      case 'cards':
        return <ForecastCards forecastDays={forecastday} />;
      default:
        return <ForecastVertical forecastDays={forecastday} />;
    }
  };

  if (isLoading || !currentWeather || !forecast) {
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

