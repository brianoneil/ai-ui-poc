/**
 * Sponsored Asset Configuration Component
 * UI for configuring sponsored/branded app backgrounds with element placement
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Switch,
  Alert,
  Platform,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import {
  PlacementZone,
  BackgroundStyle,
  SponsoredAssetElement,
  AlternativeLocation,
  generateContextualCTA,
  type WeatherContext,
} from '../../services/sponsoredAssetService';
import { LocationPicker } from './LocationPicker';

/**
 * Sponsored asset configuration state
 */
export interface SponsoredAssetConfigState {
  // Element configurations
  sponsorEnabled: boolean;
  sponsorPlacement: PlacementZone;
  sponsorSize: 'small' | 'medium' | 'large';
  sponsorImageUri: string | null;
  
  ctaEnabled: boolean;
  ctaPlacement: PlacementZone;
  ctaSize: 'small' | 'medium' | 'large';
  ctaText: string;
  
  altLocationsEnabled: boolean;
  altLocationsPlacement: PlacementZone;
  altLocationsSize: 'small' | 'medium' | 'large';
  alternativeLocations: AlternativeLocation[];
  altLocationGeocode: string; // Geocode for fetching weather
  
  weatherEnabled: boolean;
  weatherPlacement: PlacementZone;
  weatherSize: 'small' | 'medium' | 'large';
  
  locationEnabled: boolean;
  locationPlacement: PlacementZone;
  locationSize: 'small' | 'medium' | 'large';
  
  destinationViewEnabled: boolean;
  destinationViewPlacement: PlacementZone;
  destinationViewSize: 'small' | 'medium' | 'large';
  destinationViewStyle: 'phone' | 'tv' | 'window';
  
  // Background focus
  backgroundFocus: 'current' | 'destination';
  
  // Time of day override
  timeOfDayOverride: 'auto' | 'day' | 'night';
  
  // Background style
  backgroundStyle: BackgroundStyle;
  
  // Optional styling
  mood: string;
  colorScheme: string;
}

interface SponsoredAssetConfigProps {
  config: SponsoredAssetConfigState;
  onConfigChange: (updates: Partial<SponsoredAssetConfigState>) => void;
  locationName: string;
  weatherContext?: WeatherContext; // For AI CTA generation
  onAddAltLocation?: (geocode: string, name: string) => void; // Callback to fetch alt location weather
  altLocationWeather?: {
    temperature: number;
    condition: string;
    icon?: string;
  } | null;
}

// Placement zone options with user-friendly names
const PLACEMENT_OPTIONS: { value: PlacementZone; label: string; icon: string }[] = [
  { value: 'none', label: 'Disabled', icon: 'close-circle' },
  { value: 'top-left', label: 'Top Left', icon: 'arrow-up-outline' },
  { value: 'top-center', label: 'Top Center', icon: 'arrow-up-outline' },
  { value: 'top-right', label: 'Top Right', icon: 'arrow-up-outline' },
  { value: 'middle-left', label: 'Middle Left', icon: 'remove-outline' },
  { value: 'middle-center', label: 'Center', icon: 'radio-button-on' },
  { value: 'middle-right', label: 'Middle Right', icon: 'remove-outline' },
  { value: 'bottom-left', label: 'Bottom Left', icon: 'arrow-down-outline' },
  { value: 'bottom-center', label: 'Bottom Center', icon: 'arrow-down-outline' },
  { value: 'bottom-right', label: 'Bottom Right', icon: 'arrow-down-outline' },
];

// Background style options
const BACKGROUND_OPTIONS: { value: BackgroundStyle; label: string; icon: string }[] = [
  { value: 'weather-scene', label: 'Weather Scene', icon: 'partly-sunny' },
  { value: 'gradient', label: 'Gradient', icon: 'color-fill' },
  { value: 'abstract', label: 'Abstract', icon: 'shapes' },
  { value: 'minimalist', label: 'Minimalist', icon: 'remove' },
  { value: 'cityscape', label: 'Cityscape', icon: 'business' },
  { value: 'nature', label: 'Nature', icon: 'leaf' },
];

// Size options
const SIZE_OPTIONS: { value: 'small' | 'medium' | 'large'; label: string }[] = [
  { value: 'small', label: 'S' },
  { value: 'medium', label: 'M' },
  { value: 'large', label: 'L' },
];

