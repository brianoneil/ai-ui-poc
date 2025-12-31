import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import type { CurrentWeather, Location } from '@/types/weather';
import { getWeatherIconUrl } from '@/utils/weatherIcons';

interface WeatherCardDetailedProps {
  current: CurrentWeather;
  location: Location;
}

/**
 * Detailed weather card - comprehensive information
 * Best for: Full weather details, main screen focus
 */
export function WeatherCardDetailed({ current, location }: WeatherCardDetailedProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.locationText}>{location.name}</Text>
          <Text style={styles.regionText}>
            {location.region}, {location.country}
          </Text>
          <Text style={styles.timeText}>{location.localtime}</Text>
        </View>
      </View>

      <View style={styles.mainContent}>
        <Image
          source={{ uri: getWeatherIconUrl(current.condition.icon) }}
          style={styles.icon}
          contentFit="contain"
        />
        <View style={styles.tempContainer}>
          <Text style={styles.tempText}>{Math.round(current.temp_f)}°F</Text>
          <Text style={styles.conditionText}>{current.condition.text}</Text>
          <Text style={styles.feelsLikeText}>
            Feels like {Math.round(current.feelslike_f)}°F
          </Text>
        </View>
      </View>

      <View style={styles.detailsGrid}>
        <View style={styles.detailCard}>
          <Text style={styles.detailLabel}>Humidity</Text>
          <Text style={styles.detailValue}>{current.humidity}%</Text>
        </View>
        <View style={styles.detailCard}>
          <Text style={styles.detailLabel}>Wind Speed</Text>
          <Text style={styles.detailValue}>{Math.round(current.wind_mph)} mph</Text>
        </View>
        <View style={styles.detailCard}>
          <Text style={styles.detailLabel}>Wind Direction</Text>
          <Text style={styles.detailValue}>{current.wind_dir}</Text>
        </View>
        <View style={styles.detailCard}>
          <Text style={styles.detailLabel}>Pressure</Text>
          <Text style={styles.detailValue}>{current.pressure_in} in</Text>
        </View>
        <View style={styles.detailCard}>
          <Text style={styles.detailLabel}>Visibility</Text>
          <Text style={styles.detailValue}>{Math.round(current.vis_miles)} mi</Text>
        </View>
        <View style={styles.detailCard}>
          <Text style={styles.detailLabel}>UV Index</Text>
          <Text style={styles.detailValue}>{current.uv}</Text>
        </View>
        <View style={styles.detailCard}>
          <Text style={styles.detailLabel}>Cloud Cover</Text>
          <Text style={styles.detailValue}>{current.cloud}%</Text>
        </View>
        <View style={styles.detailCard}>
          <Text style={styles.detailLabel}>Precipitation</Text>
          <Text style={styles.detailValue}>{current.precip_in} in</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  header: {
    marginBottom: 20,
  },
  locationText: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  regionText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 4,
  },
  timeText: {
    fontSize: 14,
    color: '#999',
  },
  mainContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  icon: {
    width: 100,
    height: 100,
  },
  tempContainer: {
    flex: 1,
    marginLeft: 16,
  },
  tempText: {
    fontSize: 64,
    fontWeight: 'bold',
    lineHeight: 72,
  },
  conditionText: {
    fontSize: 20,
    color: '#333',
    marginBottom: 4,
  },
  feelsLikeText: {
    fontSize: 14,
    color: '#666',
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  detailCard: {
    width: '47%',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 12,
  },
  detailLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
});

