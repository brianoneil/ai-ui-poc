import { getHolidayTheme, getImageStyle, HOLIDAY_NAMES, HolidayTheme, ImageStyle, setHolidayTheme, setImageStyle, STYLE_NAMES } from '@/services/geminiImageService';
import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ImageSettingsSheetProps {
  visible: boolean;
  onClose: () => void;
}

// All available styles in order
const STYLES: ImageStyle[] = ['realistic', 'caricature', 'cartoon', 'watercolor', 'anime', 'chalkboard'];

// All available holiday themes
const HOLIDAYS: HolidayTheme[] = ['none', 'auto', 'christmas', 'halloween', 'thanksgiving', 'newyear', 'valentines', 'easter'];

/**
 * Settings sheet for image generation options
 * Slides up from the bottom
 */
export function ImageSettingsSheet({ visible, onClose }: ImageSettingsSheetProps) {
  const [currentStyle, setCurrentStyleState] = useState<ImageStyle>(getImageStyle());
  const [currentHoliday, setCurrentHolidayState] = useState<HolidayTheme>(getHolidayTheme());
  const insets = useSafeAreaInsets();

  const handleStyleChange = (style: ImageStyle) => {
    setCurrentStyleState(style);
    setImageStyle(style);
  };

  const handleHolidayChange = (holiday: HolidayTheme) => {
    setCurrentHolidayState(holiday);
    setHolidayTheme(holiday);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <TouchableOpacity 
        style={styles.overlay} 
        activeOpacity={1} 
        onPress={onClose}
      >
        <TouchableOpacity 
          activeOpacity={1} 
          style={[styles.sheetContainer, { paddingBottom: insets.bottom + 20 }]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Image Settings</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Image Style Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Image Style</Text>
              <View style={styles.optionsGrid}>
                {STYLES.map((style) => (
                  <TouchableOpacity
                    key={style}
                    style={[
                      styles.optionButton,
                      currentStyle === style && styles.optionButtonActive
                    ]}
                    onPress={() => handleStyleChange(style)}
                  >
                    <Text style={[
                      styles.optionText,
                      currentStyle === style && styles.optionTextActive
                    ]}>
                      {STYLE_NAMES[style]}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Holiday Theme Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Holiday Theme</Text>
              <View style={styles.optionsGrid}>
                {HOLIDAYS.map((holiday) => (
                  <TouchableOpacity
                    key={holiday}
                    style={[
                      styles.optionButton,
                      currentHoliday === holiday && styles.optionButtonActive
                    ]}
                    onPress={() => handleHolidayChange(holiday)}
                  >
                    <Text style={[
                      styles.optionText,
                      currentHoliday === holiday && styles.optionTextActive
                    ]}>
                      {HOLIDAY_NAMES[holiday]}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: '#666',
  },
  content: {
    padding: 20,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  optionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#0051D5',
  },
  optionText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  optionTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
});

