/**
 * Infographic Style Definitions
 * 
 * Each style defines the complete visual theme for the weather infographic.
 * Designed for 9:16 vertical format (1080x1920 or equivalent aspect ratio).
 */

export type InfographicStyleName = 
  | 'modern'
  | 'classic' 
  | 'bold'
  | 'minimal'
  | 'nature'
  | 'neon';

export interface InfographicStyle {
  name: InfographicStyleName;
  displayName: string;
  description: string;
  
  // Background
  backgroundGradient: readonly [string, string, ...string[]];
  backgroundOverlayOpacity: number;
  
  // Typography
  fonts: {
    title: {
      family: string;
      weight: '400' | '500' | '600' | '700' | '800' | '900';
      size: number;
      letterSpacing: number;
    };
    subtitle: {
      family: string;
      weight: '400' | '500' | '600' | '700';
      size: number;
    };
    body: {
      family: string;
      weight: '400' | '500' | '600';
      size: number;
      lineHeight: number;
    };
    temperature: {
      family: string;
      weight: '400' | '500' | '600' | '700' | '800';
      size: number;
    };
    dayLabel: {
      family: string;
      weight: '400' | '500' | '600' | '700';
      size: number;
    };
  };
  
  // Colors
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    cardBackground: string;
    cardBorder: string;
    divider: string;
    tempHigh: string;
    tempLow: string;
    precipitation: string;
  };
  
  // Card styling
  cards: {
    borderRadius: number;
    shadowOpacity: number;
    shadowRadius: number;
    blur: number;
    padding: number;
  };
  
  // Layout
  layout: {
    headerHeight: number;
    dayCardHeight: number;
    dayCardGap: number;
    horizontalPadding: number;
    verticalPadding: number;
  };
  
  // Weather icons
  iconStyle: 'filled' | 'outlined' | 'animated';
  iconTint?: string;
  
  // Story text style
  storyStyle: {
    position: 'top' | 'bottom' | 'overlay';
    backgroundColor: string;
    textAlign: 'left' | 'center' | 'right';
  };
}

/**
 * Modern Style
 * Clean gradients, subtle shadows, contemporary feel
 */
const modernStyle: InfographicStyle = {
  name: 'modern',
  displayName: 'Modern',
  description: 'Clean and contemporary with smooth gradients',
  
  backgroundGradient: ['#667eea', '#764ba2', '#f093fb'],
  backgroundOverlayOpacity: 0.3,
  
  fonts: {
    title: {
      family: 'System',
      weight: '700',
      size: 42,
      letterSpacing: -1,
    },
    subtitle: {
      family: 'System',
      weight: '500',
      size: 18,
    },
    body: {
      family: 'System',
      weight: '400',
      size: 16,
      lineHeight: 24,
    },
    temperature: {
      family: 'System',
      weight: '600',
      size: 28,
    },
    dayLabel: {
      family: 'System',
      weight: '600',
      size: 14,
    },
  },
  
  colors: {
    primary: '#667eea',
    secondary: '#764ba2',
    accent: '#f093fb',
    textPrimary: '#ffffff',
    textSecondary: 'rgba(255, 255, 255, 0.85)',
    textMuted: 'rgba(255, 255, 255, 0.6)',
    cardBackground: 'rgba(255, 255, 255, 0.15)',
    cardBorder: 'rgba(255, 255, 255, 0.2)',
    divider: 'rgba(255, 255, 255, 0.15)',
    tempHigh: '#FFD93D',
    tempLow: '#6BCBFF',
    precipitation: '#74b9ff',
  },
  
  cards: {
    borderRadius: 20,
    shadowOpacity: 0.15,
    shadowRadius: 20,
    blur: 10,
    padding: 16,
  },
  
  layout: {
    headerHeight: 180,
    dayCardHeight: 90,
    dayCardGap: 10,
    horizontalPadding: 20,
    verticalPadding: 40,
  },
  
  iconStyle: 'filled',
  
  storyStyle: {
    position: 'bottom',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    textAlign: 'center',
  },
};

/**
 * Classic Style
 * Traditional weather report aesthetic, professional
 */
