import { ImageGenerationResult } from '@/services/geminiImageService';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

interface WeatherSceneImageProps {
  imageData: ImageGenerationResult | null;
  isLoading?: boolean;
  showPrompt?: boolean;
  children?: ReactNode;
}

/**
 * WeatherSceneImage Component
 * Displays an AI-generated weather scene image with loading state
 * Can overlay children content on top of the image with a gradient for readability
 */
export function WeatherSceneImage({ imageData, isLoading = false, showPrompt = false, children }: WeatherSceneImageProps) {
  const [imageLoading, setImageLoading] = useState(true);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Generating weather scene...</Text>
          <Text style={styles.loadingSubtext}>Using AI to create a beautiful image</Text>
        </View>
      </View>
    );
  }

  if (!imageData) {
    return null;
  }

  const imageUri = `data:${imageData.mimeType};base64,${imageData.imageData}`;

  return (
    <View style={styles.container}>
      <View style={styles.imageWrapper}>
        {imageLoading && (
          <View style={styles.imageLoadingOverlay}>
            <ActivityIndicator size="large" color="#fff" />
          </View>
        )}
        <Image
          source={{ uri: imageUri }}
          style={styles.image}
          contentFit="cover"
          onLoadStart={() => setImageLoading(true)}
          onLoadEnd={() => setImageLoading(false)}
        />

        {/* Gradient overlay for text readability */}
        {children && (
          <>
            <LinearGradient
              colors={['transparent', 'rgba(0, 0, 0, 0.3)', 'rgba(0, 0, 0, 0.7)']}
              style={styles.gradientOverlay}
            />
            <View style={styles.overlayContent}>
              {children}
            </View>
          </>
        )}
      </View>
      {showPrompt && imageData.prompt && (
        <View style={styles.promptContainer}>
          <Text style={styles.promptLabel}>AI Prompt:</Text>
          <Text style={styles.promptText} numberOfLines={3}>
            {imageData.prompt}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: 16,
  },
  loadingContainer: {
    height: 600,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    textAlign: 'center',
  },
  loadingSubtext: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  imageWrapper: {
    width: '100%',
    height: 600,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000',
    position: 'relative',
  },
  imageLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  gradientOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '60%',
    zIndex: 2,
  },
  overlayContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    zIndex: 3,
  },
  promptContainer: {
    marginTop: 12,
    padding: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
  },
  promptLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 4,
  },
  promptText: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 18,
  },
});