export default function SponsoredAssetConfig({
  config,
  onConfigChange,
  locationName,
  weatherContext,
  onAddAltLocation,
  altLocationWeather,
}: SponsoredAssetConfigProps) {
  const [expandedSection, setExpandedSection] = useState<string | null>('sponsor');
  const [imageUrl, setImageUrl] = useState('');
  const [isGeneratingCTA, setIsGeneratingCTA] = useState(false);
  const [altLocationInput, setAltLocationInput] = useState('');
  const [altLocationDistance, setAltLocationDistance] = useState('');

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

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
        onConfigChange({ sponsorImageUri: result.assets[0].uri });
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
        const filename = `clipboard-sponsor-${Date.now()}.png`;
        const fileUri = `${FileSystem.cacheDirectory}${filename}`;
        
        let base64Data = image.data;
        if (base64Data.includes('base64,')) {
          base64Data = base64Data.split('base64,')[1];
        }
        
        await FileSystem.writeAsStringAsync(fileUri, base64Data, {
          encoding: FileSystem.EncodingType.Base64,
        });
        
        onConfigChange({ sponsorImageUri: fileUri });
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
      const filename = `url-sponsor-${Date.now()}.png`;
      const fileUri = `${FileSystem.cacheDirectory}${filename}`;
      
      const downloadResult = await FileSystem.downloadAsync(imageUrl, fileUri);
      
      if (downloadResult.status === 200) {
        onConfigChange({ sponsorImageUri: downloadResult.uri });
        Alert.alert('Success', 'Image loaded from URL');
        setImageUrl('');
      } else {
        throw new Error('Failed to download image');
      }
    } catch (err) {
      console.error('Error loading image from URL:', err);
      Alert.alert('Error', 'Failed to load image from URL.');
    }
  };

  // Handle selecting image from Files app
  const handleSelectFromFiles = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        onConfigChange({ sponsorImageUri: asset.uri });
        setImageUrl('');
      }
    } catch (err) {
      console.error('Error selecting from files:', err);
      Alert.alert('Error', 'Failed to select image from files');
    }
  };

  // Clear custom image
  const handleClearSponsorImage = () => {
    onConfigChange({ sponsorImageUri: null });
    setImageUrl('');
  };

  // Generate AI-powered CTA
  const handleGenerateCTA = async () => {
    if (!weatherContext) {
      Alert.alert('Error', 'Weather data not available');
      return;
    }

    setIsGeneratingCTA(true);
    try {
      const cta = await generateContextualCTA({
        currentLocation: locationName,
        currentWeather: weatherContext,
        alternativeLocation: config.alternativeLocations[0], // Use first alt location if available
        mood: config.mood,
      });

      onConfigChange({ ctaText: cta });
      Alert.alert('Success', 'CTA generated!');
    } catch (error) {
      console.error('Failed to generate CTA:', error);
      Alert.alert('Error', 'Failed to generate CTA. Please try again.');
    } finally {
      setIsGeneratingCTA(false);
    }
  };

  // Handle alternative location selection
  const handleAltLocationChange = (geocode: string, name: string) => {
    onConfigChange({ altLocationGeocode: geocode });
    setAltLocationInput(name);
    
    // Update alternative locations array
    const newLocation: AlternativeLocation = {
      name,
      distance: altLocationDistance || undefined,
    };
    onConfigChange({ alternativeLocations: [newLocation] });
    
    // Trigger weather fetch for alt location
    if (onAddAltLocation) {
      onAddAltLocation(geocode, name);
    }
  };

  // Remove alternative location
  const handleRemoveAltLocation = () => {
    setAltLocationInput('');
    setAltLocationDistance('');
    onConfigChange({ 
      altLocationGeocode: '',
      alternativeLocations: [],
      altLocationsEnabled: false,
    });
  };

  // Render placement selector
  const renderPlacementSelector = (
    currentValue: PlacementZone,
    onChange: (value: PlacementZone) => void,
    label: string
  ) => (
    <View style={styles.placementSection}>
      <Text style={styles.placementLabel}>{label}</Text>
      <View style={styles.placementGrid}>
        {PLACEMENT_OPTIONS.map((option) => (
          <Pressable
            key={option.value}
            style={[
              styles.placementOption,
              currentValue === option.value && styles.placementOptionSelected,
            ]}
            onPress={() => onChange(option.value)}
          >
            <Ionicons
              name={option.icon as any}
              size={16}
              color={currentValue === option.value ? '#007AFF' : '#666'}
            />
            <Text
              style={[
                styles.placementOptionText,
                currentValue === option.value && styles.placementOptionTextSelected,
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  // Render size selector
  const renderSizeSelector = (
    currentValue: 'small' | 'medium' | 'large',
    onChange: (value: 'small' | 'medium' | 'large') => void
  ) => (
    <View style={styles.sizeSelector}>
      <Text style={styles.sizeLabel}>Size:</Text>
      {SIZE_OPTIONS.map((option) => (
        <Pressable
          key={option.value}
          style={[
            styles.sizeOption,
            currentValue === option.value && styles.sizeOptionSelected,
          ]}
          onPress={() => onChange(option.value)}
        >
          <Text
            style={[
              styles.sizeOptionText,
              currentValue === option.value && styles.sizeOptionTextSelected,
            ]}
          >
            {option.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Sponsored Asset Configuration</Text>
      <Text style={styles.subtitle}>
        Configure element placement and styling for your branded app background
      </Text>

      {/* Background Style */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Background Style</Text>
        <View style={styles.optionsGrid}>
          {BACKGROUND_OPTIONS.map((option) => (
            <Pressable
              key={option.value}
              style={[
                styles.gridOption,
                config.backgroundStyle === option.value && styles.gridOptionSelected,
              ]}
              onPress={() => onConfigChange({ backgroundStyle: option.value })}
            >
              <Ionicons
                name={option.icon as any}
                size={24}
                color={config.backgroundStyle === option.value ? '#007AFF' : '#666'}
              />
              <Text
                style={[
                  styles.gridOptionText,
                  config.backgroundStyle === option.value && styles.gridOptionTextSelected,
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Time of Day Override */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Time of Day</Text>
        <Text style={styles.sectionHint}>
          Control whether the scene is during daytime or nighttime
        </Text>
        <View style={styles.timeSelector}>
          <Pressable
            style={[
              styles.timeOption,
              config.timeOfDayOverride === 'auto' && styles.timeOptionActive
            ]}
            onPress={() => onConfigChange({ timeOfDayOverride: 'auto' })}
          >
            <Ionicons 
              name="sync" 
              size={20} 
              color={config.timeOfDayOverride === 'auto' ? '#007AFF' : '#666'} 
            />
            <Text style={[
              styles.timeOptionTitle,
              config.timeOfDayOverride === 'auto' && styles.timeOptionTitleActive
            ]}>
              Auto
            </Text>
            <Text style={styles.timeOptionSubtext}>Based on location</Text>
          </Pressable>

          <Pressable
            style={[
              styles.timeOption,
              config.timeOfDayOverride === 'day' && styles.timeOptionActive
            ]}
            onPress={() => onConfigChange({ timeOfDayOverride: 'day' })}
          >
            <Ionicons 
              name="sunny" 
              size={20} 
              color={config.timeOfDayOverride === 'day' ? '#007AFF' : '#666'} 
            />
            <Text style={[
              styles.timeOptionTitle,
              config.timeOfDayOverride === 'day' && styles.timeOptionTitleActive
            ]}>
              Day
            </Text>
            <Text style={styles.timeOptionSubtext}>Daytime lighting</Text>
          </Pressable>

          <Pressable
            style={[
              styles.timeOption,
              config.timeOfDayOverride === 'night' && styles.timeOptionActive
            ]}
            onPress={() => onConfigChange({ timeOfDayOverride: 'night' })}
          >
            <Ionicons 
              name="moon" 
              size={20} 
              color={config.timeOfDayOverride === 'night' ? '#007AFF' : '#666'} 
            />
            <Text style={[
              styles.timeOptionTitle,
              config.timeOfDayOverride === 'night' && styles.timeOptionTitleActive
            ]}>
              Night
            </Text>
            <Text style={styles.timeOptionSubtext}>Nighttime lighting</Text>
          </Pressable>
        </View>
      </View>

      {/* Background Focus */}
      {config.alternativeLocations.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Background Scene Focus</Text>
          <Text style={styles.sectionHint}>
            Choose what the background scene represents and emphasizes
          </Text>
          <View style={styles.focusSelector}>
            <Pressable
              style={[
                styles.focusOption,
                config.backgroundFocus === 'current' && styles.focusOptionActive
              ]}
              onPress={() => onConfigChange({ backgroundFocus: 'current' })}
            >
              <Ionicons 
                name="home" 
                size={20} 
                color={config.backgroundFocus === 'current' ? '#007AFF' : '#666'} 
              />
              <View style={styles.focusOptionText}>
                <Text style={[
                  styles.focusOptionTitle,
                  config.backgroundFocus === 'current' && styles.focusOptionTitleActive
                ]}>
                  Current Location
                </Text>
                <Text style={styles.focusOptionSubtext}>
                  {locationName}
                </Text>
              </View>
            </Pressable>

            <Pressable
              style={[
                styles.focusOption,
                config.backgroundFocus === 'destination' && styles.focusOptionActive
              ]}
              onPress={() => onConfigChange({ backgroundFocus: 'destination' })}
            >
              <Ionicons 
                name="airplane" 
                size={20} 
                color={config.backgroundFocus === 'destination' ? '#007AFF' : '#666'} 
              />
              <View style={styles.focusOptionText}>
                <Text style={[
                  styles.focusOptionTitle,
                  config.backgroundFocus === 'destination' && styles.focusOptionTitleActive
                ]}>
                  Travel Destination
                </Text>
                <Text style={styles.focusOptionSubtext}>
                  {config.alternativeLocations[0]?.name || 'Alternative location'} • Aspirational
                </Text>
              </View>
            </Pressable>
          </View>
        </View>
      )}

      {/* Sponsor Element */}
      <View style={styles.section}>
        <Pressable
          style={styles.sectionHeader}
          onPress={() => toggleSection('sponsor')}
        >
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="business" size={20} color="#007AFF" />
            <Text style={styles.sectionTitle}>Sponsor Branding</Text>
            <Switch
              value={config.sponsorEnabled}
              onValueChange={(value) => onConfigChange({ sponsorEnabled: value })}
              trackColor={{ false: '#e0e0e0', true: '#007AFF' }}
              thumbColor="#fff"
            />
          </View>
          <Ionicons
            name={expandedSection === 'sponsor' ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#999"
          />
        </Pressable>

        {expandedSection === 'sponsor' && config.sponsorEnabled && (
          <View style={styles.sectionContent}>
            {/* Image Source Selection */}
            <Text style={styles.inputLabel}>Sponsor Image</Text>
            <View style={styles.imageSourceButtons}>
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
                style={[styles.urlLoadButton, !imageUrl.trim() && styles.urlLoadButtonDisabled]}
                onPress={handleLoadFromUrl}
                disabled={!imageUrl.trim()}
              >
                <Ionicons
                  name="download-outline"
                  size={18}
                  color={imageUrl.trim() ? '#007AFF' : '#ccc'}
                />
              </Pressable>
            </View>

            {/* Current Image Display with Preview */}
            {config.sponsorImageUri && (
              <View style={styles.currentImageContainer}>
                <Text style={styles.currentImageLabel}>Sponsor Branding Preview:</Text>
                
                {/* Image Preview */}
                <View style={styles.sponsorImagePreview}>
                  <Image
                    source={{ uri: config.sponsorImageUri }}
                    style={styles.sponsorPreviewImage}
                    resizeMode="contain"
                  />
                </View>
                
                <Text style={styles.imagePathText} numberOfLines={1}>
                  {config.sponsorImageUri}
                </Text>
                
                <Pressable style={styles.clearImageButton} onPress={handleClearSponsorImage}>
                  <Ionicons name="close-circle" size={20} color="#FF3B30" />
                  <Text style={styles.clearImageButtonText}>Clear Image</Text>
                </Pressable>
              </View>
            )}

            {renderPlacementSelector(
              config.sponsorPlacement,
              (value) => onConfigChange({ sponsorPlacement: value }),
              'Placement'
            )}
            {renderSizeSelector(config.sponsorSize, (value) =>
              onConfigChange({ sponsorSize: value })
            )}
          </View>
        )}
      </View>

      {/* CTA Element */}
      <View style={styles.section}>
        <Pressable
          style={styles.sectionHeader}
          onPress={() => toggleSection('cta')}
        >
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="megaphone" size={20} color="#007AFF" />
            <Text style={styles.sectionTitle}>Call-to-Action</Text>
            <Switch
              value={config.ctaEnabled}
              onValueChange={(value) => onConfigChange({ ctaEnabled: value })}
              trackColor={{ false: '#e0e0e0', true: '#007AFF' }}
              thumbColor="#fff"
            />
          </View>
          <Ionicons
            name={expandedSection === 'cta' ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#999"
          />
        </Pressable>

        {expandedSection === 'cta' && config.ctaEnabled && (
          <View style={styles.sectionContent}>
            {/* Generate CTA Button */}
            <Pressable
              style={[styles.generateCtaButton, isGeneratingCTA && styles.generateCtaButtonDisabled]}
              onPress={handleGenerateCTA}
              disabled={isGeneratingCTA || !weatherContext}
            >
              <Ionicons
                name={isGeneratingCTA ? 'hourglass-outline' : 'sparkles'}
                size={18}
                color="#fff"
              />
              <Text style={styles.generateCtaButtonText}>
                {isGeneratingCTA ? 'Generating...' : 'Generate AI CTA'}
              </Text>
            </Pressable>
            {!weatherContext && (
              <Text style={styles.hintText}>Weather data needed for AI generation</Text>
            )}

            {/* CTA Text Input */}
            <Text style={styles.inputLabel}>CTA Text</Text>
            <TextInput
              style={styles.textInput}
              value={config.ctaText}
              onChangeText={(text) => onConfigChange({ ctaText: text })}
              placeholder="Enter your call-to-action..."
              placeholderTextColor="#999"
              multiline
              numberOfLines={2}
            />
            <Text style={styles.hintText}>
              💡 Generate uses AI to create contextual CTAs based on weather, location, and alternative destinations
            </Text>

            {renderPlacementSelector(
              config.ctaPlacement,
              (value) => onConfigChange({ ctaPlacement: value }),
              'Placement'
            )}
            {renderSizeSelector(config.ctaSize, (value) =>
              onConfigChange({ ctaSize: value })
            )}
          </View>
        )}
      </View>

      {/* Weather Element */}
      <View style={styles.section}>
        <Pressable
          style={styles.sectionHeader}
          onPress={() => toggleSection('weather')}
        >
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="partly-sunny" size={20} color="#007AFF" />
            <Text style={styles.sectionTitle}>Weather Info</Text>
            <Switch
              value={config.weatherEnabled}
              onValueChange={(value) => onConfigChange({ weatherEnabled: value })}
              trackColor={{ false: '#e0e0e0', true: '#007AFF' }}
              thumbColor="#fff"
            />
          </View>
          <Ionicons
            name={expandedSection === 'weather' ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#999"
          />
        </Pressable>

        {expandedSection === 'weather' && config.weatherEnabled && (
          <View style={styles.sectionContent}>
            {renderPlacementSelector(
              config.weatherPlacement,
              (value) => onConfigChange({ weatherPlacement: value }),
              'Placement'
            )}
            {renderSizeSelector(config.weatherSize, (value) =>
              onConfigChange({ weatherSize: value })
            )}
          </View>
        )}
      </View>

      {/* Location Element */}
      <View style={styles.section}>
        <Pressable
          style={styles.sectionHeader}
          onPress={() => toggleSection('location')}
        >
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="location" size={20} color="#007AFF" />
            <Text style={styles.sectionTitle}>Location ({locationName})</Text>
            <Switch
              value={config.locationEnabled}
              onValueChange={(value) => onConfigChange({ locationEnabled: value })}
              trackColor={{ false: '#e0e0e0', true: '#007AFF' }}
              thumbColor="#fff"
            />
          </View>
          <Ionicons
            name={expandedSection === 'location' ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#999"
          />
        </Pressable>

        {expandedSection === 'location' && config.locationEnabled && (
          <View style={styles.sectionContent}>
            {renderPlacementSelector(
              config.locationPlacement,
              (value) => onConfigChange({ locationPlacement: value }),
              'Placement'
            )}
            {renderSizeSelector(config.locationSize, (value) =>
              onConfigChange({ locationSize: value })
            )}
          </View>
        )}
      </View>

      {/* Destination View Element */}
      <View style={styles.section}>
        <Pressable
          style={styles.sectionHeader}
          onPress={() => toggleSection('destination-view')}
        >
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="phone-portrait" size={20} color="#007AFF" />
            <Text style={styles.sectionTitle}>Destination View</Text>
            <Switch
              value={config.destinationViewEnabled}
              onValueChange={(value) => onConfigChange({ destinationViewEnabled: value })}
              trackColor={{ false: '#e0e0e0', true: '#007AFF' }}
              thumbColor="#fff"
            />
          </View>
          <Ionicons
            name={expandedSection === 'destination-view' ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#999"
          />
        </Pressable>

        {expandedSection === 'destination-view' && config.destinationViewEnabled && (
          <View style={styles.sectionContent}>
            {/* View Style Selector */}
            <Text style={styles.label}>View Style:</Text>
            <View style={styles.viewStyleSelector}>
              <Pressable
                style={[
                  styles.viewStyleButton,
                  config.destinationViewStyle === 'phone' && styles.viewStyleButtonActive
                ]}
                onPress={() => onConfigChange({ destinationViewStyle: 'phone' })}
              >
                <Ionicons 
                  name="phone-portrait" 
                  size={24} 
                  color={config.destinationViewStyle === 'phone' ? '#007AFF' : '#666'} 
                />
                <Text style={[
                  styles.viewStyleButtonText,
                  config.destinationViewStyle === 'phone' && styles.viewStyleButtonTextActive
                ]}>
                  Phone
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.viewStyleButton,
                  config.destinationViewStyle === 'tv' && styles.viewStyleButtonActive
                ]}
                onPress={() => onConfigChange({ destinationViewStyle: 'tv' })}
              >
                <Ionicons 
                  name="tv" 
                  size={24} 
                  color={config.destinationViewStyle === 'tv' ? '#007AFF' : '#666'} 
                />
                <Text style={[
                  styles.viewStyleButtonText,
                  config.destinationViewStyle === 'tv' && styles.viewStyleButtonTextActive
                ]}>
                  TV/Screen
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.viewStyleButton,
                  config.destinationViewStyle === 'window' && styles.viewStyleButtonActive
                ]}
                onPress={() => onConfigChange({ destinationViewStyle: 'window' })}
              >
                <Ionicons 
                  name="airplane" 
                  size={24} 
                  color={config.destinationViewStyle === 'window' ? '#007AFF' : '#666'} 
                />
                <Text style={[
                  styles.viewStyleButtonText,
                  config.destinationViewStyle === 'window' && styles.viewStyleButtonTextActive
                ]}>
                  Plane Window
                </Text>
              </Pressable>
            </View>

            {config.alternativeLocations.length === 0 && (
              <View style={styles.warningBox}>
                <Ionicons name="warning" size={16} color="#FF9500" />
                <Text style={styles.warningText}>
                  Add an alternative location below to show a destination view
                </Text>
              </View>
            )}

            {renderPlacementSelector(
              config.destinationViewPlacement,
              (value) => onConfigChange({ destinationViewPlacement: value }),
              'Placement'
            )}
            {renderSizeSelector(config.destinationViewSize, (value) =>
              onConfigChange({ destinationViewSize: value })
            )}
          </View>
        )}
      </View>

      {/* Alternative Location */}
      <View style={styles.section}>
        <Pressable
          style={styles.sectionHeader}
          onPress={() => toggleSection('altLocation')}
        >
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="airplane" size={20} color="#007AFF" />
            <Text style={styles.sectionTitle}>Alternative Destination</Text>
          </View>
          <Ionicons
            name={expandedSection === 'altLocation' ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#999"
          />
        </Pressable>

        {expandedSection === 'altLocation' && (
          <View style={styles.sectionContent}>
            {/* Location Picker */}
            <Text style={styles.inputLabel}>Destination Location</Text>
            <LocationPicker
              locationName={altLocationInput || 'Select Alternative Location'}
              onLocationChange={handleAltLocationChange}
            />

            {/* Distance Input (optional) */}
            <Text style={styles.inputLabel}>Distance (optional)</Text>
            <TextInput
              style={styles.textInput}
              value={altLocationDistance}
              onChangeText={setAltLocationDistance}
              placeholder="e.g., 2 hours away, 150 miles"
              placeholderTextColor="#999"
            />

            {/* Weather Display */}
            {altLocationWeather && config.alternativeLocations.length > 0 && (
              <View style={styles.altWeatherContainer}>
                <Text style={styles.altWeatherTitle}>
                  {config.alternativeLocations[0].name} Weather
                </Text>
                <View style={styles.altWeatherInfo}>
                  <Text style={styles.altWeatherTemp}>
                    {Math.round(altLocationWeather.temperature)}°F
                  </Text>
                  <Text style={styles.altWeatherCondition}>
                    {altLocationWeather.condition}
                  </Text>
                </View>

                {/* Weather Bug Info */}
                <View style={styles.weatherBugNote}>
                  <Ionicons name="information-circle-outline" size={16} color="#666" />
                  <Text style={styles.weatherBugNoteText}>
                    A circular weather bug for {config.alternativeLocations[0].name} will be {config.destinationViewEnabled ? 'automatically ' : ''}included
                  </Text>
                </View>
              </View>
            )}

            {/* Weather Bug Controls */}
            {config.alternativeLocations.length > 0 && (
              <>
                <Text style={styles.sectionSubtitle}>Weather Bug Display</Text>
                
                {config.backgroundFocus === 'destination' && (
                  <View style={styles.contextNote}>
                    <Ionicons name="sunny" size={16} color="#FF9500" />
                    <Text style={styles.contextNoteText}>
                      Weather bug shows {config.alternativeLocations[0].name}'s current conditions
                    </Text>
                  </View>
                )}
                
                <View style={styles.toggleRow}>
                  <View style={styles.toggleLabel}>
                    <Text style={styles.inputLabel}>Show Weather Bug</Text>
                    {config.destinationViewEnabled && (
                      <Text style={styles.toggleHint}>
                        (Auto-enabled with destination view)
                      </Text>
                    )}
                  </View>
                  <Switch
                    value={config.altLocationsEnabled || config.destinationViewEnabled}
                    onValueChange={(value) => onConfigChange({ altLocationsEnabled: value })}
                    disabled={config.destinationViewEnabled}
                    trackColor={{ false: '#e0e0e0', true: '#007AFF' }}
                    thumbColor="#fff"
                  />
                </View>

                {(config.altLocationsEnabled || config.destinationViewEnabled) && (
                  <>
                    {renderPlacementSelector(
                      config.altLocationsPlacement,
                      (value) => onConfigChange({ altLocationsPlacement: value }),
                      'Weather Bug Placement'
                    )}
                    {renderSizeSelector(config.altLocationsSize, (value) =>
                      onConfigChange({ altLocationsSize: value })
                    )}
                  </>
                )}

                {/* Remove Button */}
                <Pressable
                  style={styles.removeAltLocationButton}
                  onPress={handleRemoveAltLocation}
                >
                  <Ionicons name="trash-outline" size={18} color="#FF3B30" />
                  <Text style={styles.removeAltLocationText}>Remove Destination</Text>
                </Pressable>
              </>
            )}
          </View>
        )}
      </View>

      {/* Optional Styling */}
      <View style={styles.section}>
        <Pressable
          style={styles.sectionHeader}
          onPress={() => toggleSection('styling')}
        >
          <View style={styles.sectionHeaderLeft}>
            <Ionicons name="color-palette" size={20} color="#007AFF" />
            <Text style={styles.sectionTitle}>Optional Styling</Text>
          </View>
          <Ionicons
            name={expandedSection === 'styling' ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#999"
          />
        </Pressable>

        {expandedSection === 'styling' && (
          <View style={styles.sectionContent}>
            <Text style={styles.inputLabel}>Mood/Theme</Text>
            <TextInput
              style={styles.textInput}
              value={config.mood}
              onChangeText={(text) => onConfigChange({ mood: text })}
              placeholder="e.g., energetic, calm, professional..."
              placeholderTextColor="#999"
            />

            <Text style={styles.inputLabel}>Color Scheme</Text>
            <TextInput
              style={styles.textInput}
              value={config.colorScheme}
              onChangeText={(text) => onConfigChange({ colorScheme: text })}
              placeholder="e.g., blue and orange, earth tones..."
              placeholderTextColor="#999"
            />
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginHorizontal: 16,
    marginBottom: 16,
    lineHeight: 20,
  },
  section: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    flex: 1,
  },
  sectionContent: {
    padding: 16,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gridOption: {
    flex: 1,
    minWidth: '30%',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    alignItems: 'center',
    gap: 4,
  },
  gridOptionSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#F0F7FF',
  },
  gridOptionText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  gridOptionTextSelected: {
    color: '#007AFF',
    fontWeight: '600',
  },
  placementSection: {
    marginTop: 12,
  },
  placementLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  placementGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  placementOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 8,
    paddingHorizontal: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  placementOptionSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#F0F7FF',
  },
  placementOptionText: {
    fontSize: 11,
    color: '#666',
  },
  placementOptionTextSelected: {
    color: '#007AFF',
    fontWeight: '600',
  },
  sizeSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  sizeLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  sizeOption: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  sizeOptionSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#007AFF',
  },
  sizeOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  sizeOptionTextSelected: {
    color: '#fff',
  },
  imageSourceButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  imageSourceButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#007AFF',
    backgroundColor: '#F0F7FF',
  },
  imageSourceButtonText: {
    fontSize: 13,
    color: '#007AFF',
    fontWeight: '600',
  },
  urlInputContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  urlInput: {
    flex: 1,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#000',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  urlLoadButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#F0F7FF',
    borderWidth: 1,
    borderColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  urlLoadButtonDisabled: {
    backgroundColor: '#f5f5f5',
    borderColor: '#e0e0e0',
  },
  currentImageContainer: {
    backgroundColor: '#f9f9f9',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  currentImageLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  sponsorImagePreview: {
    width: '100%',
    height: 150,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginBottom: 8,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sponsorPreviewImage: {
    width: '100%',
    height: '100%',
  },
  imagePathText: {
    fontSize: 11,
    color: '#999',
    marginBottom: 8,
  },
  clearImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  clearImageButtonText: {
    fontSize: 13,
    color: '#FF3B30',
    fontWeight: '600',
  },
  textInput: {
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#000',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginTop: 8,
    marginBottom: 8,
  },
  generateCtaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#007AFF',
    marginBottom: 12,
  },
  generateCtaButtonDisabled: {
    backgroundColor: '#ccc',
  },
  generateCtaButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  hintText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 12,
    lineHeight: 16,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 12,
  },
  altWeatherContainer: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 16,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  altWeatherTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  altWeatherInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  altWeatherTemp: {
    fontSize: 24,
    fontWeight: '700',
    color: '#007AFF',
  },
  altWeatherCondition: {
    fontSize: 14,
    color: '#666',
  },
  weatherBugNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    backgroundColor: '#F0F8FF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginTop: 12,
  },
  weatherBugNoteText: {
    flex: 1,
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
  removeAltLocationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FF3B30',
    backgroundColor: '#FFF5F5',
    marginTop: 12,
  },
  removeAltLocationText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF3B30',
  },
  viewStyleSelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  viewStyleButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  viewStyleButtonActive: {
    borderColor: '#007AFF',
    backgroundColor: '#F0F8FF',
  },
  viewStyleButtonText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    fontWeight: '500',
  },
  viewStyleButtonTextActive: {
    color: '#007AFF',
    fontWeight: '600',
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: '#FFF9E6',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FFE5B4',
    marginBottom: 16,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    color: '#996700',
    lineHeight: 18,
  },
  focusSelector: {
    gap: 12,
  },
  focusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    backgroundColor: '#fff',
    gap: 12,
  },
  focusOptionActive: {
    borderColor: '#007AFF',
    backgroundColor: '#F0F8FF',
  },
  focusOptionText: {
    flex: 1,
  },
  focusOptionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  focusOptionTitleActive: {
    color: '#007AFF',
  },
  focusOptionSubtext: {
    fontSize: 13,
    color: '#666',
  },
  timeSelector: {
    flexDirection: 'row',
    gap: 12,
  },
  timeOption: {
    flex: 1,
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    backgroundColor: '#fff',
    gap: 6,
  },
  timeOptionActive: {
    borderColor: '#007AFF',
    backgroundColor: '#F0F8FF',
  },
  timeOptionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  timeOptionTitleActive: {
    color: '#007AFF',
  },
  timeOptionSubtext: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
  },
  sectionSubtitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    marginTop: 16,
    marginBottom: 12,
  },
  toggleLabel: {
    flex: 1,
  },
  toggleHint: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  contextNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    backgroundColor: '#FFF9E6',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FFE5B4',
    marginBottom: 12,
  },
  contextNoteText: {
    flex: 1,
    fontSize: 13,
    color: '#996700',
    lineHeight: 18,
  },
});

