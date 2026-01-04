/**
 * AssetTypeIndicator Component
 * 
 * Shows which asset type is currently selected in the carousel.
 * Displays dots and labels for each asset type.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';

export type AssetType = 'scene' | 'summary' | 'infographic' | 'video' | 'sponsored';

export const ASSET_TYPES: Array<{
  id: AssetType;
  name: string;
  emoji: string;
}> = [
  { id: 'scene', name: 'Weather Scene', emoji: '🎨' },
  { id: 'summary', name: 'Summary', emoji: '📝' },
  { id: 'infographic', name: 'Infographic', emoji: '📊' },
  { id: 'video', name: 'Video Forecast', emoji: '🎬' },
  { id: 'sponsored', name: 'Sponsored Asset', emoji: '🏢' },
];

interface AssetTypeIndicatorProps {
  currentType: AssetType;
  onTypeChange?: (type: AssetType) => void;
}

export function AssetTypeIndicator({ currentType, onTypeChange }: AssetTypeIndicatorProps) {
  return (
    <View style={styles.container}>
      <View style={styles.labelsContainer}>
        {ASSET_TYPES.map((type) => (
          <Pressable
            key={type.id}
            style={styles.labelButton}
            onPress={() => onTypeChange?.(type.id)}
          >
            <Text
              style={[
                styles.label,
                currentType === type.id && styles.labelActive,
              ]}
            >
              {type.emoji} {type.name}
            </Text>
          </Pressable>
        ))}
      </View>
      
      <View style={styles.dotsContainer}>
        {ASSET_TYPES.map((type) => (
          <Pressable
            key={type.id}
            style={[
              styles.dot,
              currentType === type.id && styles.dotActive,
            ]}
            onPress={() => onTypeChange?.(type.id)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  labelsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginBottom: 8,
  },
  labelButton: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  label: {
    fontSize: 13,
    color: '#888',
    fontWeight: '500',
  },
  labelActive: {
    color: '#007AFF',
    fontWeight: '600',
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#d0d0d0',
  },
  dotActive: {
    backgroundColor: '#007AFF',
    width: 24,
    borderRadius: 4,
  },
});

