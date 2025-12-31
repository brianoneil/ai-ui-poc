/**
 * Landmark Suggestions
 * 
 * Utilities for suggesting local landmarks based on location.
 * Can be extended to use AI for more dynamic suggestions.
 */

/**
 * Common landmark database
 * Maps city names to notable landmarks
 */
const LANDMARK_DATABASE: Record<string, string[]> = {
  // USA - Major Cities
  'San Francisco': ['Golden Gate Bridge', 'Alcatraz Island', 'Fisherman\'s Wharf', 'Coit Tower', 'Lombard Street'],
  'Los Angeles': ['Hollywood Sign', 'Santa Monica Pier', 'Griffith Observatory', 'Venice Beach', 'The Getty'],
  'New York': ['Statue of Liberty', 'Central Park', 'Empire State Building', 'Brooklyn Bridge', 'Times Square'],
  'Chicago': ['Cloud Gate (The Bean)', 'Willis Tower', 'Navy Pier', 'Millennium Park', 'Art Institute'],
  'Miami': ['South Beach', 'Art Deco District', 'Vizcaya Museum', 'Little Havana', 'Bayside Marketplace'],
  'Seattle': ['Space Needle', 'Pike Place Market', 'Mount Rainier', 'Chihuly Garden', 'Museum of Pop Culture'],
  'Boston': ['Freedom Trail', 'Fenway Park', 'Boston Common', 'Quincy Market', 'Harvard University'],
  'Denver': ['Red Rocks Amphitheatre', 'Union Station', 'Denver Art Museum', 'Rocky Mountains', 'Larimer Square'],
  'Austin': ['Texas State Capitol', 'Lady Bird Lake', 'South Congress Avenue', 'Zilker Park', 'Barton Springs'],
  'Portland': ['Powell\'s Books', 'Multnomah Falls', 'Portland Japanese Garden', 'Pittock Mansion', 'Pioneer Courthouse Square'],
  'Las Vegas': ['The Strip', 'Bellagio Fountains', 'Fremont Street', 'Red Rock Canyon', 'High Roller'],
  'Phoenix': ['Camelback Mountain', 'Desert Botanical Garden', 'Papago Park', 'Heard Museum', 'South Mountain'],
  'San Diego': ['San Diego Zoo', 'Balboa Park', 'Coronado Beach', 'USS Midway', 'Gaslamp Quarter'],
  'Washington': ['National Mall', 'White House', 'Lincoln Memorial', 'Smithsonian', 'Capitol Building'],
  
  // International
  'London': ['Big Ben', 'Tower Bridge', 'Buckingham Palace', 'London Eye', 'Westminster Abbey'],
  'Paris': ['Eiffel Tower', 'Louvre Museum', 'Notre-Dame', 'Champs-Élysées', 'Arc de Triomphe'],
  'Tokyo': ['Tokyo Tower', 'Shibuya Crossing', 'Senso-ji Temple', 'Mount Fuji', 'Akihabara'],
  'Sydney': ['Sydney Opera House', 'Harbour Bridge', 'Bondi Beach', 'Taronga Zoo', 'The Rocks'],
  'Rome': ['Colosseum', 'Vatican City', 'Trevi Fountain', 'Pantheon', 'Spanish Steps'],
  'Barcelona': ['Sagrada Familia', 'Park Güell', 'La Rambla', 'Casa Batlló', 'Gothic Quarter'],
  'Dubai': ['Burj Khalifa', 'Palm Jumeirah', 'Dubai Mall', 'Burj Al Arab', 'Dubai Marina'],
  'Singapore': ['Marina Bay Sands', 'Gardens by the Bay', 'Sentosa Island', 'Merlion Park', 'Orchard Road'],
};

/**
 * Generic landmarks by region type
 */
const GENERIC_LANDMARKS: Record<string, string[]> = {
  coastal: ['Beach', 'Pier', 'Harbor', 'Boardwalk', 'Lighthouse'],
  mountain: ['Mountain Vista', 'Trail Head', 'Ski Resort', 'Alpine Meadow', 'Summit'],
  urban: ['Downtown District', 'City Center', 'Historic District', 'Main Street', 'Civic Center'],
  desert: ['Desert Park', 'Canyon', 'Rock Formation', 'Oasis', 'Sand Dunes'],
  tropical: ['Botanical Garden', 'Nature Reserve', 'Waterfall', 'Beach Resort', 'Lagoon'],
};

export interface LandmarkSuggestion {
  name: string;
  confidence: 'high' | 'medium' | 'low';
}

/**
 * Get landmark suggestions for a location
 * 
 * @param locationName Full location name (e.g., "San Francisco, CA, USA")
 * @param count Number of suggestions to return (default 3)
 * @returns Array of landmark suggestions
 */
export function getLandmarkSuggestions(
  locationName: string,
  count: number = 3
): LandmarkSuggestion[] {
  // Parse city name from location
  const parts = locationName.split(',').map(s => s.trim());
  const city = parts[0];
  
  // Check database for exact matches
  const exactMatch = Object.keys(LANDMARK_DATABASE).find(
    key => city.toLowerCase().includes(key.toLowerCase()) ||
           key.toLowerCase().includes(city.toLowerCase())
  );
  
  if (exactMatch) {
    return LANDMARK_DATABASE[exactMatch]
      .slice(0, count)
      .map(name => ({ name, confidence: 'high' as const }));
  }
  
  // Return generic urban landmarks as fallback
  return GENERIC_LANDMARKS.urban
    .slice(0, count)
    .map(name => ({ name, confidence: 'low' as const }));
}

/**
 * Get the most iconic landmark for a location
 * Useful when you only want one landmark
 */
export function getPrimaryLandmark(locationName: string): LandmarkSuggestion | null {
  const suggestions = getLandmarkSuggestions(locationName, 1);
  return suggestions[0] || null;
}

/**
 * Check if we have landmark data for a location
 */
export function hasLandmarkData(locationName: string): boolean {
  const parts = locationName.split(',').map(s => s.trim());
  const city = parts[0];
  
  return Object.keys(LANDMARK_DATABASE).some(
    key => city.toLowerCase().includes(key.toLowerCase()) ||
           key.toLowerCase().includes(city.toLowerCase())
  );
}

/**
 * Generate a prompt for AI-based landmark suggestions
 * Can be used when database doesn't have the location
 */
export function generateLandmarkPrompt(locationName: string): string {
  return `
Suggest 3 notable local landmarks or points of interest for ${locationName}.
These should be well-known places that visitors or locals would recognize.
Include a mix of natural, architectural, and cultural landmarks if possible.

Return as a simple list, one landmark per line.
`.trim();
}

