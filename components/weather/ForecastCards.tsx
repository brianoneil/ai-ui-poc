import { getSimpleWeatherIconUrl, SevenDayForecastDay } from '@/services/sevenDayForecastService';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

interface ForecastCardsProps {
  forecastDays: SevenDayForecastDay[];
}

/**
 * Card-based forecast grid for 7-day weather forecast
 * Displays weather data from IBM Weather Channel API
 * Best for: Visual emphasis, tablet/wide screens
 */
export function ForecastCards({ forecastDays }: ForecastCardsProps) {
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
      <View style={styles.grid}>
        {futureDays.map((day, index) => (
          <View key={day.validTimeLocal || index} style={styles.card}>
            {/* Day of week and date */}
            <Text style={styles.dayText}>{day.dayOfWeek}</Text>
            <Text style={styles.dateText}>
              {new Date(day.validTimeLocal).toLocaleDateString('en-US', { 
                month: 'short',
                day: 'numeric'
              })}
            </Text>
            
            {/* Weather icon */}
            {day.iconCodeDay && (
              <Image
                source={{ uri: getSimpleWeatherIconUrl(day.iconCodeDay) }}
                style={styles.icon}
                contentFit="contain"
              />
            )}
            
            {/* Weather condition text */}
            <Text style={styles.conditionText} numberOfLines={2}>
              {day.wxPhraseShort || day.narrative?.split('.')[0] || 'N/A'}
            </Text>
            
            {/* High and low temperatures */}
            <View style={styles.tempRow}>
              <Text style={styles.highTemp}>
                {day.temperatureMax !== null ? `${Math.round(day.temperatureMax)}°` : '--'}
              </Text>
              <Text style={styles.lowTemp}>
                {day.temperatureMin !== null ? `${Math.round(day.temperatureMin)}°` : '--'}
              </Text>
            </View>
            
            {/* Additional details: precipitation and wind */}
            <View style={styles.detailsRow}>
              <View style={styles.detail}>
                <Text style={styles.detailLabel}>💧</Text>
                <Text style={styles.detailValue}>
                  {day.precipChance !== undefined ? `${day.precipChance}%` : '--'}
                </Text>
              </View>
              <View style={styles.detail}>
                <Text style={styles.detailLabel}>💨</Text>
                <Text style={styles.detailValue}>
                  {day.windSpeed !== undefined ? `${Math.round(day.windSpeed)}` : '--'}
                </Text>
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
  dayText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  dateText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 12,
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
