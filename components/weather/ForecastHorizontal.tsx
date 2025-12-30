import { getWeatherIconUrl } from '@/services/weather';
import type { ForecastDay } from '@/types/weather';
import { Image } from 'expo-image';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

interface ForecastHorizontalProps {
  forecastDays: ForecastDay[];
}

/**
 * Horizontal scrolling forecast
 * Best for: Quick overview, space-efficient
 */
export function ForecastHorizontal({ forecastDays }: ForecastHorizontalProps) {
  // Filter out past dates (only show today and future)
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const futureDays = forecastDays.filter(day => {
    const forecastDate = new Date(day.date);
    forecastDate.setHours(0, 0, 0, 0);
    return forecastDate >= today;
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{futureDays.length}-Day Forecast</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {futureDays.map((day) => (
          <View key={day.date} style={styles.dayCard}>
            <Text style={styles.dateText}>
              {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}
            </Text>
            <Image
              source={{ uri: getWeatherIconUrl(day.day.condition.icon) }}
              style={styles.icon}
              contentFit="contain"
            />
            <Text style={styles.highTemp}>{Math.round(day.day.maxtemp_f)}°</Text>
            <Text style={styles.lowTemp}>{Math.round(day.day.mintemp_f)}°</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  scrollContent: {
    gap: 12,
  },
  dayCard: {
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    minWidth: 80,
  },
  dateText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  icon: {
    width: 48,
    height: 48,
    marginBottom: 8,
  },
  highTemp: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  lowTemp: {
    fontSize: 14,
    color: '#666',
  },
});

