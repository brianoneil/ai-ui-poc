import { WeatherScreenLayout } from '@/components/layouts/WeatherScreenLayout';
import { CollapsibleSearch } from '@/components/weather/CollapsibleSearch';
import { ImageSettingsSheet } from '@/components/weather/ImageSettingsSheet';
import { ThemedWeatherCard } from '@/components/weather/ThemedWeatherCard';
import { WeatherSceneImage } from '@/components/weather/WeatherSceneImage';
import { WeatherThemeName, weatherThemes } from '@/constants/weatherThemes';
import { useAgent } from "@/hooks/useAgent";
import { useWeather } from "@/hooks/useWeather";
import { ImageGenerationResult } from '@/services/geminiImageService';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, SafeAreaView, StyleSheet, Text, View } from 'react-native';

/**
 * AI-Driven Weather Screen
 * Uses agent-decision-tree to dynamically choose layout and components based on context
 */
export default function Index() {
  const { currentWeather, forecast, isLoading, error, setLocation, refreshWeather } = useWeather();
  const { uiDecision, isDeciding, decideUI, generateWeatherSummary, selectWeatherTheme, generateWeatherSceneImage } = useAgent();
  const [searchQuery, setSearchQuery] = useState("");
  const [weatherSummary, setWeatherSummary] = useState<string>("");
  const [selectedTheme, setSelectedTheme] = useState<WeatherThemeName>('partlyCloudy');
  const [sceneImage, setSceneImage] = useState<ImageGenerationResult | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [hasRequestedInitialLocation, setHasRequestedInitialLocation] = useState(false);
  const [isLocationReady, setIsLocationReady] = useState(false);
  const [isSettingsVisible, setIsSettingsVisible] = useState(false);

  // Automatically get user's current location on app start
  useEffect(() => {
    if (!hasRequestedInitialLocation) {
      setHasRequestedInitialLocation(true);

      const getInitialLocation = async () => {
        try {
          // Request location permissions
          const { status } = await Location.requestForegroundPermissionsAsync();

          if (status !== 'granted') {
            console.log('🔴 Location permission denied, using default location');
            // Fall back to default location
            console.log('🔴 Setting location to: San Francisco');
            setLocation('San Francisco');
            setSearchQuery('San Francisco');
            setIsLocationReady(true);
            return;
          }

          // Get current position
          const location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });

          const { latitude, longitude } = location.coords;

          // Reverse geocode to get city name
          const addresses = await Location.reverseGeocodeAsync({
            latitude,
            longitude,
          });

          if (addresses && addresses.length > 0) {
            const address = addresses[0];
            const cityName = address.city || address.subregion || address.region || 'Current Location';

            console.log('🟢 Initial location detected:', cityName);
            console.log('🟢 Setting location to:', cityName);

            // Set location using city name
            setLocation(cityName);
            setSearchQuery(cityName);
            setIsLocationReady(true);
          } else {
            // Couldn't get city name, fall back to default
            console.log('🔴 Could not determine city name, using default location');
            console.log('🔴 Setting location to: San Francisco');
            setLocation('San Francisco');
            setSearchQuery('San Francisco');
            setIsLocationReady(true);
          }
        } catch (error) {
          console.error('🔴 Error getting initial location:', error);
          // Fall back to default location
          console.log('🔴 Setting location to: San Francisco');
          setLocation('San Francisco');
          setSearchQuery('San Francisco');
          setIsLocationReady(true);
        }
      };

      getInitialLocation();
    }
  }, [hasRequestedInitialLocation]);

  // Trigger UI decision, generate summary, and select theme when weather data changes
  // BUT only after we've attempted to get the user's location first
  useEffect(() => {
    console.log('🔵 Generation useEffect triggered. currentWeather:', !!currentWeather, 'forecast:', !!forecast, 'isLocationReady:', isLocationReady);

    if (currentWeather && forecast && isLocationReady) {
      const { width, height } = Dimensions.get('window');

      // Use the location's local time, not the user's local time
      const locationTime = new Date(currentWeather.location.localtime);
      const hour = locationTime.getHours();
      const isDay = currentWeather.current.is_day === 1;

      const weatherData = {
        temperature: currentWeather.current.temp_f,
        condition: currentWeather.current.condition.text,
        isDay,
        humidity: currentWeather.current.humidity,
        windSpeed: currentWeather.current.wind_mph,
      };

      // Decide UI layout
      decideUI({
        weather: weatherData,
        time: {
          hour,
          period: hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening',
        },
        screen: {
          width,
          height,
          orientation: width > height ? 'landscape' : 'portrait',
        },
        forecast: {
          days: forecast.forecast.forecastday.length,
        },
      });

      // Determine specific time of day for better image generation
      // Use hour as primary indicator, isDay as secondary
      let timeOfDay: string;
      if (hour >= 20 || hour < 4) {
        timeOfDay = 'night';
      } else if (hour >= 4 && hour < 6) {
        timeOfDay = 'dawn'; // Early morning before/during sunrise
      } else if (hour >= 6 && hour < 7) {
        timeOfDay = 'sunrise'; // Golden hour morning
      } else if (hour >= 7 && hour < 11) {
        timeOfDay = 'morning';
      } else if (hour >= 11 && hour < 14) {
        timeOfDay = 'midday';
      } else if (hour >= 14 && hour < 17) {
        timeOfDay = 'afternoon';
      } else if (hour >= 17 && hour < 19) {
        timeOfDay = 'sunset'; // Golden hour evening / dusk
      } else {
        timeOfDay = 'evening'; // 19-20 (7-8 PM)
      }

      // Create fully qualified location string
      const fullLocation = `${currentWeather.location.name}, ${currentWeather.location.region}, ${currentWeather.location.country}`;

      console.log('=== GENERATION DEBUG ===');
      console.log('Full location:', fullLocation);
      console.log('Time of day:', timeOfDay);
      console.log('Hour:', hour);
      console.log('Is day:', isDay);
      console.log('Local time:', currentWeather.location.localtime);
      console.log('🎨 Starting image generation for:', fullLocation);

      // Generate weather summary
      generateWeatherSummary({
        ...weatherData,
        feelsLike: currentWeather.current.feelslike_f,
        location: fullLocation,
        timeOfDay,
      }).then(setWeatherSummary);

      // Select weather theme using AI
      selectWeatherTheme(weatherData).then(setSelectedTheme);

      // Generate weather scene image using AI
      setIsGeneratingImage(true);
      generateWeatherSceneImage({
        ...weatherData,
        location: fullLocation,
        timeOfDay,
      }).then((image) => {
        setSceneImage(image);
        setIsGeneratingImage(false);
      }).catch((error) => {
        console.error('Failed to generate scene image:', error);
        setIsGeneratingImage(false);
      });
    }
  }, [currentWeather, forecast, isLocationReady]);

  const handleSearch = () => {
    if (searchQuery.trim()) {
      // Clear the scene image and summary immediately to avoid confusion while regenerating
      setSceneImage(null);
      setIsGeneratingImage(true);
      setWeatherSummary(""); // Clear old summary
      setLocation(searchQuery.trim());
    }
  };

  const handleUseCurrentLocation = async () => {
    try {
      // Request location permissions
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        Alert.alert(
          'Permission Denied',
          'Location permission is required to get weather for your current location.',
          [{ text: 'OK' }]
        );
        return;
      }

      // Get current position
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = location.coords;

      // Reverse geocode to get city name
      const addresses = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      if (addresses && addresses.length > 0) {
        const address = addresses[0];
        // Build city name from address components
        const cityName = address.city || address.subregion || address.region || 'Current Location';

        console.log('📍 Reverse geocoded location:', address);
        console.log('📍 Using city name:', cityName);

        // Clear the scene image and summary immediately
        console.log('📍 Clearing old image and summary');
        setSceneImage(null);
        setIsGeneratingImage(true);
        setWeatherSummary(""); // Clear old summary

        // Set location using city name
        console.log('📍 Calling setLocation with:', cityName);
        setLocation(cityName);
        setSearchQuery(cityName);
        console.log('📍 Location button handler complete');
      } else {
        throw new Error('Could not determine city name from coordinates');
      }
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert(
        'Location Error',
        'Failed to get your current location. Please try again or enter a city name manually.',
        [{ text: 'OK' }]
      );
    }
  };

  // Render themed weather component
  const renderWeatherComponent = (overlay = false) => {
    if (!currentWeather) return null;

    const theme = weatherThemes[selectedTheme];
    const { current, location } = currentWeather;

    return <ThemedWeatherCard current={current} location={location} theme={theme} overlay={overlay} />;
  };

  // Render AI-generated weather summary
  const renderWeatherSummary = () => {
    if (!weatherSummary) return null;

    const theme = weatherThemes[selectedTheme];

    return (
      <LinearGradient
        colors={[...theme.cardBackground, theme.cardBackground[0]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: 24,
          padding: 24,
          marginTop: 16,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.2,
          shadowRadius: 12,
          elevation: 8,
        }}
      >
        <Text
          style={{
            fontSize: 18,
            lineHeight: 28,
            color: theme.textColor,
          }}
          maxFontSizeMultiplier={1.3}
        >
          {weatherSummary}
        </Text>
      </LinearGradient>
    );
  };

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Error: {error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={refreshWeather}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (isLoading && !currentWeather) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading weather...</Text>
      </View>
    );
  }

  if (!currentWeather || !forecast) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Preparing your weather...</Text>
      </View>
    );
  }

  const theme = weatherThemes[selectedTheme];
  const backgroundImageUri = sceneImage ? `data:${sceneImage.mimeType};base64,${sceneImage.imageData}` : null;

  return (
    <View style={styles.mainContainer}>
      {/* Blurred background image - fills entire screen, or gradient if no image */}
      {backgroundImageUri ? (
        <Image
          source={{ uri: backgroundImageUri }}
          style={styles.backgroundImage}
          contentFit="cover"
          blurRadius={20}
        />
      ) : (
        // Default gradient background when no image is available
        <LinearGradient
          colors={theme.primaryGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.backgroundImage}
        />
      )}

      {/* Gradient overlay for better readability - lighter opacity to show background */}
      <LinearGradient
        colors={[
          `${theme.primaryGradient[0]}66`,
          `${theme.primaryGradient[1]}44`,
          `${theme.primaryGradient[0]}66`,
        ]}
        style={styles.gradientOverlay}
      />

      {/* Collapsible search - floating button */}
      <CollapsibleSearch
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        onSearch={handleSearch}
        onUseCurrentLocation={handleUseCurrentLocation}
        onOpenSettings={() => setIsSettingsVisible(true)}
        accentColor={theme.accentColor}
        textColor={theme.textColor}
        cardBackground={theme.cardBackground}
      />

      {/* Safe area wrapper for content */}
      <SafeAreaView style={styles.safeArea}>
        <WeatherScreenLayout
        layoutType="single-column"
        headerSlot={
          <WeatherSceneImage
            imageData={sceneImage}
            isLoading={isGeneratingImage}
            showPrompt={false}
          >
            {/* Overlay weather card on the image with white text */}
            {renderWeatherComponent(true)}
          </WeatherSceneImage>
        }
        forecastSlot={renderWeatherSummary()}
        isRefreshing={isLoading}
        onRefresh={refreshWeather}
      />
      </SafeAreaView>

      {/* Image settings sheet */}
      <ImageSettingsSheet
        visible={isSettingsVisible}
        onClose={() => setIsSettingsVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    position: 'relative',
  },
  backgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  safeArea: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  errorText: {
    fontSize: 16,
    color: '#ff3b30',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
