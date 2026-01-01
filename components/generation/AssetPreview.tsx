/**
 * AssetPreview Component
 * 
 * Displays the generated asset (image or text).
 * Shows a placeholder when no asset is generated.
 * Tapping on content opens full-screen modal with share button.
 */

import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import { useState, useCallback, useRef } from 'react';
import {
  ActionSheetIOS,
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AssetType } from './AssetTypeIndicator';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const PREVIEW_WIDTH = SCREEN_WIDTH - 40;
const PREVIEW_HEIGHT_IMAGE = (PREVIEW_WIDTH * 16) / 9; // 9:16 aspect ratio
const PREVIEW_HEIGHT_TEXT = 200;

interface AssetPreviewProps {
  assetType: AssetType;
  imageData?: {
    imageData: string;
    mimeType: string;
  } | null;
  textContent?: string | null;
  isLoading?: boolean;
  locationName?: string;
}

export function AssetPreview({
  assetType,
  imageData,
  textContent,
  isLoading = false,
  locationName,
}: AssetPreviewProps) {
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  // Determine preview height based on asset type
  const previewHeight = assetType === 'summary' ? PREVIEW_HEIGHT_TEXT : PREVIEW_HEIGHT_IMAGE;

  // Check if there's content to show
  const hasContent = (assetType === 'scene' || assetType === 'infographic') 
    ? !!imageData 
    : !!textContent;

  // Open full screen with animation
  const openFullScreen = useCallback(() => {
    if (!hasContent) return;
    
    setIsFullScreen(true);
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 50,
        friction: 7,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [hasContent, scaleAnim, opacityAnim]);

  // Close full screen with animation
  const closeFullScreen = useCallback(() => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsFullScreen(false);
    });
  }, [scaleAnim, opacityAnim]);

  // Handle share
  const handleShare = useCallback(async () => {
    if (isSharing) return;
    setIsSharing(true);

    try {
      if (assetType === 'summary' && textContent) {
        // Share text
        await Share.share({
          message: textContent,
          title: 'Weather Summary',
        });
      } else if (imageData) {
        // Share image
        const extension = imageData.mimeType === 'image/jpeg' ? 'jpg' : 'png';
        const filename = `weather-${assetType}-${Date.now()}.${extension}`;
        const fileUri = `${FileSystem.documentDirectory}${filename}`;
        
        await FileSystem.writeAsStringAsync(fileUri, imageData.imageData, {
          encoding: FileSystem.EncodingType.Base64,
        });

        if (Platform.OS === 'ios') {
          ActionSheetIOS.showShareActionSheetWithOptions(
            {
              url: fileUri,
              message: `Weather ${assetType} for ${locationName || 'your location'}`,
            },
            (error) => console.error('Share failed:', error),
            (success, method) => {
              if (success) console.log('Shared via:', method);
            }
          );
        } else {
          await Share.share({
            url: fileUri,
            title: `Weather ${assetType}`,
            message: `Weather ${assetType} for ${locationName || 'your location'}`,
          });
        }
      }
    } catch (error) {
      console.error('Share error:', error);
    } finally {
      setIsSharing(false);
    }
  }, [assetType, textContent, imageData, locationName, isSharing]);

  // Placeholder content
  const renderPlaceholder = () => {
    const placeholderConfig = {
      scene: {
        icon: 'image-outline' as const,
        title: 'Weather Scene',
        subtitle: 'Generate a beautiful weather illustration',
      },
      summary: {
        icon: 'document-text-outline' as const,
        title: 'Weather Summary',
        subtitle: 'Generate a text summary of the forecast',
      },
      infographic: {
        icon: 'bar-chart-outline' as const,
        title: 'Weather Infographic',
        subtitle: 'Generate a shareable infographic',
      },
    };

    const config = placeholderConfig[assetType];

    return (
      <View style={styles.placeholderContainer}>
        <Ionicons name={config.icon} size={48} color="#ccc" />
        <Text style={styles.placeholderTitle}>{config.title}</Text>
        <Text style={styles.placeholderSubtitle}>{config.subtitle}</Text>
        {locationName && (
          <Text style={styles.placeholderLocation}>📍 {locationName}</Text>
        )}
      </View>
    );
  };

  // Render full screen modal content
  const renderFullScreenContent = () => {
    const animatedStyle = {
      opacity: opacityAnim,
      transform: [
        {
          scale: scaleAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [0.8, 1],
          }),
        },
      ],
    };

    if ((assetType === 'scene' || assetType === 'infographic') && imageData) {
      return (
        <Animated.View style={[styles.fullScreenContent, animatedStyle]}>
          <Image
            source={{ uri: `data:${imageData.mimeType};base64,${imageData.imageData}` }}
            style={styles.fullScreenImage}
            resizeMode="contain"
          />
        </Animated.View>
      );
    }

    if (assetType === 'summary' && textContent) {
      return (
        <Animated.View style={[styles.fullScreenTextContainer, animatedStyle]}>
          <ScrollView 
            style={styles.fullScreenTextScroll}
            contentContainerStyle={styles.fullScreenTextContent}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.fullScreenText}>{textContent}</Text>
          </ScrollView>
        </Animated.View>
      );
    }

    return null;
  };

  // Loading state
  if (isLoading) {
    return (
      <View style={[styles.container, { height: previewHeight }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Generating...</Text>
        </View>
      </View>
    );
  }

  // Image preview (scene or infographic)
  if ((assetType === 'scene' || assetType === 'infographic') && imageData) {
    return (
      <>
        <Pressable 
          style={[styles.container, { height: previewHeight }]}
          onPress={openFullScreen}
        >
          <Image
            source={{ uri: `data:${imageData.mimeType};base64,${imageData.imageData}` }}
            style={styles.image}
            resizeMode="contain"
          />
          {/* Tap hint overlay */}
          <View style={styles.tapHint}>
            <Ionicons name="expand-outline" size={16} color="#fff" />
          </View>
        </Pressable>

        {/* Full screen modal */}
        <Modal
          visible={isFullScreen}
          transparent
          animationType="none"
          statusBarTranslucent
          onRequestClose={closeFullScreen}
        >
          <Pressable style={styles.fullScreenOverlay} onPress={closeFullScreen}>
            {/* Share button at top */}
            <View style={styles.fullScreenHeader}>
              <Pressable 
                style={styles.fullScreenShareButton}
                onPress={handleShare}
                disabled={isSharing}
              >
                {isSharing ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="share-outline" size={20} color="#fff" />
                    <Text style={styles.fullScreenShareText}>Share</Text>
                  </>
                )}
              </Pressable>
              <Pressable style={styles.fullScreenCloseButton} onPress={closeFullScreen}>
                <Ionicons name="close" size={24} color="#fff" />
              </Pressable>
            </View>
            
            {renderFullScreenContent()}
            
            {/* Tap to close hint */}
            <Text style={styles.tapToCloseHint}>Tap anywhere to close</Text>
          </Pressable>
        </Modal>
      </>
    );
  }

  // Text preview (summary)
  if (assetType === 'summary' && textContent) {
    return (
      <>
        <Pressable 
          style={[styles.container, styles.textContainer, { minHeight: previewHeight }]}
          onPress={openFullScreen}
        >
          <Text style={styles.summaryText}>{textContent}</Text>
          {/* Tap hint overlay */}
          <View style={styles.tapHintText}>
            <Ionicons name="expand-outline" size={14} color="#007AFF" />
            <Text style={styles.tapHintLabel}>Tap to expand</Text>
          </View>
        </Pressable>

        {/* Full screen modal */}
        <Modal
          visible={isFullScreen}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={closeFullScreen}
        >
          <View style={styles.fullScreenOverlay}>
            {/* Share button at top */}
            <View style={styles.fullScreenHeader}>
              <Pressable 
                style={styles.fullScreenShareButton}
                onPress={(e) => {
                  e.stopPropagation();
                  handleShare();
                }}
                disabled={isSharing}
              >
                {isSharing ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="share-outline" size={20} color="#fff" />
                    <Text style={styles.fullScreenShareText}>Share</Text>
                  </>
                )}
              </Pressable>
              <Pressable 
                style={styles.fullScreenCloseButton} 
                onPress={closeFullScreen}
              >
                <Ionicons name="close" size={24} color="#fff" />
              </Pressable>
            </View>
            
            {/* Text content - not pressable to allow scrolling */}
            <View style={styles.fullScreenTextContainer}>
              <ScrollView 
                style={styles.fullScreenTextScroll}
                contentContainerStyle={styles.fullScreenTextContent}
                showsVerticalScrollIndicator={true}
              >
                <Text style={styles.fullScreenText}>{textContent}</Text>
              </ScrollView>
            </View>
            
            {/* Tap to close hint */}
            <Pressable style={styles.tapToCloseArea} onPress={closeFullScreen}>
              <Text style={styles.tapToCloseHint}>Tap here to close</Text>
            </Pressable>
          </View>
        </Modal>
      </>
    );
  }

  // Placeholder
  return (
    <View style={[styles.container, { height: previewHeight }]}>
      {renderPlaceholder()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: PREVIEW_WIDTH,
    alignSelf: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 20,
    overflow: 'hidden',
    marginVertical: 16,
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  placeholderTitle: {
    marginTop: 12,
    fontSize: 18,
    fontWeight: '600',
    color: '#888',
  },
  placeholderSubtitle: {
    marginTop: 4,
    fontSize: 14,
    color: '#aaa',
    textAlign: 'center',
  },
  placeholderLocation: {
    marginTop: 12,
    fontSize: 13,
    color: '#888',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  textContainer: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    padding: 20,
  },
  summaryText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#333',
  },
  tapHint: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 16,
    padding: 8,
  },
  tapHintText: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    gap: 4,
  },
  tapHintLabel: {
    fontSize: 12,
    color: '#007AFF',
  },
  // Full screen modal styles
  fullScreenOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenHeader: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 10,
  },
  fullScreenShareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
  },
  fullScreenShareText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  fullScreenCloseButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    padding: 10,
    borderRadius: 20,
  },
  fullScreenContent: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.75,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenImage: {
    width: '100%',
    height: '100%',
  },
  fullScreenTextContainer: {
    width: SCREEN_WIDTH - 40,
    maxHeight: SCREEN_HEIGHT * 0.7,
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden',
  },
  fullScreenTextScroll: {
    flex: 1,
  },
  fullScreenTextContent: {
    padding: 24,
  },
  fullScreenText: {
    fontSize: 18,
    lineHeight: 28,
    color: '#333',
  },
  tapToCloseHint: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
  },
  tapToCloseArea: {
    position: 'absolute',
    bottom: 30,
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
  },
});
