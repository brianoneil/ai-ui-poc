import { getWeatherIconUrl } from '@/services/weather';
import type { ForecastDay } from '@/types/weather';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

interface ForecastCardsProps {
  forecastDays: ForecastDay[];
}

/**
 * Card-based forecast grid
 * Best for: Visual emphasis, tablet/wide screens
 */
export function ForecastCards({ forecastDays }: ForecastCardsProps) {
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
      <View style={styles.grid}>
        {futureDays.map((day) => (
          <View key={day.date} style={styles.card}>
            <Text style={styles.dateText}>
              {new Date(day.date).toLocaleDateString('en-US', { 
                weekday: 'short',
                month: 'short',
                day: 'numeric'
              })}
            </Text>
            <Image
              source={{ uri: getWeatherIconUrl(day.day.condition.icon) }}
              style={styles.icon}
              contentFit="contain"
            />
            <Text style={styles.conditionText} numberOfLines={2}>
              {day.day.condition.text}
            </Text>
            <View style={styles.tempRow}>
              <Text style={styles.highTemp}>{Math.round(day.day.maxtemp_f)}°</Text>
              <Text style={styles.lowTemp}>{Math.round(day.day.mintemp_f)}°</Text>
            </View>
            <View style={styles.detailsRow}>
              <View style={styles.detail}>
                <Text style={styles.detailLabel}>💧</Text>
                <Text style={styles.detailValue}>{day.day.daily_chance_of_rain}%</Text>
              </View>
              <View style={styles.detail}>
                <Text style={styles.detailLabel}>💨</Text>
                <Text style={styles.detailValue}>{Math.round(day.day.maxwind_mph)}</Text>
              </View>
            </View>
          </View>
        ))}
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
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    width: '47%',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  dateText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
    color: '#333',
  },
  icon: {
    width: 60,
    height: 60,
    marginBottom: 8,
  },
  conditionText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginBottom: 12,
    minHeight: 32,
  },
  tempRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  highTemp: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  lowTemp: {
    fontSize: 20,
    color: '#666',
  },
  detailsRow: {
    flexDirection: 'row',
    gap: 16,
  },
  detail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailLabel: {
    fontSize: 14,
  },
  detailValue: {
    fontSize: 12,
    color: '#666',
  },
});