const classicStyle: InfographicStyle = {
  name: 'classic',
  displayName: 'Classic',
  description: 'Traditional and professional weather report',
  
  backgroundGradient: ['#1a365d', '#2d4a6f', '#3d5a80'],
  backgroundOverlayOpacity: 0.2,
  
  fonts: {
    title: {
      family: 'System',
      weight: '700',
      size: 38,
      letterSpacing: 0,
    },
    subtitle: {
      family: 'System',
      weight: '500',
      size: 16,
    },
    body: {
      family: 'System',
      weight: '400',
      size: 15,
      lineHeight: 22,
    },
    temperature: {
      family: 'System',
      weight: '700',
      size: 26,
    },
    dayLabel: {
      family: 'System',
      weight: '600',
      size: 13,
    },
  },
  
  colors: {
    primary: '#3d5a80',
    secondary: '#98c1d9',
    accent: '#ee6c4d',
    textPrimary: '#ffffff',
    textSecondary: 'rgba(255, 255, 255, 0.9)',
    textMuted: 'rgba(255, 255, 255, 0.65)',
    cardBackground: 'rgba(255, 255, 255, 0.1)',
    cardBorder: 'rgba(255, 255, 255, 0.25)',
    divider: 'rgba(255, 255, 255, 0.2)',
    tempHigh: '#FFB347',
    tempLow: '#87CEEB',
    precipitation: '#5DADE2',
  },
  
  cards: {
    borderRadius: 12,
    shadowOpacity: 0.1,
    shadowRadius: 10,
    blur: 5,
    padding: 14,
  },
  
  layout: {
    headerHeight: 160,
    dayCardHeight: 85,
    dayCardGap: 8,
    horizontalPadding: 18,
    verticalPadding: 35,
  },
  
  iconStyle: 'filled',
  
  storyStyle: {
    position: 'top',
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    textAlign: 'left',
  },
};

/**
 * Bold Style
 * High contrast, vibrant colors, impactful
 */
const boldStyle: InfographicStyle = {
  name: 'bold',
  displayName: 'Bold',
  description: 'High contrast and vibrant colors',
  
  backgroundGradient: ['#0f0c29', '#302b63', '#24243e'],
  backgroundOverlayOpacity: 0.1,
  
  fonts: {
    title: {
      family: 'System',
      weight: '900',
      size: 48,
      letterSpacing: -2,
    },
    subtitle: {
      family: 'System',
      weight: '600',
      size: 20,
    },
    body: {
      family: 'System',
      weight: '500',
      size: 16,
      lineHeight: 24,
    },
    temperature: {
      family: 'System',
      weight: '800',
      size: 32,
    },
    dayLabel: {
      family: 'System',
      weight: '700',
      size: 15,
    },
  },
  
  colors: {
    primary: '#ff6b6b',
    secondary: '#4ecdc4',
    accent: '#ffe66d',
    textPrimary: '#ffffff',
    textSecondary: 'rgba(255, 255, 255, 0.95)',
    textMuted: 'rgba(255, 255, 255, 0.7)',
    cardBackground: 'rgba(255, 255, 255, 0.08)',
    cardBorder: 'rgba(255, 255, 255, 0.15)',
    divider: 'rgba(255, 255, 255, 0.12)',
    tempHigh: '#ff6b6b',
    tempLow: '#4ecdc4',
    precipitation: '#74b9ff',
  },
  
  cards: {
    borderRadius: 16,
    shadowOpacity: 0.25,
    shadowRadius: 25,
    blur: 15,
    padding: 18,
  },
  
  layout: {
    headerHeight: 200,
    dayCardHeight: 95,
    dayCardGap: 12,
    horizontalPadding: 22,
    verticalPadding: 45,
  },
  
  iconStyle: 'filled',
  iconTint: '#ffe66d',
  
  storyStyle: {
    position: 'overlay',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    textAlign: 'center',
  },
};

/**
 * Minimal Style
 * Ultra clean, lots of whitespace, subtle
 */
const minimalStyle: InfographicStyle = {
  name: 'minimal',
  displayName: 'Minimal',
  description: 'Ultra clean with elegant simplicity',
  
  backgroundGradient: ['#f8f9fa', '#e9ecef', '#dee2e6'],
  backgroundOverlayOpacity: 0,
  
  fonts: {
    title: {
      family: 'System',
      weight: '300',
      size: 36,
      letterSpacing: 2,
    },
    subtitle: {
      family: 'System',
      weight: '400',
      size: 14,
    },
    body: {
      family: 'System',
      weight: '400',
      size: 14,
      lineHeight: 22,
    },
    temperature: {
      family: 'System',
      weight: '300',
      size: 28,
    },
    dayLabel: {
      family: 'System',
      weight: '500',
      size: 12,
    },
  },
  
  colors: {
    primary: '#212529',
    secondary: '#495057',
    accent: '#007bff',
    textPrimary: '#212529',
    textSecondary: '#495057',
    textMuted: '#868e96',
    cardBackground: 'rgba(255, 255, 255, 0.8)',
    cardBorder: 'rgba(0, 0, 0, 0.08)',
    divider: 'rgba(0, 0, 0, 0.06)',
    tempHigh: '#e03131',
    tempLow: '#1971c2',
    precipitation: '#1c7ed6',
  },
  
  cards: {
    borderRadius: 8,
    shadowOpacity: 0.05,
    shadowRadius: 8,
    blur: 0,
    padding: 12,
  },
  
  layout: {
    headerHeight: 140,
    dayCardHeight: 80,
    dayCardGap: 6,
    horizontalPadding: 24,
    verticalPadding: 30,
  },
  
  iconStyle: 'outlined',
  
  storyStyle: {
    position: 'bottom',
    backgroundColor: 'transparent',
    textAlign: 'left',
  },
};

