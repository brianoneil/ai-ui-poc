import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface CollapsibleSearchProps {
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  onSearch: () => void;
  onUseCurrentLocation: () => void;
  onOpenSettings: () => void;
  accentColor: string;
  textColor: string;
  cardBackground: string[];
}

/**
 * CollapsibleSearch Component
 * A search bar that can be collapsed to a floating button
 */
export function CollapsibleSearch({
  searchQuery,
  onSearchQueryChange,
  onSearch,
  onUseCurrentLocation,
  onOpenSettings,
  accentColor,
  textColor,
  cardBackground,
}: CollapsibleSearchProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const insets = useSafeAreaInsets();

  const toggleSearch = () => {
    setIsExpanded(!isExpanded);
  };

  if (!isExpanded) {
    return (
      <>
        {/* Search button */}
        <TouchableOpacity
          style={[
            styles.floatingButton,
            {
              backgroundColor: accentColor,
              top: 20 + insets.top,
            }
          ]}
          onPress={toggleSearch}
        >
          <Text style={[styles.floatingButtonText, { color: textColor }]}>🔍</Text>
        </TouchableOpacity>

        {/* Current location button */}
        <TouchableOpacity
          style={[
            styles.floatingButton,
            styles.locationButton,
            {
              backgroundColor: accentColor,
              top: 20 + insets.top,
            }
          ]}
          onPress={onUseCurrentLocation}
        >
          <Text style={[styles.floatingButtonText, { color: textColor }]}>📍</Text>
        </TouchableOpacity>

        {/* Settings button */}
        <TouchableOpacity
          style={[
            styles.floatingButton,
            styles.settingsButton,
            {
              backgroundColor: accentColor,
              top: 20 + insets.top,
            }
          ]}
          onPress={onOpenSettings}
        >
          <Text style={[styles.floatingButtonText, { color: textColor }]}>⚙️</Text>
        </TouchableOpacity>
      </>
    );
  }

  return (
    <LinearGradient
      colors={[...cardBackground, cardBackground[0]]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.searchContainer,
        { top: 20 + insets.top } // Add safe area top inset
      ]}
    >
      <TextInput
        style={[
          styles.searchInput,
          {
            borderColor: accentColor,
            color: textColor,
          }
        ]}
        placeholder="Enter city name..."
        placeholderTextColor={`${textColor}80`}
        value={searchQuery}
        onChangeText={onSearchQueryChange}
        onSubmitEditing={onSearch}
        returnKeyType="search"
        autoFocus
      />
      <TouchableOpacity
        style={[styles.searchButton, { backgroundColor: accentColor }]}
        onPress={onSearch}
      >
        <Text style={[styles.searchButtonText, { color: textColor }]}>Search</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.closeButton, { backgroundColor: 'rgba(0,0,0,0.3)' }]}
        onPress={toggleSearch}
      >
        <Text style={styles.closeButtonText}>✕</Text>
      </TouchableOpacity>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  floatingButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 100,
  },
  floatingButtonText: {
    fontSize: 24,
  },
  locationButton: {
    right: 86, // Position to the left of the search button (56px + 30px gap)
  },
  settingsButton: {
    right: 152, // Position to the left of the location button (86px + 66px gap)
  },
  searchContainer: {
    position: 'absolute',
    top: 20,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 100,
  },
  searchInput: {
    flex: 1,
    height: 44,
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  searchButton: {
    marginLeft: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  searchButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  closeButton: {
    marginLeft: 8,
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
  },
});

