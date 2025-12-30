import { WeatherTheme } from '@/constants/weatherThemes';
import { CurrentWeather, Location } from '@/types/weather';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

interface ThemedWeatherCardProps {
  current: CurrentWeather;
  location: Location;
  theme: WeatherTheme;
  overlay?: boolean; // If true, uses transparent background and white text for overlay on images
}

/**
 * Themed Weather Card Component
 * Beautiful gradient-based weather display inspired by modern weather apps
 */
export function ThemedWeatherCard({ current, location, theme, overlay = false }: ThemedWeatherCardProps) {
  // When in overlay mode, use white text and transparent/semi-transparent backgrounds
  const textColor = overlay ? '#FFFFFF' : theme.textColor;
  const containerColors = overlay ? ['transparent', 'transparent'] : theme.primaryGradient;
  const cardColors = overlay
    ? ['rgba(255, 255, 255, 0.15)', 'rgba(255, 255, 255, 0.1)']
    : [...theme.cardBackground, theme.cardBackground[0]];

  return (
    <LinearGradient
      colors={containerColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, overlay && styles.overlayContainer]}
    >
      {/* Location */}
      <View style={styles.header}>
        <Text
          style={[styles.location, { color: textColor }]}
          maxFontSizeMultiplier={1.2}
        >
          📍 {location.name}, {location.region}
        </Text>
        <Text
          style={[styles.date, { color: textColor, opacity: 0.9 }]}
          maxFontSizeMultiplier={1.3}
        >
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </Text>
      </View>

      {/* Main Temperature Display */}
      <View style={styles.mainContent}>
        <View style={styles.tempSection}>
          <Text
            style={[styles.temperature, { color: textColor }]}
            maxFontSizeMultiplier={1.1}
          >
            {Math.round(current.temp_f)}°
          </Text>
          <Text
            style={[styles.condition, { color: textColor }]}
            maxFontSizeMultiplier={1.2}
          >
            {current.condition.text}
          </Text>
        </View>

        {/* Weather Icon */}
        <View style={styles.iconSection}>
          <Image
            source={{ uri: `https:${current.condition.icon}` }}
            style={styles.weatherIcon}
            contentFit="contain"
          />
        </View>
      </View>

      {/* Description */}
      <Text
        style={[styles.description, { color: textColor, opacity: 0.95 }]}
        maxFontSizeMultiplier={1.3}
      >
        Feels like {Math.round(current.feelslike_f)}°F with {current.humidity}% humidity
      </Text>

      {/* Weather Details Grid */}
      <View style={styles.detailsGrid}>
        <LinearGradient
          colors={cardColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.detailCard}
        >
          <Text
            style={[styles.detailLabel, { color: textColor, opacity: 0.9 }]}
            maxFontSizeMultiplier={1.3}
          >
            Wind
          </Text>
          <Text
            style={[styles.detailValue, { color: textColor }]}
            maxFontSizeMultiplier={1.2}
          >
            {Math.round(current.wind_mph)} mph
          </Text>
          <Text
            style={[styles.detailSubtext, { color: textColor, opacity: 0.85 }]}
            maxFontSizeMultiplier={1.3}
          >
            {current.wind_dir}
          </Text>
        </LinearGradient>

        <LinearGradient
          colors={cardColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.detailCard}
        >
          <Text
            style={[styles.detailLabel, { color: textColor, opacity: 0.9 }]}
            maxFontSizeMultiplier={1.3}
          >
            UV Index
          </Text>
          <Text
            style={[styles.detailValue, { color: textColor }]}
            maxFontSizeMultiplier={1.2}
          >
            {current.uv}
          </Text>
          <Text
            style={[styles.detailSubtext, { color: textColor, opacity: 0.85 }]}
            maxFontSizeMultiplier={1.3}
          >
            {current.uv < 3 ? 'Low' : current.uv < 6 ? 'Moderate' : current.uv < 8 ? 'High' : 'Very High'}
          </Text>
        </LinearGradient>

        <LinearGradient
          colors={cardColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.detailCard}
        >
          <Text
            style={[styles.detailLabel, { color: textColor, opacity: 0.9 }]}
            maxFontSizeMultiplier={1.3}
          >
            Visibility
          </Text>
          <Text
            style={[styles.detailValue, { color: textColor }]}
            maxFontSizeMultiplier={1.2}
          >
            {current.vis_miles} mi
          </Text>
          <Text
            style={[styles.detailSubtext, { color: textColor, opacity: 0.85 }]}
            maxFontSizeMultiplier={1.3}
          >
            {current.vis_miles >= 6 ? 'Clear' : 'Limited'}
          </Text>
        </LinearGradient>

        <LinearGradient
          colors={cardColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.detailCard}
        >
          <Text style={[styles.detailLabel, { color: textColor, opacity: 0.9 }]}>Pressure</Text>
          <Text style={[styles.detailValue, { color: textColor }]}>
            {current.pressure_in.toFixed(2)}
          </Text>
          <Text style={[styles.detailSubtext, { color: textColor, opacity: 0.85 }]}>
            in
          </Text>
        </LinearGradient>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  overlayContainer: {
    shadowOpacity: 0, // No shadow when overlaid
    elevation: 0,
    paddingVertical: 28, // More vertical padding for overlay
    paddingHorizontal: 20,
  },
  header: {
    marginBottom: 28,
  },
  location: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 6,
  },
  date: {
    fontSize: 14,
  },
  mainContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  tempSection: {
    flex: 1,
  },
  temperature: {
    fontSize: 72,
    fontWeight: 'bold',
    lineHeight: 80,
  },
  condition: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 4,
  },
  iconSection: {
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  weatherIcon: {
    width: 120,
    height: 120,
  },
  description: {
    fontSize: 16,
    marginBottom: 28,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  detailCard: {
    flex: 1,
    minWidth: '45%',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 8,
  },
  detailValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  detailSubtext: {
    fontSize: 12,
  },
});

