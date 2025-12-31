/**
 * InfographicStory
 * Weather story/narrative section of the infographic
 */

import { InfographicStyle } from '@/constants/infographicStyles';
import { StyleSheet, Text, View } from 'react-native';

interface InfographicStoryProps {
  story: string;
  style: InfographicStyle;
}

/**
 * Story section displaying the weather narrative
 */
export function InfographicStory({ story, style }: InfographicStoryProps) {
  const { colors, fonts, cards } = style;
  const storyStyle = style.storyStyle;
  
  if (!story) return null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: storyStyle.backgroundColor,
          borderRadius: cards.borderRadius,
          padding: cards.padding + 4,
        },
      ]}
    >
      <Text
        style={[
          styles.storyText,
          {
            color: colors.textPrimary,
            fontSize: fonts.body.size,
            lineHeight: fonts.body.lineHeight,
            textAlign: storyStyle.textAlign,
            fontWeight: fonts.body.weight,
          },
        ]}
      >
        {story}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 16,
  },
  storyText: {},
});

