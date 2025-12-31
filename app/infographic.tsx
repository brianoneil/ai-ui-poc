/**
 * Infographic Screen
 * 
 * A screen for generating AI-powered weather infographics.
 * Uses AI image generation (like the weather scene background) to create
 * beautiful, shareable 9:16 infographic images with 7-day forecasts.
 */

import { useWeather } from '@/hooks/useWeather';
import { getPrimaryLandmark } from '@/utils/landmarkSuggestions';
import { 
  generateWeatherInfographic, 
  InfographicVisualStyle,
  InfographicType 
} from '@/services/infographicImageService';
import { ImageGenerationResult } from '@/services/geminiImageService';
import { useState, useMemo, useCallback } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Calculate dimensions that maintain 9:16 aspect ratio
const PREVIEW_WIDTH = SCREEN_WIDTH - 40;
const PREVIEW_HEIGHT = (PREVIEW_WIDTH * 16) / 9;

// Scale down if too tall for screen
const MAX_PREVIEW_HEIGHT = SCREEN_HEIGHT * 0.55;
const SCALE = PREVIEW_HEIGHT > MAX_PREVIEW_HEIGHT ? MAX_PREVIEW_HEIGHT / PREVIEW_HEIGHT : 1;
const SCALED_WIDTH = PREVIEW_WIDTH * SCALE;
const SCALED_HEIGHT = PREVIEW_HEIGHT * SCALE;

// Infographic types
const INFOGRAPHIC_TYPES: Array<{
  id: InfographicType;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  description: string;
}> = [
  { 
    id: 'weekOverview', 
    name: 'Week Overview', 
    icon: 'calendar-outline', 
    description: 'Grid layout with all 7 days' 
  },
  { 
    id: 'dayFlow', 
    name: 'Day Flow', 
    icon: 'git-merge-outline', 
    description: 'Flowing visual journey' 
  },
];

// Visual styles for the AI-generated infographic
const VISUAL_STYLES: Array<{
  id: InfographicVisualStyle;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  description: string;
}> = [
  { id: 'modern', name: 'Modern', icon: 'grid-outline', description: 'Clean & minimal' },
  { id: 'editorial', name: 'Editorial', icon: 'newspaper-outline', description: 'Magazine style' },
  { id: 'bold', name: 'Bold', icon: 'flash-outline', description: 'Vibrant colors' },
  { id: 'elegant', name: 'Elegant', icon: 'diamond-outline', description: 'Sophisticated' },
  { id: 'playful', name: 'Playful', icon: 'happy-outline', description: 'Fun & colorful' },
  { id: 'dramatic', name: 'Dramatic', icon: 'thunderstorm-outline', description: 'Cinematic' },
];

