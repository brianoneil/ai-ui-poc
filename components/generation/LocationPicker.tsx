/**
 * LocationPicker Component
 * 
 * Allows users to select their current location or search for a different one.
 * Displays the current location name and provides a search input.
 */

import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useState, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

interface LocationPickerProps {
  locationName: string;
  onLocationChange: (geocode: string, name: string) => void;
  isLoading?: boolean;
}

// Simple geocoding using a free API
async function geocodeLocation(query: string): Promise<{ lat: number; lon: number; name: string } | null> {
  try {
    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`
    );
    const data = await response.json();
    
    if (data.results && data.results.length > 0) {
      const result = data.results[0];
      return {
        lat: result.latitude,
        lon: result.longitude,
        name: `${result.name}${result.admin1 ? `, ${result.admin1}` : ''}`,
      };
    }
    return null;
  } catch (error) {
    console.error('Geocoding error:', error);
    return null;
  }
}

export function LocationPicker({ 
  locationName, 
  onLocationChange, 
  isLoading = false 
}: LocationPickerProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isGettingCurrentLocation, setIsGettingCurrentLocation] = useState(false);

  // Handle search submission
  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const result = await geocodeLocation(searchQuery.trim());
      if (result) {
        onLocationChange(`${result.lat},${result.lon}`, result.name);
        setIsEditing(false);
        setSearchQuery('');
      } else {
        Alert.alert('Location Not Found', 'Could not find that location. Please try a different search.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to search for location.');
    } finally {
      setIsSearching(false);
    }
  }, [searchQuery, onLocationChange]);

  // Get current location
  const handleGetCurrentLocation = useCallback(async () => {
    setIsGettingCurrentLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required to get your current location.');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      // Reverse geocode to get city name
      const reverseGeocode = await Location.reverseGeocodeAsync({ latitude, longitude });
      let name = 'Current Location';
      if (reverseGeocode.length > 0) {
        const place = reverseGeocode[0];
        name = `${place.city || place.name || 'Unknown'}${place.region ? `, ${place.region}` : ''}`;
      }

      onLocationChange(`${latitude},${longitude}`, name);
      setIsEditing(false);
      setSearchQuery('');
    } catch (error) {
      console.error('Error getting current location:', error);
      Alert.alert('Error', 'Failed to get current location.');
    } finally {
      setIsGettingCurrentLocation(false);
    }
  }, [onLocationChange]);

  // Cancel editing
  const handleCancel = () => {
    setIsEditing(false);
    setSearchQuery('');
  };

  if (isEditing) {
    return (
      <View style={styles.container}>
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search city, zip code..."
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            autoFocus
            returnKeyType="search"
          />
          {isSearching ? (
            <ActivityIndicator size="small" color="#007AFF" style={styles.searchButton} />
          ) : (
            <Pressable style={styles.searchButton} onPress={handleSearch}>
              <Ionicons name="search" size={20} color="#007AFF" />
            </Pressable>
          )}
        </View>
        
        <View style={styles.actionRow}>
          <Pressable 
            style={styles.currentLocationButton} 
            onPress={handleGetCurrentLocation}
            disabled={isGettingCurrentLocation}
          >
            {isGettingCurrentLocation ? (
              <ActivityIndicator size="small" color="#007AFF" />
            ) : (
              <>
                <Ionicons name="locate" size={18} color="#007AFF" />
                <Text style={styles.currentLocationText}>Use Current Location</Text>
              </>
            )}
          </Pressable>
          
          <Pressable style={styles.cancelButton} onPress={handleCancel}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Pressable style={styles.displayContainer} onPress={() => setIsEditing(true)}>
        <Ionicons name="location" size={20} color="#007AFF" />
        <View style={styles.locationInfo}>
          {isLoading ? (
            <ActivityIndicator size="small" color="#007AFF" />
          ) : (
            <Text style={styles.locationName} numberOfLines={1}>
              {locationName || 'Select Location'}
            </Text>
          )}
        </View>
        <Ionicons name="chevron-down" size={20} color="#888" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  displayContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  locationInfo: {
    flex: 1,
  },
  locationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    color: '#333',
  },
  searchButton: {
    padding: 10,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  currentLocationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  currentLocationText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '500',
  },
  cancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  cancelText: {
    color: '#888',
    fontSize: 14,
  },
});

