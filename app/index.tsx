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
import { ActivityIndicator, Alert, Dimensions, Pressable, SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

/**
 * AI-Driven Weather Screen
 * Uses agent-decision-tree to dynamically choose layout and components based on context
 * 
 * Now uses IBM Weather Channel API for weather data
 */
export default function Index() {
  const { currentConditions, sevenDayForecast, locationName, isLoading, error, setGeocode, refreshWeather } = useWeather();
  const { uiDecision, isDeciding, decideUI, generateWeatherSummary, selectWeatherTheme, generateWeatherSceneImage } = useAgent();
  const [searchQuery, setSearchQuery] = useState("");
  const [weatherSummary, setWeatherSummary] = useState<string>("");
  const [selectedTheme, setSelectedTheme] = useState<WeatherThemeName>('partlyCloudy');
  const [sceneImage, setSceneImage] = useState<ImageGenerationResult | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [hasRequestedInitialLocation, setHasRequestedInitialLocation] = useState(false);
  const [isLocationReady, setIsLocationReady] = useState(false);
  const [isSettingsVisible, setIsSettingsVisible] = useState(false);

  /**
   * Get geocode and location name from device location
   */
  const getLocationFromDevice = async (): Promise<{ geocode: string; name: string } | null> => {
    try {
      // Request location permissions
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('🔴 Location permission denied');
        return null;
      }

      // Get current position
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = location.coords;
      const geocode = `${latitude},${longitude}`;

      // Reverse geocode to get city name
      const addresses = await Location.reverseGeocodeAsync({ latitude, longitude });

      if (addresses && addresses.length > 0) {
        const address = addresses[0];
        const cityName = address.city || address.subregion || address.region || 'Current Location';
        const region = address.region || '';
        const country = address.country || '';
        
        // Build full location name
        const fullName = [cityName, region, country].filter(Boolean).join(', ');
        
        console.log('🟢 Location detected:', fullName, 'Geocode:', geocode);
        return { geocode, name: fullName };
      }

      // Fallback if no address found
      return { geocode, name: 'Current Location' };
    } catch (error) {
      console.error('🔴 Error getting location:', error);
      return null;
    }
  };

  /**
   * Search for a location by city name using geocoding
   */
  const geocodeSearchQuery = async (query: string): Promise<{ geocode: string; name: string } | null> => {
    try {
      const results = await Location.geocodeAsync(query);
      if (results && results.length > 0) {
        const { latitude, longitude } = results[0];
        const geocode = `${latitude},${longitude}`;
        
        // Reverse geocode to get proper location name
        const addresses = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (addresses && addresses.length > 0) {
          const address = addresses[0];
          const cityName = address.city || address.subregion || address.region || query;
          const region = address.region || '';
          const country = address.country || '';
          const fullName = [cityName, region, country].filter(Boolean).join(', ');
          return { geocode, name: fullName };
        }
        return { geocode, name: query };
      }
      return null;
    } catch (error) {
      console.error('🔴 Geocoding error:', error);
      return null;
    }
  };

  // Automatically get user's current location on app start
  useEffect(() => {
    if (!hasRequestedInitialLocation) {
      setHasRequestedInitialLocation(true);

      const getInitialLocation = async () => {
        const location = await getLocationFromDevice();
        
        if (location) {
          setGeocode(location.geocode, location.name);
          setSearchQuery(location.name.split(',')[0]); // Just city name in search
          setIsLocationReady(true);
        } else {
          // Fall back to San Francisco
          console.log('🔴 Using default location: San Francisco');
          setGeocode('37.7749,-122.4194', 'San Francisco, CA, United States');
          setSearchQuery('San Francisco');
          setIsLocationReady(true);
        }
      };

      getInitialLocation();
    }
  }, [hasRequestedInitialLocation]);

  // Trigger UI decision, generate summary, and select theme when weather data changes
  useEffect(() => {
    console.log('🔵 Generation useEffect triggered. currentConditions:', !!currentConditions, 'sevenDayForecast:', !!sevenDayForecast, 'isLocationReady:', isLocationReady);

    if (currentConditions && sevenDayForecast && isLocationReady) {
      const { width, height } = Dimensions.get('window');

      // Parse local time from conditions
      const locationTime = new Date(currentConditions.validTimeLocal);
      const hour = locationTime.getHours();
      const isDay = currentConditions.isDay;

      const weatherData = {
        temperature: currentConditions.temperature,
        condition: currentConditions.conditionText,
        isDay,
        humidity: currentConditions.humidity,
        windSpeed: currentConditions.windSpeed,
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
          days: sevenDayForecast.days.length,
        },
      });

      // Determine specific time of day for better image generation
      let timeOfDay: string;
      if (hour >= 20 || hour < 4) {
        timeOfDay = 'night';
      } else if (hour >= 4 && hour < 6) {
        timeOfDay = 'dawn';
      } else if (hour >= 6 && hour < 7) {
        timeOfDay = 'sunrise';
      } else if (hour >= 7 && hour < 11) {
        timeOfDay = 'morning';
      } else if (hour >= 11 && hour < 14) {
        timeOfDay = 'midday';
      } else if (hour >= 14 && hour < 17) {
        timeOfDay = 'afternoon';
      } else if (hour >= 17 && hour < 19) {
        timeOfDay = 'sunset';
      } else {
        timeOfDay = 'evening';
      }

      console.log('=== GENERATION DEBUG ===');
      console.log('Location name:', locationName);
      console.log('Time of day:', timeOfDay);
      console.log('Hour:', hour);
      console.log('Is day:', isDay);
      console.log('Valid time:', currentConditions.validTimeLocal);
      console.log('🎨 Starting image generation for:', locationName);

      // Generate weather summary
      generateWeatherSummary({
        ...weatherData,
        feelsLike: currentConditions.temperatureFeelsLike,
        location: locationName,
        timeOfDay,
      }).then(setWeatherSummary);

      // Select weather theme using AI
      selectWeatherTheme(weatherData).then(setSelectedTheme);

      // Generate weather scene image using AI
      setIsGeneratingImage(true);
      generateWeatherSceneImage({
        ...weatherData,
        location: locationName,
        timeOfDay,
      }).then((image) => {
        setSceneImage(image);
        setIsGeneratingImage(false);
      }).catch((error) => {
        console.error('Failed to generate scene image:', error);
        setIsGeneratingImage(false);
      });
    }
  }, [currentConditions, sevenDayForecast, isLocationReady, locationName]);

  const handleSearch = async () => {
    const query = searchQuery.trim();
    if (!query) return;

    // Clear the scene image and summary immediately
    setSceneImage(null);
    setIsGeneratingImage(true);
    setWeatherSummary("");

    // Geocode the search query
    const location = await geocodeSearchQuery(query);
    if (location) {
      setGeocode(location.geocode, location.name);
      setSearchQuery(location.name.split(',')[0]); // Update search to show city
    } else {
      Alert.alert('Location Not Found', `Could not find "${query}". Please try a different search.`);
      setIsGeneratingImage(false);
    }
  };

  const handleUseCurrentLocation = async () => {
    // Clear the scene image and summary immediately
    setSceneImage(null);
    setIsGeneratingImage(true);
    setWeatherSummary("");

    const location = await getLocationFromDevice();
    if (location) {
      setGeocode(location.geocode, location.name);
      setSearchQuery(location.name.split(',')[0]);
    } else {
      Alert.alert(
        'Location Error',
        'Failed to get your current location. Please try again or enter a city name manually.',
        [{ text: 'OK' }]
      );
      setIsGeneratingImage(false);
    }
  };

  // Render themed weather component
  const renderWeatherComponent = (overlay = false) => {
    if (!currentConditions) return null;

    const theme = weatherThemes[selectedTheme];

    // Adapt current conditions to the format ThemedWeatherCard expects
    const adaptedCurrent = {
      temp_f: currentConditions.temperature,
      condition: {
        text: currentConditions.conditionText,
        icon: currentConditions.iconCode, // Pass icon code - utility will convert to URL
        code: currentConditions.iconCode,
      },
      is_day: currentConditions.isDay ? 1 : 0,
      humidity: currentConditions.humidity,
      wind_mph: currentConditions.windSpeed,
      feelslike_f: currentConditions.temperatureFeelsLike,
      uv: currentConditions.uvIndex,
      wind_dir: currentConditions.windDirectionCardinal,
      pressure_in: currentConditions.pressure,
      vis_miles: currentConditions.visibility,
      // Additional fields that might be used
      temp_c: Math.round((currentConditions.temperature - 32) * 5 / 9),
      feelslike_c: Math.round((currentConditions.temperatureFeelsLike - 32) * 5 / 9),
      wind_kph: Math.round(currentConditions.windSpeed * 1.60934),
      pressure_mb: Math.round(currentConditions.pressure * 33.8639),
      vis_km: Math.round(currentConditions.visibility * 1.60934),
      precip_in: currentConditions.precipitation1Hour ?? 0,
      precip_mm: (currentConditions.precipitation1Hour ?? 0) * 25.4,
      cloud: 0, // Not available in IBM response
      gust_mph: currentConditions.windGust ?? currentConditions.windSpeed,
      gust_kph: (currentConditions.windGust ?? currentConditions.windSpeed) * 1.60934,
      dewpoint_f: currentConditions.dewpoint,
      dewpoint_c: Math.round((currentConditions.dewpoint - 32) * 5 / 9),
      heatindex_f: currentConditions.temperatureFeelsLike,
      heatindex_c: Math.round((currentConditions.temperatureFeelsLike - 32) * 5 / 9),
      windchill_f: currentConditions.temperatureFeelsLike,
      windchill_c: Math.round((currentConditions.temperatureFeelsLike - 32) * 5 / 9),
      wind_degree: currentConditions.windDirection,
      last_updated: currentConditions.validTimeLocal,
      last_updated_epoch: Date.parse(currentConditions.validTimeLocal) / 1000,
    };

    // Parse location name into parts
    const locationParts = locationName.split(',').map(s => s.trim());
    const adaptedLocation = {
      name: locationParts[0] || 'Unknown',
      region: locationParts[1] || '',
      country: locationParts[2] || '',
      lat: 0, // We don't have this in context
      lon: 0,
      tz_id: '',
      localtime_epoch: Date.parse(currentConditions.validTimeLocal) / 1000,
      localtime: currentConditions.validTimeLocal,
    };

    return <ThemedWeatherCard current={adaptedCurrent} location={adaptedLocation} theme={theme} overlay={overlay} />;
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

  if (isLoading && !currentConditions) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading weather...</Text>
      </View>
    );
  }

  if (!currentConditions || !sevenDayForecast) {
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

      {/* Floating action button - Create Infographic */}
      <Pressable
        style={styles.fab}
        onPress={() => router.push('/infographic')}
      >
        <Ionicons name="image-outline" size={24} color="#fff" />
      </Pressable>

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
  fab: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});
