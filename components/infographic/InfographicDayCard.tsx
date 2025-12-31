/**
 * InfographicDayCard
 * Individual day card for the weather infographic
 */

import { getSimpleWeatherIconUrl, SevenDayForecastDay } from '@/services/sevenDayForecastService';
import { InfographicStyle } from '@/constants/infographicStyles';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';

interface InfographicDayCardProps {
  day: SevenDayForecastDay;
  style: InfographicStyle;
  isToday?: boolean;
  index: number;
}

/**
 * Individual day card showing weather for one day
 */
export function InfographicDayCard({ day, style, isToday = false, index }: InfographicDayCardProps) {
  const { colors, fonts, cards, layout } = style;
  
  // Determine day label
  const dayLabel = isToday ? 'Today' : day.dayOfWeek.substring(0, 3);
  
  // Format date
  const dateStr = new Date(day.validTimeLocal).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  // Get precipitation info
  const precipChance = day.precipChance ?? 0;
  const showPrecip = precipChance > 20;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.cardBackground,
          borderRadius: cards.borderRadius,
          borderWidth: 1,
          borderColor: colors.cardBorder,
          height: layout.dayCardHeight,
          padding: cards.padding,
          shadowOpacity: cards.shadowOpacity,
          shadowRadius: cards.shadowRadius,
        },
        isToday && {
          borderColor: colors.accent,
          borderWidth: 2,
        },
      ]}
    >
      {/* Day and Date */}
      <View style={styles.daySection}>
        <Text
          style={[
            styles.dayLabel,
            {
              color: isToday ? colors.accent : colors.textPrimary,
              fontSize: fonts.dayLabel.size,
              fontWeight: fonts.dayLabel.weight,
            },
          ]}
        >
          {dayLabel}
        </Text>
        <Text
          style={[
            styles.dateLabel,
            {
              color: colors.textMuted,
              fontSize: fonts.dayLabel.size - 2,
            },
          ]}
        >
          {dateStr}
        </Text>
      </View>

      {/* Weather Icon */}
      <View style={styles.iconSection}>
        {day.iconCodeDay && (
          <Image
            source={{ uri: getSimpleWeatherIconUrl(day.iconCodeDay) }}
            style={[styles.weatherIcon, style.iconTint && { tintColor: style.iconTint }]}
            contentFit="contain"
          />
        )}
      </View>

      {/* Condition */}
      <View style={styles.conditionSection}>
        <Text
          style={[
            styles.condition,
            {
              color: colors.textSecondary,
              fontSize: fonts.body.size - 2,
            },
          ]}
          numberOfLines={1}
        >
          {day.wxPhraseShort || 'N/A'}
        </Text>
      </View>

      {/* Temperatures */}
      <View style={styles.tempSection}>
        <Text
          style={[
            styles.tempHigh,
            {
              color: colors.tempHigh,
              fontSize: fonts.temperature.size,
              fontWeight: fonts.temperature.weight,
            },
          ]}
        >
          {day.temperatureMax !== null ? `${Math.round(day.temperatureMax)}°` : '--'}
        </Text>
        <Text
          style={[
            styles.tempLow,
            {
              color: colors.tempLow,
              fontSize: fonts.temperature.size - 4,
              fontWeight: '500',
            },
          ]}
        >
          {day.temperatureMin !== null ? `${Math.round(day.temperatureMin)}°` : '--'}
        </Text>
      </View>

      {/* Precipitation indicator */}
      {showPrecip && (
        <View style={styles.precipSection}>
          <Text style={{ color: colors.precipitation, fontSize: 10 }}>💧</Text>
          <Text
            style={[
              styles.precipText,
              {
                color: colors.precipitation,
                fontSize: 11,
              },
            ]}
          >
            {precipChance}%
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  daySection: {
    width: 55,
  },
  dayLabel: {
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dateLabel: {
    marginTop: 2,
  },
  iconSection: {
    width: 50,
    alignItems: 'center',
  },
  weatherIcon: {
    width: 40,
    height: 40,
  },
  conditionSection: {
    flex: 1,
    paddingHorizontal: 8,
  },
  condition: {},
  tempSection: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    minWidth: 80,
    justifyContent: 'flex-end',
  },
  tempHigh: {},
  tempLow: {},
  precipSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginLeft: 8,
    minWidth: 40,
  },
  precipText: {
    fontWeight: '500',
  },
});