export default function InfographicScreen() {
  const { currentConditions, sevenDayForecast, locationName } = useWeather();
  
  // Infographic settings
  const [selectedType, setSelectedType] = useState<InfographicType>('weekOverview');
  const [selectedStyle, setSelectedStyle] = useState<InfographicVisualStyle>('modern');
  const [showLandmark, setShowLandmark] = useState(true);
  const [customBrandName, setCustomBrandName] = useState('');
  const [customTagline, setCustomTagline] = useState('');
  
  // Generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<ImageGenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Get landmark
  const landmark = useMemo(() => {
    if (!showLandmark) return undefined;
    const suggestion = getPrimaryLandmark(locationName);
    return suggestion?.name;
  }, [locationName, showLandmark]);

  // Generate the infographic
  const handleGenerate = useCallback(async () => {
    if (!sevenDayForecast) {
      Alert.alert('Error', 'No forecast data available');
      return;
    }

    setIsGenerating(true);
    setError(null);
    
    try {
      const result = await generateWeatherInfographic({
        forecast: sevenDayForecast,
        currentConditions: currentConditions || undefined,
        locationName,
        infographicType: selectedType,
        visualStyle: selectedStyle,
        landmark: showLandmark ? landmark : undefined,
        brandName: customBrandName || undefined,
        tagline: customTagline || undefined,
      });
      
      setGeneratedImage(result);
    } catch (err) {
      console.error('Failed to generate infographic:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate infographic');
    } finally {
      setIsGenerating(false);
    }
  }, [
    sevenDayForecast, 
    currentConditions, 
    locationName, 
    selectedType,
    selectedStyle, 
    showLandmark, 
    landmark, 
    customBrandName, 
    customTagline
  ]);

  // Save/share the generated image
  const handleSaveOrShare = async () => {
    if (!generatedImage) return;

    try {
      // First save to a temp file
      const filename = `weather-infographic-${Date.now()}.png`;
      const fileUri = `${FileSystem.cacheDirectory}${filename}`;
      
      console.log('📁 Saving infographic to:', fileUri);
      
      await FileSystem.writeAsStringAsync(fileUri, generatedImage.imageData, {
        encoding: FileSystem.EncodingType.Base64,
      });
      
      console.log('✅ File saved successfully');

      // Check if sharing is available
      const isAvailable = await Sharing.isAvailableAsync();
      console.log('📤 Sharing available:', isAvailable);
      
      if (isAvailable) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'image/png',
          dialogTitle: 'Share Weather Infographic',
        });
      } else {
        Alert.alert(
          'Saved!',
          'Image saved. Sharing is not available on this device.',
          [{ text: 'OK' }]
        );
      }
    } catch (err) {
      console.error('❌ Failed to save/share image:', err);
      Alert.alert(
        'Error',
        `Failed to share: ${err instanceof Error ? err.message : 'Unknown error'}`,
        [{ text: 'OK' }]
      );
    }
  };

  // Handle back navigation
  const handleBack = () => {
    router.back();
  };

  // Loading state
  if (!sevenDayForecast || !currentConditions) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading weather data...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </Pressable>
        <Text style={styles.headerTitle}>AI Infographic</Text>
        {generatedImage && (
          <Pressable 
            onPress={handleSaveOrShare} 
            style={styles.exportButton}
          >
            <Ionicons name="share-outline" size={18} color="#fff" />
            <Text style={styles.exportButtonText}>Share</Text>
          </Pressable>
        )}
        {!generatedImage && <View style={{ width: 80 }} />}
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Preview Container */}
        <View style={styles.previewContainer}>
          <View 
            style={[
              styles.previewWrapper,
              { 
                width: SCALED_WIDTH, 
                height: SCALED_HEIGHT,
              }
            ]}
          >
            {isGenerating ? (
              <View style={styles.generatingContainer}>
                <ActivityIndicator size="large" color="#007AFF" />
                <Text style={styles.generatingText}>Creating your infographic...</Text>
                <Text style={styles.generatingSubtext}>This may take a moment</Text>
              </View>
            ) : generatedImage ? (
              <Image
                source={{ uri: `data:${generatedImage.mimeType};base64,${generatedImage.imageData}` }}
                style={styles.generatedImage}
                resizeMode="contain"
              />
            ) : (
              <View style={styles.placeholderContainer}>
                <Ionicons name="image-outline" size={48} color="#ccc" />
                <Text style={styles.placeholderText}>
                  Configure options below and tap Generate
                </Text>
                <Text style={styles.placeholderSubtext}>
                  {locationName}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Error message */}
        {error && (
          <View style={styles.errorCard}>
            <Ionicons name="alert-circle" size={20} color="#d32f2f" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Generate Button */}
        <Pressable 
          style={[
            styles.generateButton,
            isGenerating && styles.generateButtonDisabled
          ]}
          onPress={handleGenerate}
          disabled={isGenerating}
        >
          <Ionicons 
            name={generatedImage ? "refresh" : "sparkles"} 
            size={20} 
            color="#fff" 
          />
          <Text style={styles.generateButtonText}>
            {isGenerating 
              ? 'Generating...' 
              : generatedImage 
                ? 'Regenerate' 
                : 'Generate Infographic'
            }
          </Text>
        </Pressable>

        {/* Type Selector */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Infographic Type</Text>
          <View style={styles.typeContainer}>
            {INFOGRAPHIC_TYPES.map((type) => (
              <Pressable
                key={type.id}
                style={[
                  styles.typeCard,
                  selectedType === type.id && styles.typeCardSelected
                ]}
                onPress={() => setSelectedType(type.id)}
              >
                <Ionicons 
                  name={type.icon} 
                  size={28} 
                  color={selectedType === type.id ? '#fff' : '#333'} 
                />
                <View style={styles.typeTextContainer}>
                  <Text style={[
                    styles.typeName,
                    selectedType === type.id && styles.typeNameSelected
                  ]}>
                    {type.name}
                  </Text>
                  <Text style={[
                    styles.typeDescription,
                    selectedType === type.id && styles.typeDescriptionSelected
                  ]}>
                    {type.description}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Style Selector */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Visual Style</Text>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.styleScrollContent}
          >
            {VISUAL_STYLES.map((style) => (
              <Pressable
                key={style.id}
                style={[
                  styles.styleCard,
                  selectedStyle === style.id && styles.styleCardSelected
                ]}
                onPress={() => setSelectedStyle(style.id)}
              >
                <Ionicons 
                  name={style.icon} 
                  size={24} 
                  color={selectedStyle === style.id ? '#fff' : '#333'} 
                />
                <Text style={[
                  styles.styleName,
                  selectedStyle === style.id && styles.styleNameSelected
                ]}>
                  {style.name}
                </Text>
                <Text style={[
                  styles.styleDescription,
                  selectedStyle === style.id && styles.styleDescriptionSelected
                ]}>
                  {style.description}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Options */}
        <View style={styles.optionsContainer}>
          <Text style={styles.optionsTitle}>Options</Text>

          {/* Show Landmark */}
          <View style={styles.optionRow}>
            <View style={styles.optionInfo}>
              <Text style={styles.optionLabel}>Include Landmark</Text>
              <Text style={styles.optionDescription}>
                {landmark ? `Will feature: ${landmark}` : 'Add local landmark to design'}
              </Text>
            </View>
            <Switch
              value={showLandmark}
              onValueChange={setShowLandmark}
              trackColor={{ false: '#e0e0e0', true: '#007AFF' }}
            />
          </View>

          {/* Custom Brand Name */}
          <View style={styles.inputRow}>
            <Text style={styles.optionLabel}>Brand Name (optional)</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Your Brand"
              placeholderTextColor="#999"
              value={customBrandName}
              onChangeText={setCustomBrandName}
            />
          </View>

          {/* Custom Tagline */}
          <View style={styles.inputRow}>
            <Text style={styles.optionLabel}>Tagline (optional)</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Your Weather Partner"
              placeholderTextColor="#999"
              value={customTagline}
              onChangeText={setCustomTagline}
            />
          </View>
        </View>

        {/* Info card */}
        <View style={styles.infoCard}>
          <Ionicons name="sparkles" size={20} color="#007AFF" />
          <Text style={styles.infoText}>
            This infographic is generated using AI. Each generation creates a unique 
            design featuring your 7-day forecast, location, and selected style.
          </Text>
        </View>

        {/* Bottom spacing */}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  exportButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
  },
  previewContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  previewWrapper: {
    backgroundColor: '#e8e8e8',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  generatingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  generatingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  generatingSubtext: {
    marginTop: 4,
    fontSize: 14,
    color: '#666',
  },
  generatedImage: {
    width: '100%',
    height: '100%',
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  placeholderText: {
    marginTop: 16,
    fontSize: 15,
    color: '#888',
    textAlign: 'center',
  },
  placeholderSubtext: {
    marginTop: 8,
    fontSize: 13,
    color: '#aaa',
    textAlign: 'center',
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#ffebee',
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 12,
    padding: 16,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#c62828',
    lineHeight: 18,
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#007AFF',
    marginHorizontal: 20,
    marginTop: 20,
    paddingVertical: 16,
    borderRadius: 12,
  },
  generateButtonDisabled: {
    opacity: 0.6,
  },
  generateButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  sectionContainer: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  typeContainer: {
    paddingHorizontal: 20,
    gap: 12,
  },
  typeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    gap: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  typeCardSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#005ecb',
  },
  typeTextContainer: {
    flex: 1,
  },
  typeName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  typeNameSelected: {
    color: '#fff',
  },
  typeDescription: {
    marginTop: 2,
    fontSize: 13,
    color: '#888',
  },
  typeDescriptionSelected: {
    color: 'rgba(255,255,255,0.8)',
  },
  styleScrollContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  styleCard: {
    width: 100,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  styleCardSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#005ecb',
  },
  styleName: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  styleNameSelected: {
    color: '#fff',
  },
  styleDescription: {
    marginTop: 2,
    fontSize: 11,
    color: '#888',
    textAlign: 'center',
  },
  styleDescriptionSelected: {
    color: 'rgba(255,255,255,0.8)',
  },
  optionsContainer: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 16,
    padding: 20,
  },
  optionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  optionInfo: {
    flex: 1,
    marginRight: 16,
  },
  optionLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#333',
  },
  optionDescription: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  inputRow: {
    paddingVertical: 12,
  },
  textInput: {
    marginTop: 8,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#333',
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#e8f4fd',
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 12,
    padding: 16,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#555',
    lineHeight: 18,
  },
});
