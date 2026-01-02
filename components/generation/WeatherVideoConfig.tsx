/**
 * WeatherVideoConfig Component
 * 
 * Configuration options for generating weather forecast videos with HeyGen avatars.
 * Includes tone, focus, avatar selection, and script editing.
 */

import { Ionicons } from '@expo/vector-icons';
import { useState, useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { 
  VideoTone, 
  VideoFocus, 
  AvatarGender,
  AspectRatio,
  heygenVideoService,
  HeyGenAvatar,
} from '@/services/heygenVideoService';

// Tone options
const TONE_OPTIONS: Array<{
  id: VideoTone;
  name: string;
  icon: string;
  description: string;
}> = [
  { 
    id: 'professional', 
    name: 'Professional', 
    icon: '🎩',
    description: 'Authoritative meteorologist'
  },
  { 
    id: 'playful', 
    name: 'Playful', 
    icon: '🎉',
    description: 'Fun and enthusiastic'
  },
  { 
    id: 'weather-nerd', 
    name: 'Weather Nerd', 
    icon: '🤓',
    description: 'Technical and passionate'
  },
  { 
    id: 'casual', 
    name: 'Casual', 
    icon: '😊',
    description: 'Friendly neighbor vibe'
  },
];

// Focus options
const FOCUS_OPTIONS: Array<{
  id: VideoFocus;
  name: string;
  icon: string;
  description: string;
}> = [
  { 
    id: 'current', 
    name: 'Current', 
    icon: '🌤️',
    description: 'Right now conditions'
  },
  { 
    id: 'next-hours', 
    name: 'Next Hours', 
    icon: '⏰',
    description: 'What\'s coming up'
  },
  { 
    id: 'week-ahead', 
    name: 'Week Ahead', 
    icon: '📅',
    description: 'Full week overview'
  },
  { 
    id: 'full-forecast', 
    name: 'Complete', 
    icon: '🌈',
    description: 'Comprehensive forecast'
  },
];

// Avatar options
const AVATAR_OPTIONS: Array<{
  id: AvatarGender;
  name: string;
  icon: string;
  description: string;
}> = [
  { 
    id: 'woman', 
    name: 'Weather Woman', 
    icon: '👩‍💼',
    description: 'Professional female forecaster'
  },
  { 
    id: 'man', 
    name: 'Weather Man', 
    icon: '👨‍💼',
    description: 'Professional male forecaster'
  },
];

export interface WeatherVideoConfigState {
  tone: VideoTone;
  focus: VideoFocus;
  avatar: AvatarGender;
  avatarId: string | null; // Selected avatar ID from HeyGen
  avatarName: string;
  avatarVoiceId: string | null; // Voice ID associated with the avatar
  aspectRatio: AspectRatio;
  isTalkingPhoto: boolean; // Whether the selected avatar is a talking photo
  includeWeatherScene: boolean;
  currentScript: string | null; // Scene 1: Intro + current conditions
  upNextScript: string | null; // Scene 2: Next 1-2 days forecast
  weekAheadScript: string | null; // Scene 3: Full week ahead with sign-off
  scriptIsEdited: boolean;
}

interface WeatherVideoConfigProps {
  config: WeatherVideoConfigState;
  onConfigChange: (updates: Partial<WeatherVideoConfigState>) => void;
  generatedAssets?: {
    hasWeatherScene: boolean;
  };
}

export function WeatherVideoConfig({
  config,
  onConfigChange,
  generatedAssets = { hasWeatherScene: false, hasInfographic: false },
}: WeatherVideoConfigProps) {
  // Avatar fetching state
  const [availableAvatars, setAvailableAvatars] = useState<HeyGenAvatar[]>([]);
  const [isLoadingAvatars, setIsLoadingAvatars] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  // Fetch avatars function (can be called with forceRefresh)
  const fetchAvatars = async (forceRefresh: boolean = false) => {
    if (!heygenVideoService.isReady()) {
      setAvatarError('HeyGen API not configured');
      return;
    }

    setIsLoadingAvatars(true);
    setAvatarError(null);

    try {
      // Fetch all available avatars
      const avatars = await heygenVideoService.fetchAllAvailableAvatars(forceRefresh);
      setAvailableAvatars(avatars);
    } catch (error) {
      console.error('Failed to fetch avatars:', error);
      setAvatarError('Failed to load avatars. Using default selection.');
    } finally {
      setIsLoadingAvatars(false);
    }
  };

  // Handle refresh button
  const handleRefreshAvatars = () => {
    fetchAvatars(true); // Force refresh from API
  };

  // Fetch available avatars on mount (use cache)
  useEffect(() => {
    fetchAvatars(false); // Use cache on initial load
  }, []);

  // Handle avatar selection
  const handleSelectAvatar = (avatar: HeyGenAvatar) => {
    onConfigChange({ 
      avatarId: avatar.id,
      avatar: avatar.gender === 'female' ? 'woman' : 'man',
      avatarName: avatar.name, // Use avatar's actual name from API
      avatarVoiceId: avatar.default_voice_id || null,
      isTalkingPhoto: avatar.is_talking_photo || false,
    });
  };

  // Get filtered avatars by gender
  const getFilteredAvatars = (gender: 'female' | 'male') => {
    return availableAvatars.filter(avatar => 
      avatar.gender?.toLowerCase() === gender.toLowerCase()
    );
  };

  // Get currently selected avatar
  const selectedAvatar = availableAvatars.find(avatar => avatar.id === config.avatarId);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Avatar Selection */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Select Avatar</Text>
            <Text style={styles.sectionNote}>
              The avatar will introduce themselves in the video
            </Text>
          </View>
          <Pressable 
            style={styles.refreshButton}
            onPress={handleRefreshAvatars}
            disabled={isLoadingAvatars}
          >
            <Ionicons 
              name="refresh" 
              size={20} 
              color={isLoadingAvatars ? '#999' : '#007AFF'} 
            />
          </Pressable>
        </View>

        {/* Gender Filter */}
        <View style={styles.genderFilterContainer}>
          <Pressable
            style={[
              styles.genderFilterButton,
              config.avatar === 'woman' && styles.genderFilterButtonActive,
            ]}
            onPress={() => onConfigChange({ avatar: 'woman', avatarId: null })}
          >
            <Text style={[
              styles.genderFilterText,
              config.avatar === 'woman' && styles.genderFilterTextActive,
            ]}>
              👩 Female Avatars
            </Text>
          </Pressable>
          <Pressable
            style={[
              styles.genderFilterButton,
              config.avatar === 'man' && styles.genderFilterButtonActive,
            ]}
            onPress={() => onConfigChange({ avatar: 'man', avatarId: null })}
          >
            <Text style={[
              styles.genderFilterText,
              config.avatar === 'man' && styles.genderFilterTextActive,
            ]}>
              👨 Male Avatars
            </Text>
          </Pressable>
        </View>

        {/* Avatar Grid */}
        {isLoadingAvatars ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>Loading avatars...</Text>
          </View>
        ) : avatarError ? (
          <View style={styles.errorContainer}>
            <Ionicons name="warning-outline" size={24} color="#FF3B30" />
            <Text style={styles.errorText}>{avatarError}</Text>
          </View>
        ) : (
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.avatarScrollContainer}
          >
            {getFilteredAvatars(config.avatar === 'woman' ? 'female' : 'male').map((avatar, index) => (
              <Pressable
                key={`${avatar.id}-${index}`}
                style={[
                  styles.avatarPreviewCard,
                  config.avatarId === avatar.id && styles.avatarPreviewCardActive,
                ]}
                onPress={() => handleSelectAvatar(avatar)}
              >
                <Image
                  source={{ uri: avatar.image_url }}
                  style={styles.avatarPreviewImage}
                  resizeMode="cover"
                />
                <View style={styles.avatarPreviewInfo}>
                  <Text style={styles.avatarPreviewName} numberOfLines={1}>
                    {avatar.name}
                  </Text>
                </View>
                {config.avatarId === avatar.id && (
                  <View style={styles.avatarSelectedBadge}>
                    <Ionicons name="checkmark-circle" size={24} color="#007AFF" />
                  </View>
                )}
              </Pressable>
            ))}
          </ScrollView>
        )}

        {/* Avatar Name Input */}
        <View style={styles.inputRow}>
          <Text style={styles.optionLabel}>Avatar Name (Optional)</Text>
          <TextInput
            style={styles.textInput}
            placeholder={selectedAvatar?.name || `e.g., ${config.avatar === 'woman' ? 'Sarah, Jessica, Emma' : 'John, Mike, David'}`}
            placeholderTextColor="#999"
            value={config.avatarName}
            onChangeText={(value) => onConfigChange({ avatarName: value })}
          />
          <Text style={styles.inputHint}>
            {selectedAvatar 
              ? `Using "${config.avatarName?.trim() || selectedAvatar.name}" in the video intro`
              : 'Select an avatar to see their name'}
          </Text>
        </View>
      </View>

      {/* Aspect Ratio Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Aspect Ratio</Text>
        <View style={styles.aspectRatioContainer}>
          <Pressable
            style={[
              styles.aspectRatioButton,
              config.aspectRatio === '9:16' && styles.aspectRatioButtonActive,
            ]}
            onPress={() => onConfigChange({ aspectRatio: '9:16' })}
          >
            <View style={[styles.aspectRatioPreview, styles.aspectRatioPreview916]} />
            <Text style={[
              styles.aspectRatioText,
              config.aspectRatio === '9:16' && styles.aspectRatioTextActive,
            ]}>
              9:16
            </Text>
            <Text style={styles.aspectRatioLabel}>
              Portrait / Vertical
            </Text>
            <Text style={styles.aspectRatioDimensions}>
              270 × 480
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.aspectRatioButton,
              config.aspectRatio === '16:9' && styles.aspectRatioButtonActive,
            ]}
            onPress={() => onConfigChange({ aspectRatio: '16:9' })}
          >
            <View style={[styles.aspectRatioPreview, styles.aspectRatioPreview169]} />
            <Text style={[
              styles.aspectRatioText,
              config.aspectRatio === '16:9' && styles.aspectRatioTextActive,
            ]}>
              16:9
            </Text>
            <Text style={styles.aspectRatioLabel}>
              Landscape / Widescreen
            </Text>
            <Text style={styles.aspectRatioDimensions}>
              854 × 480
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Tone Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Tone</Text>
        <View style={styles.optionsGrid}>
          {TONE_OPTIONS.map((tone) => (
            <Pressable
              key={tone.id}
              style={[
                styles.optionCard,
                config.tone === tone.id && styles.optionCardActive,
              ]}
              onPress={() => onConfigChange({ tone: tone.id })}
            >
              <Text style={styles.optionIcon}>{tone.icon}</Text>
              <Text style={[
                styles.optionName,
                config.tone === tone.id && styles.optionNameActive,
              ]}>
                {tone.name}
              </Text>
              <Text style={[
                styles.optionDescription,
                config.tone === tone.id && styles.optionDescriptionActive,
              ]}>
                {tone.description}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Focus Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Focus</Text>
        <View style={styles.optionsGrid}>
          {FOCUS_OPTIONS.map((focus) => (
            <Pressable
              key={focus.id}
              style={[
                styles.optionCard,
                config.focus === focus.id && styles.optionCardActive,
              ]}
              onPress={() => onConfigChange({ focus: focus.id })}
            >
              <Text style={styles.optionIcon}>{focus.icon}</Text>
              <Text style={[
                styles.optionName,
                config.focus === focus.id && styles.optionNameActive,
              ]}>
                {focus.name}
              </Text>
              <Text style={[
                styles.optionDescription,
                config.focus === focus.id && styles.optionDescriptionActive,
              ]}>
                {focus.description}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Include Generated Assets */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Include Generated Assets</Text>
        <Text style={styles.sectionNote}>
          Reference other generated assets in the video (if available)
        </Text>
        
        <View style={styles.toggleRow}>
          <View style={styles.toggleContent}>
            <Text style={styles.toggleLabel}>Weather Scene Image</Text>
            {!generatedAssets.hasWeatherScene && (
              <Text style={styles.toggleHint}>Generate a scene first</Text>
            )}
          </View>
          <Switch
            value={config.includeWeatherScene}
            onValueChange={(value) => onConfigChange({ includeWeatherScene: value })}
            trackColor={{ false: '#e0e0e0', true: '#007AFF' }}
            thumbColor="#fff"
            disabled={!generatedAssets.hasWeatherScene}
          />
        </View>

      </View>

      {/* Instructions */}
      <View style={styles.section}>
        <View style={styles.instructionBox}>
          <Ionicons name="information-circle" size={20} color="#007AFF" />
          <Text style={styles.instructionText}>
            First, generate a script based on your settings. The script will start with "{config.avatarName?.trim() || selectedAvatar?.name || (config.avatar === 'woman' ? 'Weather Woman' : 'Weather Man')}" introducing themselves. You can then edit the script before creating the video.
          </Text>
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
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  refreshButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F0F0F0',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  sectionNote: {
    fontSize: 12,
    color: '#888',
    marginBottom: 12,
    marginTop: -6,
  },
  avatarContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  avatarCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e0e0e0',
    position: 'relative',
  },
  avatarCardActive: {
    borderColor: '#007AFF',
    backgroundColor: '#f0f7ff',
  },
  avatarIcon: {
    fontSize: 36,
    marginBottom: 8,
  },
  avatarName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  avatarNameActive: {
    color: '#007AFF',
  },
  avatarDescription: {
    fontSize: 11,
    color: '#888',
    textAlign: 'center',
    marginTop: 4,
  },
  avatarDescriptionActive: {
    color: '#0062cc',
  },
  selectedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  optionCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e0e0e0',
  },
  optionCardActive: {
    borderColor: '#007AFF',
    backgroundColor: '#f0f7ff',
  },
  optionIcon: {
    fontSize: 28,
    marginBottom: 6,
  },
  optionName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  optionNameActive: {
    color: '#007AFF',
  },
  optionDescription: {
    fontSize: 10,
    color: '#888',
    textAlign: 'center',
    marginTop: 2,
  },
  optionDescriptionActive: {
    color: '#0062cc',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  toggleContent: {
    flex: 1,
  },
  toggleLabel: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  toggleHint: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },
  instructionBox: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#f0f7ff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#d0e7ff',
  },
  instructionText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    color: '#0062cc',
  },
  inputHint: {
    fontSize: 11,
    color: '#888',
    marginTop: 4,
    fontStyle: 'italic',
  },
  genderFilterContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  genderFilterButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
  },
  genderFilterButtonActive: {
    backgroundColor: '#f0f7ff',
    borderColor: '#007AFF',
  },
  genderFilterText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  genderFilterTextActive: {
    color: '#007AFF',
    fontWeight: '600',
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#888',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    backgroundColor: '#fff0f0',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ffcccc',
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#FF3B30',
  },
  avatarScrollContainer: {
    paddingVertical: 8,
    gap: 12,
  },
  avatarPreviewCard: {
    width: 120,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#e0e0e0',
    overflow: 'hidden',
  },
  avatarPreviewCardActive: {
    borderColor: '#007AFF',
    borderWidth: 3,
  },
  avatarPreviewImage: {
    width: '100%',
    height: 120,
    backgroundColor: '#f0f0f0',
  },
  avatarPreviewInfo: {
    padding: 8,
  },
  avatarPreviewName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  avatarSelectedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  aspectRatioContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  aspectRatioButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#e0e0e0',
    alignItems: 'center',
  },
  aspectRatioButtonActive: {
    borderColor: '#007AFF',
    backgroundColor: '#f0f7ff',
  },
  aspectRatioPreview: {
    backgroundColor: '#007AFF',
    marginBottom: 12,
    borderRadius: 4,
  },
  aspectRatioPreview916: {
    width: 36,
    height: 64,
  },
  aspectRatioPreview169: {
    width: 64,
    height: 36,
  },
  aspectRatioText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  aspectRatioTextActive: {
    color: '#007AFF',
  },
  aspectRatioLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  aspectRatioDimensions: {
    fontSize: 11,
    color: '#999',
  },
});

