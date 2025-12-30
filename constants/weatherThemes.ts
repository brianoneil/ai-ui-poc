/**
 * Weather Theme System
 * Defines color schemes and gradients for different weather conditions
 */

export interface WeatherTheme {
  name: string;
  primaryGradient: string[];
  secondaryGradient: string[];
  accentColor: string;
  textColor: string;
  cardBackground: string[];
  iconTint?: string;
}

export const weatherThemes = {
  sunny: {
    name: 'Sunny',
    primaryGradient: ['#FFD93D', '#FF9A3D'],
    secondaryGradient: ['#FFA07A', '#FF6B9D'],
    accentColor: '#FF9A3D',
    textColor: '#4A4A4A',
    cardBackground: ['#FFE5B4', '#FFD1A4'],
    iconTint: '#FFB347',
  },
  partlyCloudy: {
    name: 'Partly Cloudy',
    primaryGradient: ['#A78BFA', '#C4B5FD'],
    secondaryGradient: ['#8B5CF6', '#A78BFA'],
    accentColor: '#8B5CF6',
    textColor: '#FFFFFF',
    cardBackground: ['#9F7AEA', '#B794F6'],
    iconTint: '#DDD6FE',
  },
  cloudy: {
    name: 'Cloudy',
    primaryGradient: ['#9CA3AF', '#D1D5DB'],
    secondaryGradient: ['#6B7280', '#9CA3AF'],
    accentColor: '#6B7280',
    textColor: '#FFFFFF',
    cardBackground: ['#8B92A0', '#A5ADBB'],
    iconTint: '#E5E7EB',
  },
  rainy: {
    name: 'Rainy',
    primaryGradient: ['#4F46E5', '#7C3AED'],
    secondaryGradient: ['#3730A3', '#5B21B6'],
    accentColor: '#6366F1',
    textColor: '#FFFFFF',
    cardBackground: ['#5B5FC7', '#7C7FDC'],
    iconTint: '#A5B4FC',
  },
  stormy: {
    name: 'Stormy',
    primaryGradient: ['#1E293B', '#475569'],
    secondaryGradient: ['#0F172A', '#334155'],
    accentColor: '#FCD34D',
    textColor: '#FFFFFF',
    cardBackground: ['#2D3748', '#4A5568'],
    iconTint: '#FDE68A',
  },
  snowy: {
    name: 'Snowy',
    primaryGradient: ['#DBEAFE', '#BFDBFE'],
    secondaryGradient: ['#93C5FD', '#DBEAFE'],
    accentColor: '#3B82F6',
    textColor: '#1E3A8A',
    cardBackground: ['#C7D2FE', '#E0E7FF'],
    iconTint: '#FFFFFF',
  },
  foggy: {
    name: 'Foggy',
    primaryGradient: ['#D1D5DB', '#E5E7EB'],
    secondaryGradient: ['#9CA3AF', '#D1D5DB'],
    accentColor: '#9CA3AF',
    textColor: '#374151',
    cardBackground: ['#B8BFC8', '#D1D8E0'],
    iconTint: '#F3F4F6',
  },
  clear: {
    name: 'Clear Night',
    primaryGradient: ['#1E3A8A', '#3B82F6'],
    secondaryGradient: ['#1E40AF', '#2563EB'],
    accentColor: '#60A5FA',
    textColor: '#FFFFFF',
    cardBackground: ['#2E5AAC', '#4A7BC8'],
    iconTint: '#DBEAFE',
  },
  hot: {
    name: 'Hot',
    primaryGradient: ['#EF4444', '#F97316'],
    secondaryGradient: ['#DC2626', '#EA580C'],
    accentColor: '#F59E0B',
    textColor: '#FFFFFF',
    cardBackground: ['#F87171', '#FB923C'],
    iconTint: '#FEF3C7',
  },
  cold: {
    name: 'Cold',
    primaryGradient: ['#06B6D4', '#0EA5E9'],
    secondaryGradient: ['#0891B2', '#0284C7'],
    accentColor: '#38BDF8',
    textColor: '#FFFFFF',
    cardBackground: ['#22D3EE', '#38BDF8'],
    iconTint: '#E0F2FE',
  },
} as const;

export type WeatherThemeName = keyof typeof weatherThemes;

/**
 * Helper function to get theme based on weather condition
 */
export function getThemeForCondition(
  condition: string,
  isDay: boolean,
  temp: number
): WeatherTheme {
  const conditionLower = condition.toLowerCase();

  // Temperature-based themes
  if (temp >= 90) return weatherThemes.hot;
  if (temp <= 32) return weatherThemes.cold;

  // Condition-based themes
  if (conditionLower.includes('sunny') || conditionLower.includes('clear')) {
    return isDay ? weatherThemes.sunny : weatherThemes.clear;
  }
  if (conditionLower.includes('partly cloudy') || conditionLower.includes('partly')) {
    return weatherThemes.partlyCloudy;
  }
  if (conditionLower.includes('cloudy') || conditionLower.includes('overcast')) {
    return weatherThemes.cloudy;
  }
  if (conditionLower.includes('rain') || conditionLower.includes('drizzle')) {
    return weatherThemes.rainy;
  }
  if (conditionLower.includes('storm') || conditionLower.includes('thunder')) {
    return weatherThemes.stormy;
  }
  if (conditionLower.includes('snow') || conditionLower.includes('sleet')) {
    return weatherThemes.snowy;
  }
  if (conditionLower.includes('fog') || conditionLower.includes('mist')) {
    return weatherThemes.foggy;
  }

  // Default fallback
  return isDay ? weatherThemes.partlyCloudy : weatherThemes.clear;
}

