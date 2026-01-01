/**
 * Asset Generation Screen
 * 
 * Main screen for generating weather assets (scenes, summaries, infographics).
 * Features a carousel layout to switch between asset types.
 */

import {
  LocationPicker,
  AssetTypeIndicator,
  AssetPreview,
  WeatherSceneConfig,
  WeatherSummaryConfig,
  InfographicConfig,
  ASSET_TYPES,
} from '@/components/generation';
import type { AssetType, InfographicConfigState, WeatherSceneConfigState } from '@/components/generation';
import { useWeather } from '@/hooks/useWeather';
import { generateWeatherScene, setImageStyle, setHolidayTheme, CurrentConditionsForScene } from '@/services/geminiImageService';
import { generateWeatherSummary, SummaryStyle } from '@/services/weatherSummaryService';
import { generateWeatherInfographic } from '@/services/infographicImageService';
import { r2UploadService } from '@/services/r2UploadService';
import { getPrimaryLandmark } from '@/utils/landmarkSuggestions';
import { useRef, useState, useCallback, useEffect } from 'react';
import {
  ActionSheetIOS,
  Alert,
  Dimensions,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Location from 'expo-location';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function Index() {
  const { 
    currentConditions, 
    sevenDayForecast, 
    locationName, 
    geocode,
    setGeocode,
    isLoading: isWeatherLoading,
  } = useWeather();

  // Carousel state
  const scrollViewRef = useRef<ScrollView>(null);
  const [currentAssetType, setCurrentAssetType] = useState<AssetType>('scene');
  const [currentPageIndex, setCurrentPageIndex] = useState(0);

  // Generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedScene, setGeneratedScene] = useState<{ imageData: string; mimeType: string } | null>(null);
  const [generatedSummary, setGeneratedSummary] = useState<string | null>(null);
  const [generatedInfographic, setGeneratedInfographic] = useState<{ imageData: string; mimeType: string } | null>(null);

  // Weather Scene config state
  const [sceneConfig, setSceneConfig] = useState<WeatherSceneConfigState>({
    artStyle: 'realistic',
    holidayTheme: 'none',
    useBranding: false,
    useDefaultBranding: false,
    customImageUri: null,
    showConditions: true,
    overlayStyle: 'glassmorphic',
  });

  // Weather Summary config state
  const [summaryStyle, setSummaryStyle] = useState<SummaryStyle>('casual');

  // Infographic config state
  const [infographicConfig, setInfographicConfig] = useState<InfographicConfigState>({
    infographicType: 'dayFlow',
    layoutStyle: 'modern',
    artStyle: 'realistic',
    useBranding: false,
    useDefaultBranding: false,
    customImageUri: null,
    brandName: '',
    tagline: '',
    showLandmark: true,
  });

  // Initialize with current location on mount
  useEffect(() => {
    const initLocation = async () => {
      if (!geocode) {
        try {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status === 'granted') {
            const location = await Location.getCurrentPositionAsync({});
            const { latitude, longitude } = location.coords;
            
            const reverseGeocode = await Location.reverseGeocodeAsync({ latitude, longitude });
            let name = 'Current Location';
            if (reverseGeocode.length > 0) {
              const place = reverseGeocode[0];
              name = `${place.city || place.name || 'Unknown'}${place.region ? `, ${place.region}` : ''}`;
            }
            
            setGeocode(`${latitude},${longitude}`, name);
          }
        } catch (error) {
          console.error('Error getting initial location:', error);
        }
      }
    };
    initLocation();
  }, [geocode, setGeocode]);

  // Handle carousel scroll
  const handleScroll = useCallback((event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const pageIndex = Math.round(offsetX / SCREEN_WIDTH);
    if (pageIndex !== currentPageIndex) {
      setCurrentPageIndex(pageIndex);
      setCurrentAssetType(ASSET_TYPES[pageIndex].id);
    }
  }, [currentPageIndex]);

  // Handle indicator tap to jump to page
  const handleTypeChange = useCallback((type: AssetType) => {
    const index = ASSET_TYPES.findIndex(t => t.id === type);
    if (index !== -1) {
      scrollViewRef.current?.scrollTo({ x: index * SCREEN_WIDTH, animated: true });
      setCurrentAssetType(type);
      setCurrentPageIndex(index);
    }
  }, []);

  // Handle location change
  const handleLocationChange = useCallback((newGeocode: string, newName: string) => {
    setGeocode(newGeocode, newName);
    // Clear generated content when location changes
    setGeneratedScene(null);
    setGeneratedSummary(null);
    setGeneratedInfographic(null);
  }, [setGeocode]);

  // Update scene config
  const handleSceneConfigChange = useCallback((updates: Partial<WeatherSceneConfigState>) => {
    setSceneConfig(prev => {
      const newConfig = { ...prev, ...updates };
      // Sync with image service when style settings change
      if (updates.artStyle) {
        setImageStyle(updates.artStyle);
      }
      if (updates.holidayTheme) {
        setHolidayTheme(updates.holidayTheme);
      }
      return newConfig;
    });
  }, []);

  // Generate Weather Scene
  const handleGenerateScene = useCallback(async () => {
    if (!currentConditions) {
      Alert.alert('Error', 'Weather data not available');
      return;
    }

    setIsGenerating(true);
    try {
      // Ensure the image service uses the current style settings
      setImageStyle(sceneConfig.artStyle);
      setHolidayTheme(sceneConfig.holidayTheme);
      
      // Prepare current conditions data for the scene
      const conditionsForScene: CurrentConditionsForScene = {
        temperature: currentConditions.temperature,
        temperatureFeelsLike: currentConditions.temperatureFeelsLike,
        condition: currentConditions.conditionText,
        humidity: currentConditions.humidity,
        windSpeed: currentConditions.windSpeed,
        windDirectionCardinal: currentConditions.windDirectionCardinal,
        uvIndex: currentConditions.uvIndex,
        visibility: currentConditions.visibility,
        dewpoint: currentConditions.dewpoint,
        pressure: currentConditions.pressure,
        precipitation24Hour: currentConditions.precipitation24Hour,
      };
      
      const result = await generateWeatherScene({
        location: locationName,
        condition: currentConditions.conditionText,
        timeOfDay: currentConditions.dayOrNight === 'D' ? 'day' : 'night',
        temperature: currentConditions.temperature,
        isDay: currentConditions.dayOrNight === 'D',
        customImageUri: sceneConfig.useBranding ? (sceneConfig.customImageUri || undefined) : undefined,
        showConditions: sceneConfig.showConditions,
        currentConditions: conditionsForScene,
        overlayStyle: sceneConfig.overlayStyle,
      });
      setGeneratedScene({ imageData: result.imageData, mimeType: result.mimeType });

      // Upload to R2 (non-blocking - don't wait for completion)
      r2UploadService.uploadImage(
        result.imageData,
        result.mimeType,
        {
          type: 'scene',
          location: locationName,
          timestamp: new Date().toISOString(),
          artStyle: sceneConfig.artStyle,
          holidayTheme: sceneConfig.holidayTheme,
          overlayStyle: sceneConfig.overlayStyle,
          condition: currentConditions.conditionText,
        }
      ).catch(err => {
        // Silently log upload errors - don't interrupt user experience
        console.warn('R2 upload failed (non-critical):', err);
      });
    } catch (error) {
      console.error('Failed to generate scene:', error);
      Alert.alert('Error', 'Failed to generate weather scene');
    } finally {
      setIsGenerating(false);
    }
  }, [currentConditions, locationName, sceneConfig]);

  // Generate Weather Summary
  const handleGenerateSummary = useCallback(async () => {
    if (!currentConditions || !sevenDayForecast) {
      Alert.alert('Error', 'Weather data not available');
      return;
    }

    setIsGenerating(true);
    try {
      const result = await generateWeatherSummary({
        currentConditions,
        forecast: sevenDayForecast,
        locationName,
        style: summaryStyle,
      });
      setGeneratedSummary(result.summary);

      // Upload to R2 (non-blocking - don't wait for completion)
      r2UploadService.uploadText(
        result.summary,
        {
          type: 'summary',
          location: locationName,
          timestamp: new Date().toISOString(),
          style: summaryStyle,
          condition: currentConditions.conditionText,
        }
      ).catch(err => {
        // Silently log upload errors - don't interrupt user experience
        console.warn('R2 upload failed (non-critical):', err);
      });
    } catch (error) {
      console.error('Failed to generate summary:', error);
      Alert.alert('Error', 'Failed to generate weather summary');
    } finally {
      setIsGenerating(false);
    }
  }, [currentConditions, sevenDayForecast, locationName, summaryStyle]);

  // Generate Infographic
  const handleGenerateInfographic = useCallback(async () => {
    if (!currentConditions || !sevenDayForecast) {
      Alert.alert('Error', 'Weather data not available');
        return;
      }

    setIsGenerating(true);
    try {
      const landmark = infographicConfig.showLandmark 
        ? getPrimaryLandmark(locationName)?.name 
        : undefined;

      const result = await generateWeatherInfographic({
        forecast: sevenDayForecast,
        currentConditions,
        locationName,
        infographicType: infographicConfig.infographicType,
        visualStyle: infographicConfig.layoutStyle,
        artStyle: infographicConfig.artStyle,
        landmark,
        brandName: infographicConfig.brandName || undefined,
        tagline: infographicConfig.tagline || undefined,
        customImageUri: infographicConfig.useBranding ? (infographicConfig.customImageUri || undefined) : undefined,
      });
      setGeneratedInfographic({ imageData: result.imageData, mimeType: result.mimeType });

      // Upload to R2 (non-blocking - don't wait for completion)
      r2UploadService.uploadImage(
        result.imageData,
        result.mimeType,
        {
          type: 'infographic',
          location: locationName,
          timestamp: new Date().toISOString(),
          artStyle: infographicConfig.artStyle,
          layoutStyle: infographicConfig.layoutStyle,
          infographicType: infographicConfig.infographicType,
          landmark: landmark || 'none',
        }
      ).catch(err => {
        // Silently log upload errors - don't interrupt user experience
        console.warn('R2 upload failed (non-critical):', err);
      });
    } catch (error) {
      console.error('Failed to generate infographic:', error);
      Alert.alert('Error', 'Failed to generate infographic');
    } finally {
      setIsGenerating(false);
    }
  }, [currentConditions, sevenDayForecast, locationName, infographicConfig]);

  // Get current generated asset for preview
  const getCurrentAssetData = useCallback(() => {
    switch (currentAssetType) {
      case 'scene':
        return { imageData: generatedScene, textContent: null };
      case 'summary':
        return { imageData: null, textContent: generatedSummary };
      case 'infographic':
        return { imageData: generatedInfographic, textContent: null };
    }
  }, [currentAssetType, generatedScene, generatedSummary, generatedInfographic]);

  // Handle share
  const handleShare = useCallback(async () => {
    const assetData = getCurrentAssetData();
    
    if (currentAssetType === 'summary' && assetData.textContent) {
      // Share text
      try {
        await Share.share({
          message: assetData.textContent,
          title: 'Weather Summary',
        });
      } catch (error) {
        console.error('Share error:', error);
      }
    } else if (assetData.imageData) {
      // Share image
      try {
        const extension = assetData.imageData.mimeType === 'image/jpeg' ? 'jpg' : 'png';
        const filename = `weather-${currentAssetType}-${Date.now()}.${extension}`;
        const fileUri = `${FileSystem.documentDirectory}${filename}`;
        
        await FileSystem.writeAsStringAsync(fileUri, assetData.imageData.imageData, {
          encoding: FileSystem.EncodingType.Base64,
        });

        if (Platform.OS === 'ios') {
          ActionSheetIOS.showShareActionSheetWithOptions(
            {
              url: fileUri,
              message: `Weather ${currentAssetType} for ${locationName}`,
            },
            (error) => console.error('Share failed:', error),
            (success, method) => {
              if (success) console.log('Shared via:', method);
            }
          );
      } else {
          await Share.share({
            url: fileUri,
            title: `Weather ${currentAssetType}`,
            message: `Weather ${currentAssetType} for ${locationName}`,
          });
        }
      } catch (error) {
        console.error('Share error:', error);
        Alert.alert('Error', 'Failed to share');
      }
    } else {
      Alert.alert('Nothing to Share', 'Generate an asset first to share it.');
    }
  }, [currentAssetType, getCurrentAssetData, locationName]);

  // Check if current asset has content
  const hasGeneratedContent = useCallback(() => {
    switch (currentAssetType) {
      case 'scene':
        return !!generatedScene;
      case 'summary':
        return !!generatedSummary;
      case 'infographic':
        return !!generatedInfographic;
    }
  }, [currentAssetType, generatedScene, generatedSummary, generatedInfographic]);

  // Update infographic config
  const handleInfographicConfigChange = useCallback((updates: Partial<InfographicConfigState>) => {
    setInfographicConfig(prev => ({ ...prev, ...updates }));
  }, []);

    return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Weather Assets</Text>
        <Pressable 
          style={[styles.shareButton, !hasGeneratedContent() && styles.shareButtonDisabled]}
          onPress={handleShare}
          disabled={!hasGeneratedContent()}
        >
          <Ionicons name="share-outline" size={20} color={hasGeneratedContent() ? '#fff' : '#ccc'} />
        </Pressable>
      </View>

      {/* Location Picker */}
      <LocationPicker
        locationName={locationName}
        onLocationChange={handleLocationChange}
        isLoading={isWeatherLoading}
      />

      {/* Asset Type Indicator */}
      <AssetTypeIndicator
        currentType={currentAssetType}
        onTypeChange={handleTypeChange}
      />

      {/* Carousel */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.carousel}
      >
        {/* Weather Scene Page */}
        <ScrollView style={[styles.page, { width: SCREEN_WIDTH }]} showsVerticalScrollIndicator={false}>
          <AssetPreview
            assetType="scene"
            imageData={generatedScene}
            isLoading={isGenerating && currentAssetType === 'scene'}
            locationName={locationName}
          />
          
          <Pressable
            style={[styles.generateButton, isGenerating && styles.generateButtonDisabled]}
            onPress={handleGenerateScene}
            disabled={isGenerating}
          >
            <Ionicons name="sparkles" size={20} color="#fff" />
            <Text style={styles.generateButtonText}>
              {generatedScene ? 'Regenerate Scene' : 'Generate Weather Scene'}
            </Text>
          </Pressable>

          <WeatherSceneConfig
            config={sceneConfig}
            onConfigChange={handleSceneConfigChange}
          />
        </ScrollView>

        {/* Weather Summary Page */}
        <ScrollView style={[styles.page, { width: SCREEN_WIDTH }]} showsVerticalScrollIndicator={false}>
          <AssetPreview
            assetType="summary"
            textContent={generatedSummary}
            isLoading={isGenerating && currentAssetType === 'summary'}
            locationName={locationName}
          />
          
          <Pressable
            style={[styles.generateButton, isGenerating && styles.generateButtonDisabled]}
            onPress={handleGenerateSummary}
            disabled={isGenerating}
          >
            <Ionicons name="sparkles" size={20} color="#fff" />
            <Text style={styles.generateButtonText}>
              {generatedSummary ? 'Regenerate Summary' : 'Generate Weather Summary'}
            </Text>
          </Pressable>

          <WeatherSummaryConfig
            summaryStyle={summaryStyle}
            onSummaryStyleChange={setSummaryStyle}
          />
        </ScrollView>

        {/* Infographic Page */}
        <View style={[styles.page, { width: SCREEN_WIDTH }]}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <AssetPreview
              assetType="infographic"
              imageData={generatedInfographic}
              isLoading={isGenerating && currentAssetType === 'infographic'}
              locationName={locationName}
            />
            
            <Pressable
              style={[styles.generateButton, isGenerating && styles.generateButtonDisabled]}
              onPress={handleGenerateInfographic}
              disabled={isGenerating}
            >
              <Ionicons name="sparkles" size={20} color="#fff" />
              <Text style={styles.generateButtonText}>
                {generatedInfographic ? 'Regenerate Infographic' : 'Generate Infographic'}
              </Text>
            </Pressable>

            <InfographicConfig
              config={infographicConfig}
              onConfigChange={handleInfographicConfigChange}
            />
          </ScrollView>
    </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
  },
  shareButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  shareButtonDisabled: {
    backgroundColor: '#e0e0e0',
  },
  carousel: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#007AFF',
    marginHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
  },
  generateButtonDisabled: {
    opacity: 0.6,
  },
  generateButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
