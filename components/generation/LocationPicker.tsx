/**
 * LocationPicker Component
 * 
 * Allows users to select their current location or search for a different one.
 * Displays the current location name and provides a search input.
 */

import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useState, useCallback, useRef, useEffect } from 'react';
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
    console.log('🔍 Geocoding query:', query);
    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`
    );
    
    if (!response.ok) {
      console.error('❌ Geocoding API response not OK:', response.status, response.statusText);
      return null;
    }
    
    const data = await response.json();
    console.log('📦 Geocoding API data:', JSON.stringify(data, null, 2));
    
    if (data.results && data.results.length > 0) {
      const result = data.results[0];
      const locationData = {
        lat: result.latitude,
        lon: result.longitude,
        name: `${result.name}${result.admin1 ? `, ${result.admin1}` : ''}`,
      };
      console.log('✅ Geocoding successful:', locationData);
      return locationData;
    }
    
    console.log('⚠️ No results found in geocoding data');
    return null;
  } catch (error) {
    console.error('❌ Geocoding error:', error);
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
  const isEditingRef = useRef(false);
  
  // Keep ref in sync with state
  useEffect(() => {
    isEditingRef.current = isEditing;
  }, [isEditing]);

  // Handle search submission
  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    let locationFound = false;
    try {
      const result = await geocodeLocation(searchQuery.trim());
      console.log('📍 Geocoding result for', searchQuery, ':', result);
      
      if (result) {
        locationFound = true;
        console.log('✅ Calling onLocationChange with:', `${result.lat},${result.lon}`, result.name);
        onLocationChange(`${result.lat},${result.lon}`, result.name);
        setIsEditing(false);
        setSearchQuery('');
        console.log('✅ Location successfully set and editing closed');
      }
    } catch (error) {
      console.error('❌ Location search error:', error);
      // Only show alert if still in editing mode
      if (isEditingRef.current) {
        Alert.alert('Error', 'Failed to search for location.');
      }
    } finally {
      setIsSearching(false);
      // Only show "not found" alert if location wasn't found and still in editing mode
      if (!locationFound) {
        // Use setTimeout to ensure state updates have completed
        setTimeout(() => {
          // Double-check we're still in editing mode before showing alert
          if (isEditingRef.current) {
            console.log('⚠️ Showing "Location Not Found" alert');
            Alert.alert('Location Not Found', 'Could not find that location. Please try a different search.');
          } else {
            console.log('ℹ️ Skipping "Location Not Found" alert - user left editing mode');
          }
        }, 100);
      }
    }
  }, [searchQuery, onLocationChange]);

  // Get current location
  const handleGetCurrentLocation = useCallback(async () => {
    setIsGettingCurrentLocation(true);
    let locationFound = false;
    try {
      console.log('📍 Requesting current location...');
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('⚠️ Location permission denied');
        // Only show alert if still in editing mode
        if (isEditingRef.current) {
          Alert.alert('Permission Denied', 'Location permission is required to get your current location.');
        }
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;
      console.log('✅ Got coordinates:', latitude, longitude);

      // Reverse geocode to get city name
      const reverseGeocode = await Location.reverseGeocodeAsync({ latitude, longitude });
      let name = 'Current Location';
      if (reverseGeocode.length > 0) {
        const place = reverseGeocode[0];
        name = `${place.city || place.name || 'Unknown'}${place.region ? `, ${place.region}` : ''}`;
        console.log('✅ Reverse geocoded to:', name);
      }

      locationFound = true;
      console.log('✅ Calling onLocationChange with:', `${latitude},${longitude}`, name);
      onLocationChange(`${latitude},${longitude}`, name);
      setIsEditing(false);
      setSearchQuery('');
      console.log('✅ Current location successfully set and editing closed');
    } catch (error) {
      console.error('❌ Error getting current location:', error);
      // Only show error alert if location wasn't found and still in editing mode
      if (!locationFound && isEditingRef.current) {
        Alert.alert('Error', 'Failed to get current location.');
      }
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

