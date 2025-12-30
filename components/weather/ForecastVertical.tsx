import { getWeatherIconUrl } from '@/services/weather';
import type { ForecastDay } from '@/types/weather';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

interface ForecastVerticalProps {
  forecastDays: ForecastDay[];
}

/**
 * Vertical list forecast
 * Best for: Detailed daily view, scrollable content
 */
export function ForecastVertical({ forecastDays }: ForecastVerticalProps) {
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
      {futureDays.map((day, index) => (
        <View
          key={day.date}
          style={[
            styles.dayRow,
            index === futureDays.length - 1 && styles.lastRow
          ]}
        >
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
          <Text style={styles.conditionText} numberOfLines={1}>
            {day.day.condition.text}
          </Text>
          <View style={styles.tempContainer}>
            <Text style={styles.highTemp}>{Math.round(day.day.maxtemp_f)}°</Text>
            <Text style={styles.separator}>/</Text>
            <Text style={styles.lowTemp}>{Math.round(day.day.mintemp_f)}°</Text>
          </View>
        </View>
      ))}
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
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  dateText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  icon: {
    width: 40,
    height: 40,
    marginHorizontal: 12,
  },
  conditionText: {
    flex: 1,
    fontSize: 14,
    color: '#666',
  },
  tempContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  highTemp: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  separator: {
    fontSize: 16,
    color: '#999',
  },
  lowTemp: {
    fontSize: 16,
    color: '#666',
  },
});

