/**
 * InfographicStyleSelector
 * A horizontal scrollable selector for choosing infographic styles
 */

import { 
  getStyleOptions, 
  infographicStyles, 
  InfographicStyleName 
} from '@/constants/infographicStyles';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { 
  Pressable, 
  ScrollView, 
  StyleSheet, 
  Text, 
  View 
} from 'react-native';

interface InfographicStyleSelectorProps {
  selectedStyle: InfographicStyleName;
  onSelectStyle: (styleName: InfographicStyleName) => void;
}

/**
 * Style selector component
 * Shows preview swatches of each available style
 */
export function InfographicStyleSelector({
  selectedStyle,
  onSelectStyle,
}: InfographicStyleSelectorProps) {
  const styleOptions = getStyleOptions();

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Style</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {styleOptions.map((option) => {
          const style = infographicStyles[option.name];
          const isSelected = selectedStyle === option.name;

          return (
            <Pressable
              key={option.name}
              onPress={() => onSelectStyle(option.name)}
              style={[
                styles.styleCard,
                isSelected && styles.selectedCard,
              ]}
            >
              {/* Style preview swatch */}
              <LinearGradient
                colors={style.backgroundGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.swatch}
              >
                {/* Mini preview elements */}
                <View 
                  style={[
                    styles.previewCard, 
                    { 
                      backgroundColor: style.colors.cardBackground,
                      borderRadius: style.cards.borderRadius / 4,
                    }
                  ]} 
                />
                <View 
                  style={[
                    styles.previewCard, 
                    { 
                      backgroundColor: style.colors.cardBackground,
                      borderRadius: style.cards.borderRadius / 4,
                      width: '80%',
                    }
                  ]} 
                />
              </LinearGradient>
              
              {/* Style name */}
              <Text 
                style={[
                  styles.styleName,
                  isSelected && styles.selectedText,
                ]}
              >
                {option.displayName}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  styleCard: {
    alignItems: 'center',
    opacity: 0.7,
  },
  selectedCard: {
    opacity: 1,
  },
  swatch: {
    width: 70,
    height: 100,
    borderRadius: 12,
    padding: 8,
    justifyContent: 'center',
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  previewCard: {
    width: '100%',
    height: 12,
  },
  styleName: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
  },
  selectedText: {
    color: '#007AFF',
    fontWeight: '600',
  },
});

export default InfographicStyleSelector;

