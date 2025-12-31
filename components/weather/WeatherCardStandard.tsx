import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import type { CurrentWeather, Location } from '@/types/weather';
import { getWeatherIconUrl } from '@/utils/weatherIcons';

interface WeatherCardStandardProps {
  current: CurrentWeather;
  location: Location;
}

/**
 * Standard weather card - balanced information display
 * Best for: Main weather display, general use
 */
export function WeatherCardStandard({ current, location }: WeatherCardStandardProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.locationText}>
        {location.name}, {location.region}
      </Text>
      <Text style={styles.countryText}>{location.country}</Text>

      <View style={styles.mainContent}>
        <Image
          source={{ uri: getWeatherIconUrl(current.condition.icon) }}
          style={styles.icon}
          contentFit="contain"
        />
        <Text style={styles.tempText}>{Math.round(current.temp_f)}°F</Text>
      </View>

      <Text style={styles.conditionText}>{current.condition.text}</Text>
      <Text style={styles.feelsLikeText}>
        Feels like {Math.round(current.feelslike_f)}°F
      </Text>

      <View style={styles.detailsRow}>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Humidity</Text>
          <Text style={styles.detailValue}>{current.humidity}%</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Wind</Text>
          <Text style={styles.detailValue}>{Math.round(current.wind_mph)} mph</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>UV</Text>
          <Text style={styles.detailValue}>{current.uv}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  locationText: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 4,
  },
  countryText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16,
  },
  mainContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  icon: {
    width: 80,
    height: 80,
  },
  tempText: {
    fontSize: 56,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  conditionText: {
    fontSize: 20,
    textAlign: 'center',
    marginBottom: 4,
    color: '#333',
  },
  feelsLikeText: {
    fontSize: 14,
    textAlign: 'center',
    color: '#666',
    marginBottom: 16,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  detailItem: {
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
  },
});

