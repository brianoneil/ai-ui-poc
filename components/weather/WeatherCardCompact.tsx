import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import type { CurrentWeather, Location } from '@/types/weather';
import { getWeatherIconUrl } from '@/utils/weatherIcons';

interface WeatherCardCompactProps {
  current: CurrentWeather;
  location: Location;
}

/**
 * Compact weather card - minimal information, small size
 * Best for: Quick glance, widget-style display
 */
export function WeatherCardCompact({ current, location }: WeatherCardCompactProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.locationText}>{location.name}</Text>
        <Text style={styles.tempText}>{Math.round(current.temp_f)}°</Text>
      </View>
      <View style={styles.content}>
        <Image
          source={{ uri: getWeatherIconUrl(current.condition.icon) }}
          style={styles.icon}
          contentFit="contain"
        />
        <Text style={styles.conditionText}>{current.condition.text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  locationText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  tempText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  icon: {
    width: 40,
    height: 40,
  },
  conditionText: {
    fontSize: 12,
    color: '#666',
    flex: 1,
  },
});

