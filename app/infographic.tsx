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
import { ImageGenerationResult, ImageStyle, STYLE_NAMES } from '@/services/geminiImageService';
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
  Share,
  ActionSheetIOS,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';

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

// Layout styles for the infographic
const LAYOUT_STYLES: Array<{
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

// Art styles (rendering styles)
const ART_STYLES: Array<{
  id: ImageStyle;
  name: string;
}> = [
  { id: 'realistic', name: STYLE_NAMES.realistic },
  { id: 'caricature', name: STYLE_NAMES.caricature },
  { id: 'cartoon', name: STYLE_NAMES.cartoon },
  { id: 'watercolor', name: STYLE_NAMES.watercolor },
  { id: 'anime', name: STYLE_NAMES.anime },
  { id: 'chalkboard', name: STYLE_NAMES.chalkboard },
];

export default function InfographicScreen() {
  const { currentConditions, sevenDayForecast, locationName } = useWeather();
  
  // Infographic settings
  const [selectedType, setSelectedType] = useState<InfographicType>('dayFlow');
  const [selectedStyle, setSelectedStyle] = useState<InfographicVisualStyle>('modern');
  const [selectedArtStyle, setSelectedArtStyle] = useState<ImageStyle>('realistic');
  const [showLandmark, setShowLandmark] = useState(true);
  const [customBrandName, setCustomBrandName] = useState('');
  const [customTagline, setCustomTagline] = useState('');
  
  // Custom branding image
  const [customImageUri, setCustomImageUri] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  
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

  // Handle selecting image from photo library
  const handleSelectFromPhotos = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'Please allow access to your photo library to select an image.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 1,
      });

      if (!result.canceled && result.assets[0]) {
        setCustomImageUri(result.assets[0].uri);
        setImageUrl('');
      }
    } catch (err) {
      console.error('Error selecting image:', err);
      Alert.alert('Error', 'Failed to select image from photos');
    }
  };

  // Handle pasting image from clipboard
  const handlePasteFromClipboard = async () => {
    try {
      const hasImage = await Clipboard.hasImageAsync();
      
      if (!hasImage) {
        Alert.alert('No Image', 'No image found in clipboard. Copy an image first.');
        return;
      }

      const image = await Clipboard.getImageAsync({ format: 'png' });
      
      if (image) {
        // Save clipboard image to temp file
        const filename = `clipboard-image-${Date.now()}.png`;
        const fileUri = `${FileSystem.cacheDirectory}${filename}`;
        
        await FileSystem.writeAsStringAsync(fileUri, image.data, {
          encoding: FileSystem.EncodingType.Base64,
        });
        
        setCustomImageUri(fileUri);
        setImageUrl('');
        Alert.alert('Success', 'Image pasted from clipboard');
      }
    } catch (err) {
      console.error('Error pasting from clipboard:', err);
      Alert.alert('Error', 'Failed to paste image from clipboard');
    }
  };

  // Handle loading image from URL
  const handleLoadFromUrl = async () => {
    if (!imageUrl.trim()) {
      Alert.alert('Error', 'Please enter a valid image URL');
      return;
    }

    try {
      // Download the image to local cache
      const filename = `url-image-${Date.now()}.png`;
      const fileUri = `${FileSystem.cacheDirectory}${filename}`;
      
      const downloadResult = await FileSystem.downloadAsync(imageUrl, fileUri);
      
      if (downloadResult.status === 200) {
        setCustomImageUri(downloadResult.uri);
        Alert.alert('Success', 'Image loaded from URL');
      } else {
        throw new Error('Failed to download image');
      }
    } catch (err) {
      console.error('Error loading image from URL:', err);
      Alert.alert('Error', 'Failed to load image from URL. Please check the URL and try again.');
    }
  };

  // Clear custom image and use default
  const handleClearCustomImage = () => {
    setCustomImageUri(null);
    setImageUrl('');
  };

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
        artStyle: selectedArtStyle,
        landmark: showLandmark ? landmark : undefined,
        brandName: customBrandName || undefined,
        tagline: customTagline || undefined,
        customImageUri: customImageUri || undefined,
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
    selectedArtStyle,
    showLandmark, 
    landmark, 
    customBrandName, 
    customTagline,
    customImageUri
  ]);

  // Save/share the generated image
  const handleSaveOrShare = async () => {
    if (!generatedImage) return;

    try {
      // Determine the correct file extension based on mime type
      const extension = generatedImage.mimeType === 'image/jpeg' ? 'jpg' : 'png';
      const filename = `weather-infographic-${Date.now()}.${extension}`;
      const fileUri = Platform.OS === 'ios' 
        ? `${FileSystem.documentDirectory}${filename}`
        : `${FileSystem.cacheDirectory}${filename}`;
      
      console.log('📁 Saving infographic to:', fileUri);
      
      await FileSystem.writeAsStringAsync(fileUri, generatedImage.imageData, {
        encoding: FileSystem.EncodingType.Base64,
      });
      
      console.log('✅ File saved successfully');

      // Verify the file exists and get info
      const fileInfo = await FileSystem.getInfoAsync(fileUri);
      console.log('📄 File info:', JSON.stringify(fileInfo, null, 2));

      if (!fileInfo.exists) {
        throw new Error('File was not saved successfully');
      }
      
      if (!fileInfo.size || fileInfo.size === 0) {
        throw new Error('File is empty - no data was written');
      }
      
      console.log('📊 File size:', fileInfo.size, 'bytes');
      console.log('📍 File URI:', fileUri);
      console.log('🖼️ Image data length:', generatedImage.imageData.length, 'chars');
      console.log('🎨 Image mime type:', generatedImage.mimeType);
      
      // Ensure proper file:// URI format for iOS
      let shareUri = fileUri;
      if (Platform.OS === 'ios' && !fileUri.startsWith('file://')) {
        shareUri = `file://${fileUri}`;
        console.log('📍 Formatted share URI:', shareUri);
      }

      // Use platform-specific share APIs for better preview support
      if (Platform.OS === 'ios') {
        // iOS: Use ActionSheetIOS for proper image preview support
        ActionSheetIOS.showShareActionSheetWithOptions(
          {
            url: shareUri,
            message: 'Check out this weather forecast!',
            subject: 'Weather Infographic',
          },
          (error) => {
            console.error('❌ Share failed:', error);
            Alert.alert('Error', 'Failed to share image');
          },
          (success, method) => {
            if (success) {
              console.log('✅ Shared successfully via:', method);
            } else {
              console.log('📤 Share sheet dismissed');
            }
          }
        );
      } else {
        // Android: Use Share.share
        const result = await Share.share({
          url: shareUri,
          title: 'Weather Infographic',
          message: 'Check out this weather forecast!',
        });
        
        if (result.action === Share.sharedAction) {
          console.log('✅ Shared successfully');
          if (result.activityType) {
            console.log('Shared via:', result.activityType);
          }
        } else if (result.action === Share.dismissedAction) {
          console.log('📤 Share sheet dismissed');
        }
      }
      
      console.log('🎯 Share URI used:', shareUri);
      console.log('📱 Platform:', Platform.OS);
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

        {/* Branding Image Selector */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Branding Image</Text>
          
          {/* Image Preview */}
          {customImageUri && (
            <View style={styles.imagePreviewContainer}>
              <Image 
                source={{ uri: customImageUri }} 
                style={styles.imagePreview}
                resizeMode="cover"
              />
              <Pressable 
                style={styles.clearImageButton}
                onPress={handleClearCustomImage}
              >
                <Ionicons name="close-circle" size={24} color="#fff" />
              </Pressable>
            </View>
          )}
          
          {/* Image Source Buttons */}
          <View style={styles.imageSourceContainer}>
            <Pressable
              style={styles.imageSourceButton}
              onPress={handleSelectFromPhotos}
            >
              <Ionicons name="images-outline" size={20} color="#007AFF" />
              <Text style={styles.imageSourceButtonText}>Photos</Text>
            </Pressable>

            <Pressable
              style={styles.imageSourceButton}
              onPress={handlePasteFromClipboard}
            >
              <Ionicons name="clipboard-outline" size={20} color="#007AFF" />
              <Text style={styles.imageSourceButtonText}>Paste</Text>
            </Pressable>
          </View>

          {/* URL Input */}
          <View style={styles.urlInputContainer}>
            <TextInput
              style={styles.urlInput}
              placeholder="Or enter image URL"
              placeholderTextColor="#999"
              value={imageUrl}
              onChangeText={setImageUrl}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Pressable 
              style={[
                styles.urlLoadButton,
                !imageUrl.trim() && styles.urlLoadButtonDisabled
              ]}
              onPress={handleLoadFromUrl}
              disabled={!imageUrl.trim()}
            >
              <Ionicons name="download-outline" size={20} color={imageUrl.trim() ? '#fff' : '#ccc'} />
            </Pressable>
          </View>

          {!customImageUri && (
            <Text style={styles.defaultImageNote}>
              Using default branding image
            </Text>
          )}
        </View>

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

        {/* Art Style Selector */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Art Style</Text>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.styleScrollContent}
          >
            {ART_STYLES.map((style) => (
              <Pressable
                key={style.id}
                style={[
                  styles.artStyleCard,
                  selectedArtStyle === style.id && styles.artStyleCardSelected
                ]}
                onPress={() => setSelectedArtStyle(style.id)}
              >
                <Text style={[
                  styles.artStyleName,
                  selectedArtStyle === style.id && styles.artStyleNameSelected
                ]}>
                  {style.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Layout Style Selector */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Layout Style</Text>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.styleScrollContent}
          >
            {LAYOUT_STYLES.map((style) => (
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
  imagePreviewContainer: {
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  imagePreview: {
    width: '100%',
    height: 150,
    backgroundColor: '#f0f0f0',
  },
  clearImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 12,
    padding: 4,
  },
  imageSourceContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 12,
  },
  imageSourceButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fff',
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  imageSourceButtonText: {
    color: '#007AFF',
    fontSize: 15,
    fontWeight: '600',
  },
  urlInputContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 12,
  },
  urlInput: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#333',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  urlLoadButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  urlLoadButtonDisabled: {
    backgroundColor: '#e0e0e0',
  },
  defaultImageNote: {
    paddingHorizontal: 20,
    fontSize: 13,
    color: '#888',
    fontStyle: 'italic',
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
  artStyleCard: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  artStyleCardSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#005ecb',
  },
  artStyleName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  artStyleNameSelected: {
    color: '#fff',
    fontWeight: '600',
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
