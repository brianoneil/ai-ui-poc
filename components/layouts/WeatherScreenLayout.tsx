import { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

export type LayoutType = 'single-column' | 'two-column' | 'grid' | 'compact';

interface WeatherScreenLayoutProps {
  layoutType: LayoutType;
  headerSlot?: ReactNode;
  currentWeatherSlot: ReactNode;
  forecastSlot: ReactNode;
  isRefreshing?: boolean;
  onRefresh?: () => void;
}

/**
 * Adaptive weather screen layout
 * Supports multiple layout patterns based on context
 */
export function WeatherScreenLayout({
  layoutType,
  headerSlot,
  currentWeatherSlot,
  forecastSlot,
  isRefreshing = false,
  onRefresh,
}: WeatherScreenLayoutProps) {
  const renderLayout = () => {
    switch (layoutType) {
      case 'single-column':
        return (
          <View style={styles.singleColumn}>
            <View style={styles.section}>{currentWeatherSlot}</View>
            <View style={styles.section}>{forecastSlot}</View>
          </View>
        );

      case 'two-column':
        return (
          <View style={styles.twoColumn}>
            <View style={styles.leftColumn}>{currentWeatherSlot}</View>
            <View style={styles.rightColumn}>{forecastSlot}</View>
          </View>
        );

      case 'grid':
        return (
          <View style={styles.grid}>
            <View style={styles.gridMain}>{currentWeatherSlot}</View>
            <View style={styles.gridSecondary}>{forecastSlot}</View>
          </View>
        );

      case 'compact':
        return (
          <View style={styles.compact}>
            {currentWeatherSlot}
            {forecastSlot}
          </View>
        );

      default:
        return (
          <View style={styles.singleColumn}>
            <View style={styles.section}>{currentWeatherSlot}</View>
            <View style={styles.section}>{forecastSlot}</View>
          </View>
        );
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />
        ) : undefined
      }
    >
      {headerSlot && <View style={styles.headerSection}>{headerSlot}</View>}
      {renderLayout()}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  contentContainer: {
    padding: 16,
    paddingTop: 96, // Extra padding at top to avoid floating search button
  },
  headerSection: {
    marginBottom: 16,
  },
  // Single Column Layout
  singleColumn: {
    gap: 16,
  },
  section: {
    marginBottom: 0,
  },
  // Two Column Layout
  twoColumn: {
    flexDirection: 'row',
    gap: 16,
  },
  leftColumn: {
    flex: 1,
  },
  rightColumn: {
    flex: 1,
  },
  // Grid Layout
  grid: {
    gap: 16,
  },
  gridMain: {
    marginBottom: 0,
  },
  gridSecondary: {
    marginBottom: 0,
  },
  // Compact Layout
  compact: {
    gap: 12,
  },
});

