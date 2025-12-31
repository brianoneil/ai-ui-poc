import { getSimpleWeatherIconUrl, SevenDayForecastDay } from '@/services/sevenDayForecastService';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

interface ForecastVerticalProps {
  forecastDays: SevenDayForecastDay[];
}

/**
 * Vertical list forecast
 * Displays weather data from IBM Weather Channel API
 * Best for: Detailed daily view, scrollable content
 */
export function ForecastVertical({ forecastDays }: ForecastVerticalProps) {
  // Filter out past dates (only show today and future)
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const futureDays = forecastDays.filter(day => {
    const forecastDate = new Date(day.validTimeLocal);
    forecastDate.setHours(0, 0, 0, 0);
    return forecastDate >= today;
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{futureDays.length}-Day Forecast</Text>
      {futureDays.map((day, index) => (
        <View
          key={day.validTimeLocal || index}
          style={[
            styles.dayRow,
            index === futureDays.length - 1 && styles.lastRow
          ]}
        >
          <View style={styles.dateContainer}>
            <Text style={styles.dayText}>{day.dayOfWeek.substring(0, 3)}</Text>
            <Text style={styles.dateText}>
              {new Date(day.validTimeLocal).toLocaleDateString('en-US', { 
                month: 'short', 
                day: 'numeric' 
              })}
            </Text>
          </View>
          {day.iconCodeDay && (
            <Image
              source={{ uri: getSimpleWeatherIconUrl(day.iconCodeDay) }}
              style={styles.icon}
              contentFit="contain"
            />
          )}
          <Text style={styles.conditionText} numberOfLines={1}>
            {day.wxPhraseShort || day.narrative?.split('.')[0] || 'N/A'}
          </Text>
          <View style={styles.tempContainer}>
            <Text style={styles.highTemp}>
              {day.temperatureMax !== null ? `${Math.round(day.temperatureMax)}°` : '--'}
            </Text>
            <Text style={styles.separator}>/</Text>
            <Text style={styles.lowTemp}>
              {day.temperatureMin !== null ? `${Math.round(day.temperatureMin)}°` : '--'}
            </Text>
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
  dateContainer: {
    width: 60,
  },
  dayText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  dateText: {
    fontSize: 12,
    color: '#666',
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
