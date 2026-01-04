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
  WeatherVideoConfig,
  SponsoredAssetConfig,
  ASSET_TYPES,
} from '@/components/generation';
import type { AssetType, InfographicConfigState, WeatherSceneConfigState, WeatherVideoConfigState, SponsoredAssetConfigState } from '@/components/generation';
import { useWeather } from '@/hooks/useWeather';
import { generateWeatherScene, setImageStyle, setHolidayTheme, CurrentConditionsForScene } from '@/services/geminiImageService';
import { generateWeatherSummary, SummaryStyle } from '@/services/weatherSummaryService';
import { generateWeatherInfographic } from '@/services/infographicImageService';
import { heygenVideoService } from '@/services/heygenVideoService';
import { r2UploadService } from '@/services/r2UploadService';
import { generateSponsoredAsset, type SponsoredAssetElement, type WeatherContext } from '@/services/sponsoredAssetService';
import { fetchCurrentConditions, type CurrentConditionsData } from '@/services/currentConditionsService';
import { getPrimaryLandmark } from '@/utils/landmarkSuggestions';
import { useRef, useState, useCallback, useEffect, useMemo } from 'react';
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
  TextInput,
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
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);

  // Script editing state
  const [isEditingScript, setIsEditingScript] = useState(false);
  const [editedCurrentScript, setEditedCurrentScript] = useState('');
  const [editedUpNextScript, setEditedUpNextScript] = useState('');
  const [editedWeekAheadScript, setEditedWeekAheadScript] = useState('');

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

  // Video config state
  const [videoConfig, setVideoConfig] = useState<WeatherVideoConfigState>({
    tone: 'professional',
    focus: 'full-forecast',
    avatar: 'woman',
    avatarId: null,
    avatarName: '',
    avatarVoiceId: null,
    aspectRatio: '9:16',
    isTalkingPhoto: false,
    includeWeatherScene: false,
    currentScript: null,
    upNextScript: null,
    weekAheadScript: null,
    scriptIsEdited: false,
  });

  // Sponsored Asset config state
  const [sponsoredConfig, setSponsoredConfig] = useState<SponsoredAssetConfigState>({
    sponsorEnabled: false,
    sponsorPlacement: 'top-left',
    sponsorSize: 'medium',
    sponsorImageUri: null,
    ctaEnabled: false,
    ctaPlacement: 'middle-center',
    ctaSize: 'medium',
    ctaText: '',
    altLocationsEnabled: false,
    altLocationsPlacement: 'bottom-left',
    altLocationsSize: 'small',
    alternativeLocations: [],
    altLocationGeocode: '',
    weatherEnabled: true,
    weatherPlacement: 'top-right',
    weatherSize: 'small',
    locationEnabled: true,
    locationPlacement: 'top-left',
    locationSize: 'medium',
    destinationViewEnabled: false,
    destinationViewPlacement: 'middle-center',
    destinationViewSize: 'large',
    destinationViewStyle: 'phone',
    backgroundFocus: 'current',
    timeOfDayOverride: 'auto',
    backgroundStyle: 'weather-scene',
    mood: '',
    colorScheme: '',
  });

  // Generated sponsored asset
  const [generatedSponsoredAsset, setGeneratedSponsoredAsset] = useState<{ imageData: string; mimeType: string } | null>(null);
  
  // Alternative location state
  const [altLocationWeather, setAltLocationWeather] = useState<CurrentConditionsData | null>(null);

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
    setGeneratedVideoUrl(null);
    setGeneratedSponsoredAsset(null);
    setAltLocationWeather(null);
    setAltLocationGraphic(null);
    // Also reset video script since it's location-specific
    setVideoConfig(prev => ({ ...prev, currentScript: null, upNextScript: null, weekAheadScript: null, scriptIsEdited: false }));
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
        return { imageData: generatedScene, textContent: null, videoUrl: null };
      case 'summary':
        return { imageData: null, textContent: generatedSummary, videoUrl: null };
      case 'infographic':
        return { imageData: generatedInfographic, textContent: null, videoUrl: null };
      case 'video':
        return { imageData: null, textContent: null, videoUrl: generatedVideoUrl };
      case 'sponsored':
        return { imageData: generatedSponsoredAsset, textContent: null, videoUrl: null };
    }
  }, [currentAssetType, generatedScene, generatedSummary, generatedInfographic, generatedVideoUrl, generatedSponsoredAsset]);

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
      case 'video':
        return !!generatedVideoUrl;
      case 'sponsored':
        return !!generatedSponsoredAsset;
    }
  }, [currentAssetType, generatedScene, generatedSummary, generatedInfographic, generatedVideoUrl, generatedSponsoredAsset]);

  // Update infographic config
  const handleInfographicConfigChange = useCallback((updates: Partial<InfographicConfigState>) => {
    setInfographicConfig(prev => ({ ...prev, ...updates }));
  }, []);

  // Update video config
  const handleVideoConfigChange = useCallback((updates: Partial<WeatherVideoConfigState>) => {
    setVideoConfig(prev => ({ ...prev, ...updates }));
  }, []);

  // Update sponsored asset config
  const handleSponsoredConfigChange = useCallback((updates: Partial<SponsoredAssetConfigState>) => {
    setSponsoredConfig(prev => ({ ...prev, ...updates }));
  }, []);

  // Handle adding alternative location
  const handleAddAltLocation = useCallback(async (geocode: string, name: string) => {
    console.log(`🌍 Fetching weather for alt location: ${name} (${geocode})`);
    
    try {
      // Fetch weather for alt location
      const weather = await fetchCurrentConditions(geocode);
      setAltLocationWeather(weather);
      console.log('✅ Alt location weather fetched:', {
        temp: weather.temperature,
        condition: weather.conditionText,
      });

      // Update the alternative location in sponsoredConfig with weather data
      setSponsoredConfig(prev => ({
        ...prev,
        alternativeLocations: prev.alternativeLocations.map(loc =>
          loc.name === name
            ? {
                ...loc,
                weather: {
                  temperature: weather.temperature,
                  condition: weather.conditionText,
                  isDay: weather.isDay,
                  dayOrNight: weather.dayOrNight,
                  validTimeLocal: weather.validTimeLocal,
                  // Note: Current conditions doesn't have high/low, would need daily forecast
                },
              }
            : loc
        ),
      }));

      // Note: Weather bug will be generated as part of the main sponsored asset
      // No separate graphic needed
    } catch (error) {
      console.error('Failed to fetch alt location weather:', error);
      Alert.alert('Error', 'Failed to fetch weather for alternative location');
    }
  }, []);

  // Create weather context for sponsored asset config (for AI CTA generation)
  const sponsoredWeatherContext = useMemo<WeatherContext | undefined>(() => {
    if (!currentConditions) return undefined;

    const hour = new Date().getHours();
    let timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
    if (hour >= 5 && hour < 12) timeOfDay = 'morning';
    else if (hour >= 12 && hour < 17) timeOfDay = 'afternoon';
    else if (hour >= 17 && hour < 21) timeOfDay = 'evening';
    else timeOfDay = 'night';

    return {
      temperature: currentConditions.temperature,
      condition: currentConditions.conditionText,
      location: locationName,
      timeOfDay,
      isDay: currentConditions.isDay,
    };
  }, [currentConditions, locationName]);

  // Generate sponsored asset
  const handleGenerateSponsoredAsset = useCallback(async () => {
    if (!currentConditions) {
      Alert.alert('Error', 'Weather data not available');
      return;
    }

    setCurrentAssetType('sponsored');
    setIsGenerating(true);
    try {
      // Determine time of day
      const hour = new Date().getHours();
      let timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
      if (hour >= 5 && hour < 12) timeOfDay = 'morning';
      else if (hour >= 12 && hour < 17) timeOfDay = 'afternoon';
      else if (hour >= 17 && hour < 21) timeOfDay = 'evening';
      else timeOfDay = 'night';

      // Build weather context
      const weatherContext: WeatherContext = {
        temperature: currentConditions.temperature,
        condition: currentConditions.conditionText,
        location: locationName,
        timeOfDay,
        isDay: currentConditions.isDay,
      };

      // Build elements array based on enabled items
      const elements: SponsoredAssetElement[] = [];

      if (sponsoredConfig.sponsorEnabled && sponsoredConfig.sponsorImageUri) {
        elements.push({
          type: 'sponsor',
          placement: sponsoredConfig.sponsorPlacement,
          imageUri: sponsoredConfig.sponsorImageUri,
          size: sponsoredConfig.sponsorSize,
        });
      }

      if (sponsoredConfig.ctaEnabled && sponsoredConfig.ctaText) {
        elements.push({
          type: 'cta',
          placement: sponsoredConfig.ctaPlacement,
          content: sponsoredConfig.ctaText,
          size: sponsoredConfig.ctaSize,
        });
      }

      if (sponsoredConfig.weatherEnabled) {
        elements.push({
          type: 'weather',
          placement: sponsoredConfig.weatherPlacement,
          size: sponsoredConfig.weatherSize,
        });
      }

      if (sponsoredConfig.locationEnabled) {
        elements.push({
          type: 'location',
          placement: sponsoredConfig.locationPlacement,
          content: locationName,
          size: sponsoredConfig.locationSize,
        });
      }

      if (sponsoredConfig.destinationViewEnabled && sponsoredConfig.alternativeLocations.length > 0) {
        elements.push({
          type: 'destination-view',
          placement: sponsoredConfig.destinationViewPlacement,
          size: sponsoredConfig.destinationViewSize,
          viewStyle: sponsoredConfig.destinationViewStyle,
        });
      }

      // Alternative location weather bug
      // Automatically include if destination view is enabled OR if explicitly enabled
      if (sponsoredConfig.alternativeLocations.length > 0 && 
          (sponsoredConfig.altLocationsEnabled || sponsoredConfig.destinationViewEnabled)) {
        if (sponsoredConfig.destinationViewEnabled && !sponsoredConfig.altLocationsEnabled) {
          console.log('📍 Auto-including weather bug for destination view');
        }
        console.log(`🌡️ Weather bug for ${sponsoredConfig.alternativeLocations[0].name} @ ${sponsoredConfig.altLocationsPlacement} (${sponsoredConfig.altLocationsSize})`);
        elements.push({
          type: 'alt-location',
          placement: sponsoredConfig.altLocationsPlacement,
          size: sponsoredConfig.altLocationsSize,
        });
      }

      console.log('🎨 Generating sponsored asset with config:', {
        elementsCount: elements.length,
        elements: elements.map(e => `${e.type} @ ${e.placement}`),
        backgroundStyle: sponsoredConfig.backgroundStyle,
        hasAlternativeLocations: sponsoredConfig.alternativeLocations.length > 0,
      });

      const result = await generateSponsoredAsset({
        elements,
        backgroundStyle: sponsoredConfig.backgroundStyle,
        backgroundFocus: sponsoredConfig.backgroundFocus,
        timeOfDayOverride: sponsoredConfig.timeOfDayOverride,
        weather: weatherContext,
        alternativeLocations: sponsoredConfig.alternativeLocations,
        mood: sponsoredConfig.mood || undefined,
        colorScheme: sponsoredConfig.colorScheme || undefined,
        aspectRatio: '9:16',
      });

      setGeneratedSponsoredAsset({ imageData: result.imageData, mimeType: result.mimeType });
      console.log('✅ Sponsored asset generated and stored:', {
        hasImageData: !!result.imageData,
        imageDataLength: result.imageData?.length,
        mimeType: result.mimeType,
      });

      // Upload to R2 (non-blocking)
      r2UploadService.uploadImage(
        result.imageData,
        result.mimeType,
        {
          type: 'sponsored',
          location: locationName,
          timestamp: new Date().toISOString(),
          backgroundStyle: sponsoredConfig.backgroundStyle,
        }
      ).catch(err => {
        console.warn('R2 upload failed (non-critical):', err);
      });
    } catch (error) {
      console.error('Failed to generate sponsored asset:', error);
      Alert.alert('Error', 'Failed to generate sponsored asset');
    } finally {
      setIsGenerating(false);
    }
  }, [currentConditions, locationName, sponsoredConfig]);

  // Generate video script
  const handleGenerateScript = useCallback(async () => {
    if (!currentConditions || !sevenDayForecast) {
      console.warn('Weather data not available');
      return;
    }

    if (!heygenVideoService.isReady()) {
      console.error('HeyGen API not configured');
      return;
    }

    console.log('🎬 Starting script generation with config:', {
      includeWeatherScene: videoConfig.includeWeatherScene,
      hasGeneratedScene: !!generatedScene,
    });

    setIsGeneratingScript(true);
    try {
      const scriptResult = await heygenVideoService.generateScript(
        {
          currentConditions,
          forecast: sevenDayForecast,
          locationName,
        },
        {
          tone: videoConfig.tone,
          focus: videoConfig.focus,
          avatar: videoConfig.avatar,
          avatarName: videoConfig.avatarName,
          includeWeatherScene: videoConfig.includeWeatherScene,
        }
      );

      // Update config with generated scripts (always 3 scenes)
      console.log('📝 Script generation result:', {
        hasCurrentScript: !!scriptResult.currentScript,
        hasUpNextScript: !!scriptResult.upNextScript,
        hasWeekAheadScript: !!scriptResult.weekAheadScript,
      });
      
      setVideoConfig(prev => ({ 
        ...prev, 
        currentScript: scriptResult.currentScript,
        upNextScript: scriptResult.upNextScript,
        weekAheadScript: scriptResult.weekAheadScript,
        scriptIsEdited: false 
      }));
      
      console.log('✅ Video config updated with scripts');
      // Script generated successfully - no alert needed, UI will update
    } catch (error) {
      console.error('Failed to generate script:', error);
    } finally {
      setIsGeneratingScript(false);
    }
  }, [currentConditions, sevenDayForecast, locationName, videoConfig]);

  // Generate video
  const handleGenerateVideo = useCallback(async () => {
    if (!currentConditions || !sevenDayForecast) {
      Alert.alert('Error', 'Weather data not available');
      return;
    }

    if (!videoConfig.currentScript || !videoConfig.upNextScript || !videoConfig.weekAheadScript) {
      console.warn('Scripts not complete - user needs to generate scripts first');
      return;
    }

    if (!heygenVideoService.isReady()) {
      console.error('HeyGen API not configured');
      return;
    }

    setCurrentAssetType('video');
    setIsGenerating(true);
    try {
      // Upload weather scene to R2 if included (will use as background for scenes)
      let backgroundImageUrl: string | undefined;
      if (videoConfig.includeWeatherScene && generatedScene) {
        console.log('📤 Uploading weather scene to R2 for backgrounds...');
        const uploadResult = await r2UploadService.uploadImage(
          generatedScene.imageData,
          generatedScene.mimeType,
          {
            type: 'scene',
            location: locationName,
            timestamp: new Date().toISOString(),
            artStyle: sceneConfig.artStyle,
            holidayTheme: sceneConfig.holidayTheme,
            overlayStyle: sceneConfig.overlayStyle,
          }
        );

        if (uploadResult.success && uploadResult.url) {
          backgroundImageUrl = uploadResult.url;
          console.log('✅ Weather scene uploaded to R2:', backgroundImageUrl);
        } else {
          console.error('❌ Failed to upload weather scene:', uploadResult.error);
          throw new Error('Failed to upload weather scene for video');
        }
      }

      console.log('🎬 Creating video with 3 scenes:', {
        hasCurrentScript: !!videoConfig.currentScript,
        hasUpNextScript: !!videoConfig.upNextScript,
        hasWeekAheadScript: !!videoConfig.weekAheadScript,
        hasBackgroundImage: !!backgroundImageUrl,
      });

      // Create video with HeyGen (3 scenes: Current, Up Next, Week Ahead)
      const videoResult = await heygenVideoService.createVideo({
        ...videoConfig,
        avatarId: videoConfig.avatarId || undefined,
        isTalkingPhoto: videoConfig.isTalkingPhoto,
        currentScript: videoConfig.currentScript,
        upNextScript: videoConfig.upNextScript,
        weekAheadScript: videoConfig.weekAheadScript,
        // Use same background for all 3 scenes (can be customized per scene later)
        currentBackgroundUrl: backgroundImageUrl,
        upNextBackgroundUrl: backgroundImageUrl,
        weekAheadBackgroundUrl: backgroundImageUrl,
        locationName,
      });

      // Poll for completion (video status shown in UI via isGenerating state)
      const completedVideo = await heygenVideoService.pollVideoCompletion(videoResult.videoId);

      if (completedVideo.videoUrl) {
        setGeneratedVideoUrl(completedVideo.videoUrl);

        // Upload to R2 (non-blocking - don't wait for completion)
        r2UploadService.uploadVideo(
          completedVideo.videoUrl,
          {
            type: 'video',
            location: locationName,
            timestamp: new Date().toISOString(),
            tone: videoConfig.tone,
            focus: videoConfig.focus,
            avatar: videoConfig.avatar,
          }
        ).catch(err => {
          // Silently log upload errors - don't interrupt user experience
          console.warn('R2 upload failed (non-critical):', err);
        });

        // Video ready - UI will update automatically
      }
    } catch (error) {
      console.error('Failed to generate video:', error);
    } finally {
      setIsGenerating(false);
    }
  }, [currentConditions, sevenDayForecast, locationName, videoConfig]);

  // Start editing scripts
  const handleStartEditing = useCallback(() => {
    setEditedCurrentScript(videoConfig.currentScript || '');
    setEditedUpNextScript(videoConfig.upNextScript || '');
    setEditedWeekAheadScript(videoConfig.weekAheadScript || '');
    setIsEditingScript(true);
  }, [videoConfig.currentScript, videoConfig.upNextScript, videoConfig.weekAheadScript]);

  // Save edited scripts
  const handleSaveScripts = useCallback(() => {
    setVideoConfig(prev => ({
      ...prev,
      currentScript: editedCurrentScript.trim(),
      upNextScript: editedUpNextScript.trim(),
      weekAheadScript: editedWeekAheadScript.trim(),
      scriptIsEdited: true,
    }));
    setIsEditingScript(false);
  }, [editedCurrentScript, editedUpNextScript, editedWeekAheadScript]);

  // Cancel editing
  const handleCancelEditing = useCallback(() => {
    setIsEditingScript(false);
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

        {/* Video Forecast Page */}
        <View style={[styles.page, { width: SCREEN_WIDTH }]}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Script Generation Button */}
            {!videoConfig.currentScript && (
              <Pressable
                style={[styles.generateButton, (isGeneratingScript || isGenerating) && styles.generateButtonDisabled]}
                onPress={handleGenerateScript}
                disabled={isGeneratingScript || isGenerating}
              >
                <Ionicons name="document-text" size={20} color="#fff" />
                <Text style={styles.generateButtonText}>
                  {isGeneratingScript ? 'Generating Script...' : 'Generate Script'}
                </Text>
              </Pressable>
            )}

            {/* Display Generated Scripts (3 Scenes) */}
            {videoConfig.currentScript && (
              <View style={styles.scriptContainer}>
                <View style={styles.scriptHeader}>
                  <View style={styles.scriptHeaderLeft}>
                    <Text style={styles.scriptHeaderTitle}>
                      📝 Generated Script (3 Scenes)
                    </Text>
                  </View>
                  <View style={styles.scriptHeaderButtons}>
                    {!isEditingScript && (
                      <Pressable
                        style={styles.scriptActionButton}
                        onPress={handleStartEditing}
                        disabled={isGeneratingScript || isGenerating}
                      >
                        <Ionicons 
                          name="create-outline" 
                          size={18} 
                          color="#007AFF" 
                        />
                      </Pressable>
                    )}
                    {!isEditingScript && (
                      <Pressable
                        style={styles.scriptActionButton}
                        onPress={handleGenerateScript}
                        disabled={isGeneratingScript || isGenerating}
                      >
                        <Ionicons 
                          name={isGeneratingScript ? "hourglass-outline" : "refresh"} 
                          size={18} 
                          color={isGeneratingScript ? "#999" : "#007AFF"} 
                        />
                      </Pressable>
                    )}
                  </View>
                </View>
                
                {/* Scene 1: Current Conditions (Avatar on right) */}
                <View style={styles.scriptSection}>
                  <Text style={styles.scriptLabel}>🌤️ Scene 1: Current Conditions (Avatar positioned right)</Text>
                  {isEditingScript ? (
                    <TextInput
                      style={styles.scriptTextArea}
                      value={editedCurrentScript}
                      onChangeText={setEditedCurrentScript}
                      multiline
                      numberOfLines={4}
                      placeholder="Enter script for intro and current conditions..."
                      placeholderTextColor="#999"
                    />
                  ) : (
                    <Text style={styles.scriptText}>{videoConfig.currentScript}</Text>
                  )}
                </View>

                {/* Scene 2: Up Next */}
                {videoConfig.upNextScript && (
                  <View style={styles.scriptSection}>
                    <Text style={styles.scriptLabel}>⏭️ Scene 2: Up Next (Next 1-2 Days, Avatar centered)</Text>
                    {isEditingScript ? (
                      <TextInput
                        style={styles.scriptTextArea}
                        value={editedUpNextScript}
                        onChangeText={setEditedUpNextScript}
                        multiline
                        numberOfLines={4}
                        placeholder="Enter script for next 1-2 days..."
                        placeholderTextColor="#999"
                      />
                    ) : (
                      <Text style={styles.scriptText}>{videoConfig.upNextScript}</Text>
                    )}
                  </View>
                )}

                {/* Scene 3: Week Ahead */}
                {videoConfig.weekAheadScript && (
                  <View style={styles.scriptSection}>
                    <Text style={styles.scriptLabel}>📅 Scene 3: Week Ahead (Avatar centered)</Text>
                    {isEditingScript ? (
                      <TextInput
                        style={styles.scriptTextArea}
                        value={editedWeekAheadScript}
                        onChangeText={setEditedWeekAheadScript}
                        multiline
                        numberOfLines={4}
                        placeholder="Enter script for week ahead..."
                        placeholderTextColor="#999"
                      />
                    ) : (
                      <Text style={styles.scriptText}>{videoConfig.weekAheadScript}</Text>
                    )}
                  </View>
                )}

                {/* Edit Action Buttons */}
                {isEditingScript && (
                  <View style={styles.scriptEditActions}>
                    <Pressable
                      style={[styles.scriptEditButton, styles.scriptEditButtonCancel]}
                      onPress={handleCancelEditing}
                    >
                      <Text style={styles.scriptEditButtonTextCancel}>Cancel</Text>
                    </Pressable>
                    <Pressable
                      style={[styles.scriptEditButton, styles.scriptEditButtonSave]}
                      onPress={handleSaveScripts}
                    >
                      <Ionicons name="checkmark" size={18} color="#fff" />
                      <Text style={styles.scriptEditButtonText}>Save Changes</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            )}

            {/* Video Preview (smaller, below script) */}
            {(generatedVideoUrl || (isGenerating && currentAssetType === 'video')) && (
              <View style={styles.videoPreviewContainer}>
                <AssetPreview
                  assetType="video"
                  videoUrl={generatedVideoUrl}
                  isLoading={isGenerating && currentAssetType === 'video'}
                  locationName={locationName}
                  customHeight={250}
                />
              </View>
            )}

            {/* Video Generation Button */}
            {videoConfig.currentScript && (
              <Pressable
                style={[styles.generateButton, isGenerating && styles.generateButtonDisabled]}
                onPress={handleGenerateVideo}
                disabled={isGenerating}
              >
                <Ionicons name="videocam" size={20} color="#fff" />
                <Text style={styles.generateButtonText}>
                  {isGenerating ? 'Generating Video...' : generatedVideoUrl ? 'Regenerate Video' : 'Generate Video'}
                </Text>
              </Pressable>
            )}

            <WeatherVideoConfig
              config={videoConfig}
              onConfigChange={handleVideoConfigChange}
              generatedAssets={{
                hasWeatherScene: !!generatedScene,
              }}
            />
          </ScrollView>
        </View>

        {/* Sponsored Asset Page */}
        <View style={[styles.page, { width: SCREEN_WIDTH }]}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Preview */}
            {(generatedSponsoredAsset || (isGenerating && currentAssetType === 'sponsored')) && (
              <AssetPreview
                assetType="scene"
                imageData={generatedSponsoredAsset}
                isLoading={isGenerating && currentAssetType === 'sponsored'}
                locationName={locationName}
              />
            )}

            {/* Generate Button */}
            <Pressable
              style={[styles.generateButton, isGenerating && styles.generateButtonDisabled]}
              onPress={handleGenerateSponsoredAsset}
              disabled={isGenerating}
            >
              <Ionicons name="business" size={20} color="#fff" />
              <Text style={styles.generateButtonText}>
                {isGenerating ? 'Generating Asset...' : generatedSponsoredAsset ? 'Regenerate Asset' : 'Generate Sponsored Asset'}
              </Text>
            </Pressable>

            {/* Configuration */}
            <SponsoredAssetConfig
              config={sponsoredConfig}
              onConfigChange={handleSponsoredConfigChange}
              locationName={locationName}
              weatherContext={sponsoredWeatherContext}
              onAddAltLocation={handleAddAltLocation}
              altLocationWeather={altLocationWeather ? {
                temperature: altLocationWeather.temperature,
                condition: altLocationWeather.conditionText,
              } : null}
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
  scriptContainer: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  scriptHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  scriptHeaderLeft: {
    flex: 1,
  },
  scriptHeaderTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  regenerateButton: {
    padding: 8,
    marginLeft: 12,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  warningText: {
    fontSize: 13,
    color: '#FF9500',
    marginTop: 8,
    lineHeight: 18,
  },
  scriptSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  scriptLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
    marginBottom: 8,
  },
  scriptText: {
    fontSize: 15,
    lineHeight: 22,
    color: '#333',
  },
  videoPreviewContainer: {
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 12,
    overflow: 'hidden',
    height: 250,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  scriptHeaderButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  scriptActionButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  scriptTextArea: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#007AFF',
    minHeight: 80,
    fontSize: 15,
    lineHeight: 22,
    color: '#333',
    textAlignVertical: 'top',
  },
  scriptEditActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  scriptEditButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 10,
  },
  scriptEditButtonCancel: {
    backgroundColor: '#f0f0f0',
  },
  scriptEditButtonTextCancel: {
    color: '#666',
    fontSize: 15,
    fontWeight: '600',
  },
  scriptEditButtonSave: {
    backgroundColor: '#007AFF',
  },
  scriptEditButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
});
