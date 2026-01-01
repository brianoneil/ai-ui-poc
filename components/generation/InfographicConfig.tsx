/**
 * InfographicConfig Component
 * 
 * Configuration options for generating weather infographics.
 * Includes branding image, type, art style, layout style, and other options.
 */

import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { Asset } from 'expo-asset';
import { 
  InfographicType, 
  InfographicVisualStyle 
} from '@/services/infographicImageService';
import { ImageStyle, STYLE_NAMES } from '@/services/geminiImageService';
import { useState, useCallback } from 'react';
import {
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

// Infographic types
const INFOGRAPHIC_TYPES: Array<{
  id: InfographicType;
  name: string;
  description: string;
}> = [
  { id: 'weekOverview', name: 'Week Overview', description: 'Grid layout' },
  { id: 'dayFlow', name: 'Day Flow', description: 'Flowing journey' },
];

// Layout styles
const LAYOUT_STYLES: Array<{
  id: InfographicVisualStyle;
  name: string;
}> = [
  { id: 'modern', name: 'Modern' },
  { id: 'editorial', name: 'Editorial' },
  { id: 'bold', name: 'Bold' },
  { id: 'elegant', name: 'Elegant' },
  { id: 'playful', name: 'Playful' },
  { id: 'dramatic', name: 'Dramatic' },
];

// Art styles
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

// Default branding image path
const DEFAULT_BRANDING_IMAGE = require('@/assets/images/SCR-20251223-suol.png');

export interface InfographicConfigState {
  infographicType: InfographicType;
  layoutStyle: InfographicVisualStyle;
  artStyle: ImageStyle;
  useBranding: boolean;
  useDefaultBranding: boolean;
  customImageUri: string | null;
  brandName: string;
  tagline: string;
  showLandmark: boolean;
}

interface InfographicConfigProps {
  config: InfographicConfigState;
  onConfigChange: (config: Partial<InfographicConfigState>) => void;
}

export function InfographicConfig({
  config,
  onConfigChange,
}: InfographicConfigProps) {
  const [imageUrl, setImageUrl] = useState('');

  // Handle selecting image from photo library
  const handleSelectFromPhotos = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'Please allow access to your photo library.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 1,
      });

      if (!result.canceled && result.assets[0]) {
        onConfigChange({ customImageUri: result.assets[0].uri });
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
        Alert.alert('No Image', 'No image found in clipboard.');
        return;
      }

      const image = await Clipboard.getImageAsync({ format: 'png' });
      
      if (image && image.data) {
        const filename = `clipboard-image-${Date.now()}.png`;
        const fileUri = `${FileSystem.cacheDirectory}${filename}`;
        
        // On iOS, the data is a full data URL (data:image/png;base64,...)
        // On Android, it's just the raw base64 string
        // We need to extract just the base64 part
        let base64Data = image.data;
        if (base64Data.includes('base64,')) {
          base64Data = base64Data.split('base64,')[1];
        }
        
        await FileSystem.writeAsStringAsync(fileUri, base64Data, {
          encoding: FileSystem.EncodingType.Base64,
        });
        
        onConfigChange({ customImageUri: fileUri });
        setImageUrl('');
        Alert.alert('Success', 'Image pasted from clipboard');
      } else {
        Alert.alert('Error', 'Could not read image data from clipboard');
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
      const filename = `url-image-${Date.now()}.png`;
      const fileUri = `${FileSystem.cacheDirectory}${filename}`;
      
      const downloadResult = await FileSystem.downloadAsync(imageUrl, fileUri);
      
      if (downloadResult.status === 200) {
        onConfigChange({ customImageUri: downloadResult.uri });
        Alert.alert('Success', 'Image loaded from URL');
      } else {
        throw new Error('Failed to download image');
      }
    } catch (err) {
      console.error('Error loading image from URL:', err);
      Alert.alert('Error', 'Failed to load image from URL.');
    }
  };

  // Handle selecting image from Files app (document picker)
  const handleSelectFromFiles = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        onConfigChange({ customImageUri: asset.uri });
        setImageUrl('');
      }
    } catch (err) {
      console.error('Error selecting from files:', err);
      Alert.alert('Error', 'Failed to select image from files');
    }
  };

  // Handle drag and drop (web only)
  const handleDrop = useCallback(async (event: any) => {
    if (Platform.OS !== 'web') return;
    
    event.preventDefault();
    event.stopPropagation();
    
    const files = event.dataTransfer?.files;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    if (!file.type.startsWith('image/')) {
      Alert.alert('Invalid File', 'Please drop an image file');
      return;
    }
    
    try {
      // Convert file to data URL for web
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        if (dataUrl) {
          onConfigChange({ customImageUri: dataUrl });
          setImageUrl('');
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error('Error handling dropped file:', err);
      Alert.alert('Error', 'Failed to process dropped image');
    }
  }, [onConfigChange]);

  const handleDragOver = useCallback((event: any) => {
    if (Platform.OS !== 'web') return;
    event.preventDefault();
  }, []);

  // Clear custom image
  const handleClearCustomImage = () => {
    onConfigChange({ customImageUri: null, useDefaultBranding: false });
    setImageUrl('');
  };

  // Use default branding image
  const handleUseDefaultBranding = async () => {
    try {
      // Load the default asset and get its URI
      const asset = Asset.fromModule(DEFAULT_BRANDING_IMAGE);
      await asset.downloadAsync();
      
      if (asset.localUri) {
        onConfigChange({ 
          useDefaultBranding: true, 
          customImageUri: asset.localUri 
        });
        setImageUrl('');
      } else {
        Alert.alert('Error', 'Failed to load default branding image');
      }
    } catch (err) {
      console.error('Error loading default branding:', err);
      Alert.alert('Error', 'Failed to load default branding image');
    }
  };

  // Get the image source for preview
  const getImageSource = () => {
    if (config.customImageUri) {
      return { uri: config.customImageUri };
    }
    if (config.useDefaultBranding) {
      return DEFAULT_BRANDING_IMAGE;
    }
    return null;
  };

  const imageSource = getImageSource();
  const hasImage = config.useBranding && (config.useDefaultBranding || config.customImageUri);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Branding Image Section */}
      <View style={styles.section}>
        <View style={styles.toggleRow}>
          <View>
            <Text style={styles.sectionTitle}>Use Branding Image</Text>
            <Text style={styles.toggleDescription}>Include branding in the infographic</Text>
          </View>
          <Switch
            value={config.useBranding}
            onValueChange={(value) => onConfigChange({ useBranding: value })}
            trackColor={{ false: '#e0e0e0', true: '#007AFF' }}
            thumbColor="#fff"
          />
        </View>
        
        {config.useBranding && (
          <>
            {hasImage && imageSource ? (
              <View style={styles.imagePreviewContainer}>
                <Image 
                  source={imageSource} 
                  style={styles.imagePreview}
                  resizeMode="contain"
                />
                <Pressable 
                  style={styles.clearImageButton}
                  onPress={handleClearCustomImage}
                >
                  <Ionicons name="close-circle" size={24} color="#fff" />
                </Pressable>
                {config.useDefaultBranding && (
                  <View style={styles.defaultBadge}>
                    <Text style={styles.defaultBadgeText}>Default</Text>
                  </View>
                )}
              </View>
            ) : (
              // Drop zone when no image is set (works on web)
              <View 
                style={styles.dropZone}
                // @ts-ignore - web-only props
                onDrop={Platform.OS === 'web' ? handleDrop : undefined}
                onDragOver={Platform.OS === 'web' ? handleDragOver : undefined}
              >
                <Ionicons name="cloud-upload-outline" size={32} color="#ccc" />
                <Text style={styles.dropZoneText}>
                  {Platform.OS === 'web' ? 'Drop image here or use buttons below' : 'Select an image using buttons below'}
                </Text>
              </View>
            )}
            
            <View style={styles.imageSourceContainer}>
              <Pressable style={styles.imageSourceButton} onPress={handleUseDefaultBranding}>
                <Ionicons name="star-outline" size={18} color="#007AFF" />
                <Text style={styles.imageSourceButtonText}>Default</Text>
              </Pressable>

              <Pressable style={styles.imageSourceButton} onPress={handleSelectFromPhotos}>
                <Ionicons name="images-outline" size={18} color="#007AFF" />
                <Text style={styles.imageSourceButtonText}>Photos</Text>
              </Pressable>

              <Pressable style={styles.imageSourceButton} onPress={handleSelectFromFiles}>
                <Ionicons name="folder-outline" size={18} color="#007AFF" />
                <Text style={styles.imageSourceButtonText}>Files</Text>
              </Pressable>

              <Pressable style={styles.imageSourceButton} onPress={handlePasteFromClipboard}>
                <Ionicons name="clipboard-outline" size={18} color="#007AFF" />
                <Text style={styles.imageSourceButtonText}>Paste</Text>
              </Pressable>
            </View>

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
                style={[styles.urlLoadButton, !imageUrl.trim() && styles.urlLoadButtonDisabled]}
                onPress={handleLoadFromUrl}
                disabled={!imageUrl.trim()}
              >
                <Ionicons name="download-outline" size={18} color={imageUrl.trim() ? '#fff' : '#ccc'} />
              </Pressable>
            </View>
          </>
        )}
      </View>

      {/* Infographic Type Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Infographic Type</Text>
        <View style={styles.typeContainer}>
          {INFOGRAPHIC_TYPES.map((type) => (
            <Pressable
              key={type.id}
              style={[
                styles.typeButton,
                config.infographicType === type.id && styles.typeButtonActive,
              ]}
              onPress={() => onConfigChange({ infographicType: type.id })}
            >
              <Text style={[
                styles.typeName,
                config.infographicType === type.id && styles.typeNameActive,
              ]}>
                {type.name}
              </Text>
              <Text style={[
                styles.typeDescription,
                config.infographicType === type.id && styles.typeDescriptionActive,
              ]}>
                {type.description}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Art Style Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Art Style</Text>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.optionsRow}
        >
          {ART_STYLES.map((style) => (
            <Pressable
              key={style.id}
              style={[
                styles.optionButton,
                config.artStyle === style.id && styles.optionButtonActive,
              ]}
              onPress={() => onConfigChange({ artStyle: style.id })}
            >
              <Text style={[
                styles.optionText,
                config.artStyle === style.id && styles.optionTextActive,
              ]}>
                {style.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Layout Style Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Layout Style</Text>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.optionsRow}
        >
          {LAYOUT_STYLES.map((style) => (
            <Pressable
              key={style.id}
              style={[
                styles.optionButton,
                config.layoutStyle === style.id && styles.optionButtonActive,
              ]}
              onPress={() => onConfigChange({ layoutStyle: style.id })}
            >
              <Text style={[
                styles.optionText,
                config.layoutStyle === style.id && styles.optionTextActive,
              ]}>
                {style.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Options Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Options</Text>
        
        <View style={styles.optionRow}>
          <Text style={styles.optionLabel}>Include Landmark</Text>
          <Switch
            value={config.showLandmark}
            onValueChange={(value) => onConfigChange({ showLandmark: value })}
            trackColor={{ false: '#e0e0e0', true: '#007AFF' }}
          />
        </View>

        <View style={styles.inputRow}>
          <Text style={styles.optionLabel}>Brand Name</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Your Brand"
            placeholderTextColor="#999"
            value={config.brandName}
            onChangeText={(value) => onConfigChange({ brandName: value })}
          />
        </View>

        <View style={styles.inputRow}>
          <Text style={styles.optionLabel}>Tagline</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Your tagline here"
            placeholderTextColor="#999"
            value={config.tagline}
            onChangeText={(value) => onConfigChange({ tagline: value })}
          />
        </View>
      </View>

      {/* Bottom padding */}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  section: {
    paddingTop: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
    paddingHorizontal: 20,
  },
  imagePreviewContainer: {
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  imagePreview: {
    width: '100%',
    height: 120,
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
  defaultBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: '#007AFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  defaultBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  dropZone: {
    marginHorizontal: 20,
    marginBottom: 12,
    height: 100,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ddd',
    borderStyle: 'dashed',
    backgroundColor: '#fafafa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropZoneText: {
    marginTop: 8,
    fontSize: 13,
    color: '#999',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  imageSourceContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 10,
  },
  imageSourceButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#fff',
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  imageSourceButtonText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '600',
  },
  urlInputContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
  },
  urlInput: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: '#333',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  urlLoadButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  urlLoadButtonDisabled: {
    backgroundColor: '#e0e0e0',
  },
  defaultNote: {
    paddingHorizontal: 20,
    marginTop: 8,
    fontSize: 12,
    color: '#888',
    fontStyle: 'italic',
  },
  typeContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
  },
  typeButton: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  typeButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#005ecb',
  },
  typeName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  typeNameActive: {
    color: '#fff',
  },
  typeDescription: {
    fontSize: 11,
    color: '#888',
    marginTop: 2,
  },
  typeDescriptionActive: {
    color: 'rgba(255,255,255,0.8)',
  },
  optionsRow: {
    paddingHorizontal: 16,
    gap: 10,
  },
  optionButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#005ecb',
  },
  optionText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#333',
  },
  optionTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  optionLabel: {
    fontSize: 14,
    color: '#333',
  },
  inputRow: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  textInput: {
    marginTop: 6,
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#333',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
});

