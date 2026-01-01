/**
 * WeatherSummaryConfig Component
 * 
 * Configuration options for generating weather summary text.
 * Allows selection of summary style.
 */

import { SummaryStyle, SUMMARY_STYLE_NAMES } from '@/services/weatherSummaryService';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

// Summary styles available
const SUMMARY_STYLES: SummaryStyle[] = [
  'brief', 'detailed', 'casual', 'professional', 'fun'
];

interface WeatherSummaryConfigProps {
  summaryStyle: SummaryStyle;
  onSummaryStyleChange: (style: SummaryStyle) => void;
}

export function WeatherSummaryConfig({
  summaryStyle,
  onSummaryStyleChange,
}: WeatherSummaryConfigProps) {
  return (
    <View style={styles.container}>
      {/* Summary Style Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Summary Style</Text>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.optionsRow}
        >
          {SUMMARY_STYLES.map((style) => (
            <Pressable
              key={style}
              style={[
                styles.optionButton,
                summaryStyle === style && styles.optionButtonActive,
              ]}
              onPress={() => onSummaryStyleChange(style)}
            >
              <Text
                style={[
                  styles.optionText,
                  summaryStyle === style && styles.optionTextActive,
                ]}
              >
                {SUMMARY_STYLE_NAMES[style]}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Info text */}
      <View style={styles.infoContainer}>
        <Text style={styles.infoText}>
          {summaryStyle === 'brief' && 'Short and to the point - perfect for quick sharing.'}
          {summaryStyle === 'detailed' && 'Comprehensive summary with all the weather details.'}
          {summaryStyle === 'casual' && 'Friendly, conversational tone like texting a friend.'}
          {summaryStyle === 'professional' && 'Formal news-style summary for professional use.'}
          {summaryStyle === 'fun' && 'Playful and creative with weather puns and emojis!'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 16,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
    paddingHorizontal: 20,
  },
  optionsRow: {
    paddingHorizontal: 16,
    gap: 10,
  },
  optionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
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
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  optionTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  infoContainer: {
    paddingHorizontal: 20,
  },
  infoText: {
    fontSize: 13,
    color: '#666',
    fontStyle: 'italic',
  },
});

