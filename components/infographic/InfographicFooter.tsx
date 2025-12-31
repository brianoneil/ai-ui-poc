/**
 * InfographicFooter
 * Footer section with branding and timestamp
 */

import { InfographicStyle } from '@/constants/infographicStyles';
import { StyleSheet, Text, View } from 'react-native';

interface InfographicFooterProps {
  style: InfographicStyle;
  brandName?: string;
  showTimestamp?: boolean;
}

/**
 * Footer section with branding
 */
export function InfographicFooter({ 
  style, 
  brandName = 'Weather Forecast',
  showTimestamp = true,
}: InfographicFooterProps) {
  const { colors, fonts } = style;
  
  const timestamp = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <View style={styles.container}>
      <View style={styles.divider} />
      
      <View style={styles.content}>
        <Text
          style={[
            styles.brandText,
            {
              color: colors.textMuted,
              fontSize: fonts.body.size - 2,
            },
          ]}
        >
          {brandName}
        </Text>
        
        {showTimestamp && (
          <Text
            style={[
              styles.timestampText,
              {
                color: colors.textMuted,
                fontSize: fonts.body.size - 3,
              },
            ]}
          >
            Updated {timestamp}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 'auto',
    paddingTop: 16,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 12,
  },
  content: {
    alignItems: 'center',
    gap: 4,
  },
  brandText: {
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  timestampText: {
    opacity: 0.7,
  },
});

