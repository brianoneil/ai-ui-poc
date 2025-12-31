import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import type { CurrentWeather, Location } from '@/types/weather';
import { getWeatherIconUrl } from '@/utils/weatherIcons';

interface WeatherMinimalProps {
  current: CurrentWeather;
  location: Location;
}

/**
 * Minimal weather display - ultra-compact
 * Best for: Status bar, notification, minimal UI
 */
export function WeatherMinimal({ current, location }: WeatherMinimalProps) {
  return (
    <View style={styles.container}>
      <Image
        source={{ uri: getWeatherIconUrl(current.condition.icon) }}
        style={styles.icon}
        contentFit="contain"
      />
      <View style={styles.textContainer}>
        <Text style={styles.tempText}>{Math.round(current.temp_f)}°</Text>
        <Text style={styles.locationText}>{location.name}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 8,
    gap: 8,
  },
  icon: {
    width: 32,
    height: 32,
  },
  textContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  tempText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  locationText: {
    fontSize: 12,
    color: '#666',
  },
});

