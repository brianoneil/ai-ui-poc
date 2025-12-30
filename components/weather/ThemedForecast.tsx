import { ForecastDay } from '@/types/weather';
import { WeatherTheme } from '@/constants/weatherThemes';
import { Image } from 'expo-image';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface ThemedForecastProps {
  forecastDays: ForecastDay[];
  theme: WeatherTheme;
}

/**
 * Themed Forecast Component
 * Horizontal scrolling forecast cards with gradient backgrounds
 */
export function ThemedForecast({ forecastDays, theme }: ThemedForecastProps) {
  // Filter out past dates
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const futureDays = forecastDays.filter(day => {
    const forecastDate = new Date(day.date);
    forecastDate.setHours(0, 0, 0, 0);
    return forecastDate >= today;
  });

  const getDayName = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const forecastDate = new Date(date);
    forecastDate.setHours(0, 0, 0, 0);

    if (forecastDate.getTime() === today.getTime()) {
      return 'Today';
    }

    return date.toLocaleDateString('en-US', { weekday: 'short' });
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: theme.textColor }]}>
        {futureDays.length}-Day Forecast
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {futureDays.map((day, index) => (
          <LinearGradient
            key={day.date}
            colors={theme.cardBackground}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.forecastCard}
          >
            {/* Day Name */}
            <Text style={[styles.dayName, { color: theme.textColor }]}>
              {getDayName(day.date)}
            </Text>

            {/* Date */}
            <Text style={[styles.date, { color: theme.textColor, opacity: 0.7 }]}>
              {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </Text>

            {/* Weather Icon */}
            <View style={styles.iconContainer}>
              <Image
                source={{ uri: `https:${day.day.condition.icon}` }}
                style={styles.icon}
                contentFit="contain"
              />
            </View>

            {/* Temperature Range */}
            <View style={styles.tempContainer}>
              <Text style={[styles.tempHigh, { color: theme.textColor }]}>
                {Math.round(day.day.maxtemp_f)}°
              </Text>
              <Text style={[styles.tempLow, { color: theme.textColor, opacity: 0.6 }]}>
                {Math.round(day.day.mintemp_f)}°
              </Text>
            </View>

            {/* Condition */}
            <Text style={[styles.condition, { color: theme.textColor, opacity: 0.8 }]} numberOfLines={2}>
              {day.day.condition.text}
            </Text>

            {/* Rain Chance */}
            {day.day.daily_chance_of_rain > 0 && (
              <View style={styles.rainChance}>
                <Text style={[styles.rainText, { color: theme.textColor, opacity: 0.7 }]}>
                  💧 {day.day.daily_chance_of_rain}%
                </Text>
              </View>
            )}
          </LinearGradient>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  scrollContent: {
    gap: 12,
    paddingHorizontal: 4,
    paddingBottom: 4,
  },
  forecastCard: {
    width: 120,
    padding: 16,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  dayName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  date: {
    fontSize: 12,
    marginBottom: 12,
  },
  iconContainer: {
    width: 60,
    height: 60,
    marginBottom: 12,
  },
  icon: {
    width: 60,
    height: 60,
  },
  tempContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  tempHigh: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  tempLow: {
    fontSize: 20,
    fontWeight: '500',
  },
  condition: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 8,
  },
  rainChance: {
    marginTop: 4,
  },
  rainText: {
    fontSize: 11,
  },
});