/**
 * Nature Style
 * Earthy tones, organic feel, weather-inspired
 */
const natureStyle: InfographicStyle = {
  name: 'nature',
  displayName: 'Nature',
  description: 'Earthy tones inspired by the outdoors',
  
  backgroundGradient: ['#134e5e', '#71b280', '#a8e6cf'],
  backgroundOverlayOpacity: 0.25,
  
  fonts: {
    title: {
      family: 'System',
      weight: '600',
      size: 40,
      letterSpacing: -0.5,
    },
    subtitle: {
      family: 'System',
      weight: '500',
      size: 17,
    },
    body: {
      family: 'System',
      weight: '400',
      size: 15,
      lineHeight: 23,
    },
    temperature: {
      family: 'System',
      weight: '600',
      size: 26,
    },
    dayLabel: {
      family: 'System',
      weight: '600',
      size: 13,
    },
  },
  
  colors: {
    primary: '#2d6a4f',
    secondary: '#52b788',
    accent: '#b7e4c7',
    textPrimary: '#ffffff',
    textSecondary: 'rgba(255, 255, 255, 0.9)',
    textMuted: 'rgba(255, 255, 255, 0.65)',
    cardBackground: 'rgba(255, 255, 255, 0.12)',
    cardBorder: 'rgba(255, 255, 255, 0.2)',
    divider: 'rgba(255, 255, 255, 0.15)',
    tempHigh: '#f9c74f',
    tempLow: '#90e0ef',
    precipitation: '#48cae4',
  },
  
  cards: {
    borderRadius: 24,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    blur: 8,
    padding: 16,
  },
  
  layout: {
    headerHeight: 170,
    dayCardHeight: 88,
    dayCardGap: 10,
    horizontalPadding: 20,
    verticalPadding: 38,
  },
  
  iconStyle: 'filled',
  
  storyStyle: {
    position: 'bottom',
    backgroundColor: 'rgba(45, 106, 79, 0.4)',
    textAlign: 'center',
  },
};

/**
 * Neon Style
 * Cyberpunk inspired, glowing effects, dark background
 */
const neonStyle: InfographicStyle = {
  name: 'neon',
  displayName: 'Neon',
  description: 'Cyberpunk vibes with glowing effects',
  
  backgroundGradient: ['#0a0a0a', '#1a1a2e', '#16213e'],
  backgroundOverlayOpacity: 0,
  
  fonts: {
    title: {
      family: 'System',
      weight: '800',
      size: 44,
      letterSpacing: 1,
    },
    subtitle: {
      family: 'System',
      weight: '500',
      size: 16,
    },
    body: {
      family: 'System',
      weight: '400',
      size: 15,
      lineHeight: 22,
    },
    temperature: {
      family: 'System',
      weight: '700',
      size: 30,
    },
    dayLabel: {
      family: 'System',
      weight: '600',
      size: 14,
    },
  },
  
  colors: {
    primary: '#00f5ff',
    secondary: '#ff00ff',
    accent: '#ffff00',
    textPrimary: '#ffffff',
    textSecondary: 'rgba(255, 255, 255, 0.85)',
    textMuted: 'rgba(255, 255, 255, 0.5)',
    cardBackground: 'rgba(0, 245, 255, 0.08)',
    cardBorder: 'rgba(0, 245, 255, 0.3)',
    divider: 'rgba(0, 245, 255, 0.2)',
    tempHigh: '#ff6b6b',
    tempLow: '#00f5ff',
    precipitation: '#00f5ff',
  },
  
  cards: {
    borderRadius: 4,
    shadowOpacity: 0.4,
    shadowRadius: 20,
    blur: 0,
    padding: 14,
  },
  
  layout: {
    headerHeight: 190,
    dayCardHeight: 92,
    dayCardGap: 8,
    horizontalPadding: 18,
    verticalPadding: 40,
  },
  
  iconStyle: 'outlined',
  iconTint: '#00f5ff',
  
  storyStyle: {
    position: 'overlay',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    textAlign: 'center',
  },
};

/**
 * All available infographic styles
 */
export const infographicStyles: Record<InfographicStyleName, InfographicStyle> = {
  modern: modernStyle,
  classic: classicStyle,
  bold: boldStyle,
  minimal: minimalStyle,
  nature: natureStyle,
  neon: neonStyle,
};

/**
 * Get style by name with fallback
 */
export function getInfographicStyle(name: InfographicStyleName): InfographicStyle {
  return infographicStyles[name] || infographicStyles.modern;
}

/**
 * Get all style names for selection UI
 */
export function getStyleOptions(): { name: InfographicStyleName; displayName: string; description: string }[] {
  return Object.values(infographicStyles).map(style => ({
    name: style.name,
    displayName: style.displayName,
    description: style.description,
  }));
}

