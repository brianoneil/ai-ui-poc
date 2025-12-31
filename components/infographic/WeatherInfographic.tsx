/**
 * WeatherInfographic
 * 
 * A 9:16 vertical infographic component that displays a 7-day weather forecast
 * with customizable styles, optional background images, and location landmarks.
 * 
 * Designed to be exportable as an image for sharing.
 */

import { CurrentConditionsData } from '@/services/currentConditionsService';
import { SevenDayForecastData } from '@/services/sevenDayForecastService';
import { 
  getInfographicStyle, 
  InfographicStyle, 
  InfographicStyleName 
} from '@/constants/infographicStyles';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { forwardRef, useMemo } from 'react';
import { Dimensions, StyleSheet, View, ViewStyle } from 'react-native';

import { InfographicHeader } from './InfographicHeader';
import { InfographicDayCard } from './InfographicDayCard';
import { InfographicStory } from './InfographicStory';
import { InfographicFooter } from './InfographicFooter';

// Standard 9:16 aspect ratio dimensions
const ASPECT_RATIO = 9 / 16;
const DEFAULT_WIDTH = Dimensions.get('window').width - 40; // 20px padding on each side
const DEFAULT_HEIGHT = DEFAULT_WIDTH / ASPECT_RATIO;

export interface WeatherInfographicProps {
  // Weather data
  forecast: SevenDayForecastData;
  currentConditions?: CurrentConditionsData;
  locationName: string;
  
  // Style configuration
  styleName?: InfographicStyleName;
  customStyle?: Partial<InfographicStyle>;
  
  // Optional background image (sponsorship/custom)
  backgroundImage?: {
    uri: string;
    opacity?: number;
  };
  
  // Optional story/narrative text
  weatherStory?: string;
  
  // Optional landmark for the location
  landmark?: string;
  
  // Branding
  brandName?: string;
  showTimestamp?: boolean;
  
  // Sizing
  width?: number;
  height?: number;
  
  // Container style
  containerStyle?: ViewStyle;
}

/**
 * Main Weather Infographic Component
 * 
 * Renders a complete 9:16 weather infographic with:
 * - Header with location and current conditions
 * - 7-day forecast cards
 * - Optional weather story/narrative
 * - Optional background image
 * - Customizable styles
 * 
 * @example
 * ```tsx
 * <WeatherInfographic
 *   forecast={sevenDayForecast}
 *   currentConditions={currentConditions}
 *   locationName="San Francisco, CA"
 *   styleName="modern"
 *   weatherStory="Expect sunny skies throughout the week..."
 *   landmark="Golden Gate Bridge"
 * />
 * ```
 */
export const WeatherInfographic = forwardRef<View, WeatherInfographicProps>(
  function WeatherInfographic(props, ref) {
    const {
      forecast,
      currentConditions,
      locationName,
      styleName = 'modern',
      customStyle,
      backgroundImage,
      weatherStory,
      landmark,
      brandName,
      showTimestamp = true,
      width = DEFAULT_WIDTH,
      height = DEFAULT_HEIGHT,
      containerStyle,
    } = props;

    // Get the base style and merge with any custom overrides
    const style = useMemo(() => {
      const baseStyle = getInfographicStyle(styleName);
      if (customStyle) {
        return { ...baseStyle, ...customStyle } as InfographicStyle;
      }
      return baseStyle;
    }, [styleName, customStyle]);

    // Filter to show only 7 days starting from today
    const forecastDays = useMemo(() => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      return forecast.days
        .filter(day => {
          const forecastDate = new Date(day.validTimeLocal);
          forecastDate.setHours(0, 0, 0, 0);
          return forecastDate >= today;
        })
        .slice(0, 7); // Max 7 days
    }, [forecast.days]);

    const { colors, layout, cards } = style;

    return (
      <View
        ref={ref}
        style={[
          styles.container,
          {
            width,
            height,
            borderRadius: cards.borderRadius,
            overflow: 'hidden',
          },
          containerStyle,
        ]}
      >
        {/* Background Gradient */}
        <LinearGradient
          colors={style.backgroundGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFillObject}
        />

        {/* Optional Background Image */}
        {backgroundImage && (
          <View style={StyleSheet.absoluteFillObject}>
            <Image
              source={{ uri: backgroundImage.uri }}
              style={StyleSheet.absoluteFillObject}
              contentFit="cover"
            />
            {/* Overlay to maintain readability */}
            <View
              style={[
                StyleSheet.absoluteFillObject,
                {
                  backgroundColor: `rgba(0, 0, 0, ${backgroundImage.opacity ?? style.backgroundOverlayOpacity})`,
                },
              ]}
            />
          </View>
        )}

        {/* Content Container */}
        <View
          style={[
            styles.content,
            {
              paddingHorizontal: layout.horizontalPadding,
              paddingVertical: layout.verticalPadding,
            },
          ]}
        >
          {/* Header with Location & Current Conditions */}
          <InfographicHeader
            locationName={locationName}
            currentConditions={currentConditions}
            style={style}
            landmark={landmark}
          />

          {/* Weather Story (if position is 'top') */}
          {weatherStory && style.storyStyle.position === 'top' && (
            <InfographicStory story={weatherStory} style={style} />
          )}

          {/* 7-Day Forecast Cards */}
          <View 
            style={[
              styles.forecastContainer,
              { gap: layout.dayCardGap },
            ]}
          >
            {forecastDays.map((day, index) => (
              <InfographicDayCard
                key={day.validTimeLocal || index}
                day={day}
                style={style}
                isToday={index === 0}
                index={index}
              />
            ))}
          </View>

          {/* Weather Story (if position is 'bottom' or 'overlay') */}
          {weatherStory && (style.storyStyle.position === 'bottom' || style.storyStyle.position === 'overlay') && (
            <InfographicStory story={weatherStory} style={style} />
          )}

          {/* Footer */}
          <InfographicFooter
            style={style}
            brandName={brandName}
            showTimestamp={showTimestamp}
          />
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    // Shadow for the entire infographic
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  content: {
    flex: 1,
  },
  forecastContainer: {
    flex: 1,
    justifyContent: 'center',
    marginTop: 16,
  },
});

export default WeatherInfographic;

