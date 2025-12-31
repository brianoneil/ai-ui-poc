/**
 * InfographicHeader
 * Header section of the weather infographic with location and current conditions
 */

import { CurrentConditionsData } from '@/services/currentConditionsService';
import { InfographicStyle } from '@/constants/infographicStyles';
import { getSimpleWeatherIconUrl } from '@/services/sevenDayForecastService';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

interface InfographicHeaderProps {
  locationName: string;
  currentConditions?: CurrentConditionsData;
  style: InfographicStyle;
  landmark?: string;
}

/**
 * Header section displaying location and current weather
 */
export function InfographicHeader({ 
  locationName, 
  currentConditions, 
  style,
  landmark,
}: InfographicHeaderProps) {
  const { colors, fonts, layout } = style;
  
  // Parse location name
  const locationParts = locationName.split(',').map(s => s.trim());
  const city = locationParts[0] || 'Unknown';
  const region = locationParts.slice(1).join(', ');

  return (
    <View style={[styles.container, { height: layout.headerHeight }]}>
      {/* Location */}
      <View style={styles.locationSection}>
        <Text
          style={[
            styles.cityText,
            {
              color: colors.textPrimary,
              fontSize: fonts.title.size,
              fontWeight: fonts.title.weight,
              letterSpacing: fonts.title.letterSpacing,
            },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {city}
        </Text>
        {region && (
          <Text
            style={[
              styles.regionText,
              {
                color: colors.textSecondary,
                fontSize: fonts.subtitle.size,
                fontWeight: fonts.subtitle.weight,
              },
            ]}
          >
            {region}
          </Text>
        )}
      </View>

      {/* Current Temperature & Conditions (if available) */}
      {currentConditions && (
        <View style={styles.currentSection}>
          <View style={styles.tempRow}>
            {currentConditions.iconCode && (
              <Image
                source={{ uri: getSimpleWeatherIconUrl(currentConditions.iconCode) }}
                style={[styles.currentIcon, style.iconTint && { tintColor: style.iconTint }]}
                contentFit="contain"
              />
            )}
            <Text
              style={[
                styles.currentTemp,
                {
                  color: colors.textPrimary,
                  fontSize: fonts.temperature.size + 16,
                  fontWeight: fonts.temperature.weight,
                },
              ]}
            >
              {Math.round(currentConditions.temperature)}°
            </Text>
          </View>
          <Text
            style={[
              styles.currentCondition,
              {
                color: colors.textSecondary,
                fontSize: fonts.body.size,
              },
            ]}
          >
            {currentConditions.conditionText}
          </Text>
        </View>
      )}

      {/* Landmark badge (if available) */}
      {landmark && (
        <View 
          style={[
            styles.landmarkBadge, 
            { 
              backgroundColor: colors.cardBackground,
              borderColor: colors.cardBorder,
            }
          ]}
        >
          <Text style={{ fontSize: 12 }}>📍</Text>
          <Text
            style={[
              styles.landmarkText,
              { color: colors.textMuted, fontSize: 11 },
            ]}
            numberOfLines={1}
          >
            {landmark}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  locationSection: {
    alignItems: 'center',
    marginBottom: 12,
  },
  cityText: {
    textAlign: 'center',
  },
  regionText: {
    marginTop: 4,
    textAlign: 'center',
  },
  currentSection: {
    alignItems: 'center',
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  currentIcon: {
    width: 48,
    height: 48,
  },
  currentTemp: {
    lineHeight: 56,
  },
  currentCondition: {
    marginTop: 4,
  },
  landmarkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 12,
  },
  landmarkText: {
    maxWidth: 150,
  },
});

