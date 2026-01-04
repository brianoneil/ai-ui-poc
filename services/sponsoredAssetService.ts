/**
 * Sponsored Asset Generation Service
 * Generates branded app backgrounds with configurable element placement
 * Uses Gemini for directive, placement-aware image generation
 */

import * as FileSystem from 'expo-file-system/legacy';

const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
const GEMINI_IMAGE_MODEL = 'gemini-3-pro-image-preview';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_IMAGE_MODEL}:generateContent`;

/**
 * Placement zones for elements in the image
 * Using a 3x3 grid system for precise placement control
 */
export type PlacementZone =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'middle-center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'
  | 'none'; // Don't include this element

/**
 * Zone descriptions for directive prompts to Gemini
 */
const ZONE_PROMPTS: Record<Exclude<PlacementZone, 'none'>, string> = {
  'top-left': 'in the TOP-LEFT corner of the image (upper third, left third)',
  'top-center': 'at the TOP-CENTER of the image (upper third, centered horizontally)',
  'top-right': 'in the TOP-RIGHT corner of the image (upper third, right third)',
  'middle-left': 'on the MIDDLE-LEFT side of the image (vertically centered, left third)',
  'middle-center': 'in the CENTER of the image (both horizontally and vertically centered)',
  'middle-right': 'on the MIDDLE-RIGHT side of the image (vertically centered, right third)',
  'bottom-left': 'in the BOTTOM-LEFT corner of the image (lower third, left third)',
  'bottom-center': 'at the BOTTOM-CENTER of the image (lower third, centered horizontally)',
  'bottom-right': 'in the BOTTOM-RIGHT corner of the image (lower third, right third)',
};

/**
 * Background style for areas without elements
 */
export type BackgroundStyle =
  | 'weather-scene'    // Contextual weather scene
  | 'gradient'         // Smooth gradient
  | 'abstract'         // Abstract patterns
  | 'minimalist'       // Clean, simple background
  | 'cityscape'        // City/urban background
  | 'nature';          // Natural landscape

const BACKGROUND_STYLE_DESCRIPTIONS: Record<BackgroundStyle, string> = {
  'weather-scene': 'a beautiful atmospheric sky and weather scene that reflects the current weather conditions (clouds, sun, rain, etc.) - focus on sky and atmosphere, not landscape features',
  'gradient': 'a smooth, modern gradient background with harmonious colors that reflect the weather and time of day',
  'abstract': 'an abstract pattern with flowing shapes and complementary colors - no representational elements',
  'minimalist': 'a clean, minimalist background with subtle textures and solid or soft gradient colors',
  'cityscape': 'an urban cityscape or architectural background appropriate to the location',
  'nature': 'a simple, subtle natural backdrop appropriate to the specific location (sky, clouds, or abstract natural colors) - avoid adding specific landscape features like rivers, lakes, mountains, or forests unless they directly relate to the location',
};

/**
 * Element configuration for sponsored assets
 */
export interface SponsoredAssetElement {
  type: 'sponsor' | 'cta' | 'alt-location' | 'weather' | 'location' | 'destination-view';
  placement: PlacementZone;
  content?: string; // Text content for CTA, location, etc.
  imageUri?: string; // Image URI for sponsor branding
  size?: 'small' | 'medium' | 'large'; // Relative size of the element
  viewStyle?: 'phone' | 'tv' | 'window'; // Display style for destination-view
}

/**
 * Weather context for sponsored asset generation
 */
export interface WeatherContext {
  temperature: number;
  condition: string;
  location: string;
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  isDay: boolean;
}

/**
 * Alternative location highlight
 */
export interface AlternativeLocation {
  name: string;
  distance?: string;
  highlight?: string; // Why visit this location
  weather?: {
    temperature: number;
    highTemp?: number;
    lowTemp?: number;
    condition: string;
    isDay?: boolean;
    dayOrNight?: 'D' | 'N';
    validTimeLocal?: string;
  };
}

/**
 * Configuration for sponsored asset generation
 */
export interface SponsoredAssetConfig {
  // Elements to include
  elements: SponsoredAssetElement[];
  
  // Background style for areas without elements
  backgroundStyle: BackgroundStyle;
  
  // Background focus (which location to represent)
  backgroundFocus?: 'current' | 'destination';
  
  // Time of day override
  timeOfDayOverride?: 'auto' | 'day' | 'night';
  
  // Weather context
  weather: WeatherContext;
  
  // Alternative locations (optional)
  alternativeLocations?: AlternativeLocation[];
  
  // Overall theme/mood
  mood?: string;
  
  // Color scheme preference
  colorScheme?: string;
  
  // Aspect ratio
  aspectRatio?: '9:16' | '16:9' | '1:1';
}

export interface SponsoredAssetResult {
  imageData: string; // Base64 encoded image
  mimeType: string;
  prompt: string;
  config: SponsoredAssetConfig;
}

/**
 * Load an image from URI and convert to base64
 */
async function loadImageFromUri(uri: string): Promise<{ data: string; mimeType: string } | null> {
  try {
    console.log('📸 Loading image from:', uri);
    
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    let mimeType = 'image/png';
    if (uri.toLowerCase().endsWith('.jpg') || uri.toLowerCase().endsWith('.jpeg')) {
      mimeType = 'image/jpeg';
    } else if (uri.toLowerCase().endsWith('.webp')) {
      mimeType = 'image/webp';
    }

    return { data: base64, mimeType };
  } catch (error) {
    console.error('Failed to load image:', error);
    return null;
  }
}

/**
 * Build directive placement instructions for Gemini
 */
function buildPlacementInstructions(elements: SponsoredAssetElement[]): string {
  const instructions: string[] = [];
  
  // Group elements by zone for better organization
  const elementsByZone = new Map<PlacementZone, SponsoredAssetElement[]>();
  elements.forEach(element => {
    if (element.placement !== 'none') {
      const zoneElements = elementsByZone.get(element.placement) || [];
      zoneElements.push(element);
      elementsByZone.set(element.placement, zoneElements);
    }
  });

  // Build instructions for each zone
  elementsByZone.forEach((zoneElements, zone) => {
    const zonePrompt = ZONE_PROMPTS[zone as Exclude<PlacementZone, 'none'>];
    const elementDescriptions = zoneElements
      .map(el => {
        switch (el.type) {
        case 'sponsor':
          return `sponsor branding (COPY EXACTLY from source image - DO NOT redraw or modify logos/text)${el.size ? ` (${el.size} size)` : ''}`;
        case 'cta':
            return `call-to-action text: "${el.content}"${el.size ? ` (${el.size} size)` : ''}`;
          case 'alt-location':
            return `alternative location suggestion${el.size ? ` (${el.size} size)` : ''}`;
          case 'weather':
            return `current weather information${el.size ? ` (${el.size} size)` : ''}`;
          case 'location':
            return `current location name: "${el.content}"${el.size ? ` (${el.size} size)` : ''}`;
          case 'destination-view':
            // This shouldn't appear in placement instructions as it's the base scene
            return null;
          default:
            return 'element';
        }
      })
      .filter(desc => desc !== null)
      .join(' and ');

    if (elementDescriptions) {
      instructions.push(`• Place ${elementDescriptions} ${zonePrompt}`);
    }
  });

  return instructions.join('\n');
}

/**
 * Build element content sections for the prompt
 */
function buildElementContent(config: SponsoredAssetConfig): string {
  const sections: string[] = [];

  config.elements.forEach(element => {
    if (element.placement === 'none') return;

    switch (element.type) {
      case 'sponsor':
        if (element.imageUri) {
          sections.push(`
SPONSOR BRANDING (CRITICAL - if source image provided):
The sponsor/brand image has been provided above. You MUST include it in the generated scene following these rules:

PRESERVATION REQUIREMENTS - TREAT AS SACRED:
1. Use the brand asset EXACTLY as it appears in the source image - same logos, same text, same imagery
2. DO NOT modify, alter, reimagine, redraw, or recreate any part of logos, brand names, or text content
3. All words, letters, symbols, and logo shapes must be reproduced CHARACTER-FOR-CHARACTER and SHAPE-FOR-SHAPE
4. Maintain the original proportions and spatial relationships between all elements
5. Think of this as TRACING or COPYING the brand elements - do not interpret or redesign
6. Preserve all colors, fonts, letter spacing, and design details from the original
7. If you cannot reproduce it exactly, use it as-is without modification

IMPORTANT MINDSET:
- Treat the brand asset like a photograph you're placing into the scene
- Do NOT treat it as a creative prompt or description to reinterpret
- You are TRANSFERRING the exact visual elements, not recreating them
- Imagine placing a sticker of the exact brand image into the scene

ART STYLE APPLICATION (ONLY FOR BACKGROUND/CONTEXT):
- The SCENE around the brand can match the overall artistic style
- The brand asset itself should maintain its visual integrity
- Example: If cartoon style, the environment can be cartoon but brand stays true to source
- Surface texture or lighting may adapt, but logos/text stay exact

PLACEMENT:
- Position the brand asset prominently but naturally within the scene
- Integrate it as a cohesive part of the composition (on signage, displays, surfaces, etc.)
- Include the brand asset ONLY ONCE - do not repeat it
- Size: ${element.size || 'medium'}`);
        }
        break;

      case 'cta':
        if (element.content) {
          sections.push(`
CALL-TO-ACTION:
- Text: "${element.content}"
- Make it eye-catching and prominent
- Use contrasting colors for visibility
- Include a subtle button or banner design
- Size: ${element.size || 'medium'}`);
        }
        break;

      case 'alt-location':
        if (config.alternativeLocations && config.alternativeLocations.length > 0) {
          const loc = config.alternativeLocations[0];
          const hasDestinationView = config.elements.some(el => el.type === 'destination-view');
          sections.push(`
ALTERNATIVE LOCATION WEATHER BUG:
Location: ${loc.name}${loc.distance ? ` (${loc.distance})` : ''}
${loc.weather ? `Current: ${Math.round(loc.weather.temperature)}°F
Condition: ${loc.weather.condition}` : ''}

DESIGN AS A SMALL, COMPACT CIRCULAR WEATHER BUG:
- SMALL CIRCULAR shape with solid dark blue/navy background
- White text on the dark background
- COMPACT SIZE - this should be a subtle UI element, not dominating
- Location name in SHORT FORM at TOP (e.g., "CANCUN", "MIAMI", "VEGAS") - small text
- Weather icon on the LEFT side (sun ☀️, cloud ☁️, rain 🌧️, etc.) - small icon
- Temperature on the RIGHT side with degree symbol (e.g., "80°") - prominent but compact
- Clean, modern, minimalist design
- Professional and easy to read despite small size
- Tight, space-efficient layout
- Overall diameter should be SMALL (think corner badge/widget size)
${hasDestinationView ? '\n- This weather bug should be visible and naturally integrated into the scene\n- Could be near the device/view showing the destination or in a corner of the composition\n- Should be noticeable but not intrusive' : ''}

STYLE REFERENCE:
Create a small circular badge similar to a compact weather widget with:
- Dark blue/navy circular background (#2C4F6F or similar)
- White uppercase text for location name (small, centered at top)
- Small weather icon or emoji on left
- Temperature number with ° on right (readable but compact)
- Balanced, symmetrical layout within a SMALL circle
- Modern, clean aesthetic
- Size should be subtle - think "corner badge" not "main element"`);
        }
        break;

      case 'weather':
        sections.push(`
CURRENT WEATHER:
- Temperature: ${config.weather.temperature}°F
- Condition: ${config.weather.condition}
- Include weather icon or visual indicator (optional, if it fits naturally)
- Clear, readable typography
- Integrate naturally into the composition
- Size: ${element.size || 'medium'}`);
        break;

      case 'location':
        if (element.content) {
          sections.push(`
LOCATION NAME:
- Text: "${element.content}"
- Display prominently with location pin icon
- Clear typography, easily readable
- Size: ${element.size || 'medium'}`);
        }
        break;

      case 'destination-view':
        // Destination view is handled as the base scene, not as a separate element
        // Skip adding it to element content
        break;
    }
  });

  return sections.join('\n');
}

/**
 * Build integrated scene description when destination view is enabled
 */
function buildIntegratedSceneBackground(
  config: SponsoredAssetConfig,
  destinationViewElement: SponsoredAssetElement,
  focalTimeOfDay?: string
): string {
  const loc = config.alternativeLocations?.[0];
  if (!loc) return '';

  const viewStyle = destinationViewElement.viewStyle || 'phone';
  const useDestinationFocus = config.backgroundFocus === 'destination';
  const timeContext = focalTimeOfDay || config.weather.timeOfDay;
  
  let sceneDescription = '';
  
  switch (viewStyle) {
    case 'phone':
      sceneDescription = `INTEGRATED SCENE - PHONE VIEW:
Create a complete, cohesive scene of someone ${useDestinationFocus ? `in ${loc.name}` : `in ${config.weather.location} viewing ${loc.name} on their phone`}.

ENTIRE IMAGE COMPOSITION:
${useDestinationFocus ? `- Setting: ${loc.name} as a travel destination - show what makes it appealing
- Background should highlight ${loc.name}'s iconic features and atmosphere
- Aspirational travel photography aesthetic
- Someone using their phone to capture/share the ${loc.name} experience
- Phone screen could show travel content, photos, or social media about ${loc.name}` : `- Setting: A relatable environment in ${config.weather.location} (café, living room, balcony, etc.)
- Current location weather: ${config.weather.condition}, ${config.weather.temperature}°F, ${config.weather.timeOfDay}
- Someone holding/viewing their phone showing ${loc.name}
- Visible environmental context: windows, furniture, or views showing ${config.weather.location}`}
- Phone screen displays beautiful imagery of ${loc.name}${loc.weather ? ` (${loc.weather.condition}, ${Math.round(loc.weather.temperature)}°F)` : ''}
- Natural lighting matching ${timeContext} (${useDestinationFocus ? 'destination' : 'current'} time)
- Professional ${useDestinationFocus ? 'travel' : 'lifestyle'} photography style
- The phone is prominent but naturally integrated into the scene`;
      break;
      
    case 'tv':
      sceneDescription = `INTEGRATED SCENE - TV VIEW:
Create a complete, cohesive scene of a TV ${useDestinationFocus ? `at a vacation property in ${loc.name}` : `in ${config.weather.location} displaying ${loc.name}`}.

ENTIRE IMAGE COMPOSITION:
${useDestinationFocus ? `- Setting: Vacation rental or resort accommodation in ${loc.name}
- Background through windows/balcony shows ${loc.name}'s appealing features and atmosphere
- Highlight what makes ${loc.name} desirable as a travel destination
- TV might show local content, travel guides, or destination highlights
- Aspirational vacation lifestyle aesthetic
- Interior suggests comfortable, upscale vacation accommodation` : `- Setting: Living room, balcony, or cozy interior space in ${config.weather.location}
- Current location weather VISIBLE through windows/balcony: ${config.weather.condition}, ${config.weather.temperature}°F
- CRITICAL: Include window or balcony view showing ${config.weather.location} outside to create contrast
- Creates "dreaming of there while stuck here" feeling`}
- Time: ${timeContext} (lighting should match ${useDestinationFocus ? 'destination' : 'current'} time)
- Modern TV/screen showing beautiful imagery of ${loc.name}${loc.weather ? ` (${loc.weather.condition}, ${Math.round(loc.weather.temperature)}°F)` : ''}
- Interior elements: couch, coffee table, plants, etc. (tasteful and minimal)
- Natural depth and perspective - TV is part of a real room
- Professional ${useDestinationFocus ? 'travel/vacation rental' : 'interior/lifestyle'} photography`;
      break;
      
    case 'window':
      sceneDescription = `INTEGRATED SCENE - AIRPLANE WINDOW:
Create a complete, cohesive scene from inside an airplane approaching ${loc.name}.

ENTIRE IMAGE COMPOSITION:
- Setting: Inside airplane cabin looking out window
- Airplane window showing ${useDestinationFocus ? 'stunning aerial approach view' : 'aerial view'} of ${loc.name}
${useDestinationFocus ? `- Highlight what makes ${loc.name} visually striking from above
- Show iconic landscapes, coastlines, or features that define ${loc.name} as a destination
- The view should evoke excitement about arriving at this travel destination
- Aspirational travel moment - the joy of approaching your vacation spot` : ''}
- Destination visible through window: ${loc.name}${loc.weather ? ` with ${loc.weather.condition}` : ''}
- Subtle cabin interior elements: seat edge, tray table, subtle reflections
- Natural airplane cabin lighting
- Window frame clearly visible with rounded corners
- Professional travel photography perspective
- Captures anticipation and excitement of arrival`;
      break;
  }
  
  return sceneDescription;
}

/**
 * Generate a sponsored asset with configurable element placement
 */
export async function generateSponsoredAsset(
  config: SponsoredAssetConfig
): Promise<SponsoredAssetResult> {
  if (!GEMINI_API_KEY) {
    throw new Error('Gemini API key not configured');
  }

  console.log('🎨 Generating sponsored asset...');
  console.log('Background style:', config.backgroundStyle);
  console.log('Elements count:', config.elements.length);

  try {
    const parts: any[] = [];

    // Load sponsor image if provided
    let sponsorImage = null;
    const sponsorElement = config.elements.find(el => el.type === 'sponsor' && el.imageUri);
    if (sponsorElement?.imageUri) {
      sponsorImage = await loadImageFromUri(sponsorElement.imageUri);
      if (sponsorImage) {
        parts.push({
          inlineData: {
            mimeType: sponsorImage.mimeType,
            data: sponsorImage.data,
          }
        });
        console.log('✅ Sponsor image loaded');
      }
    }

    // Check if destination view is enabled - this changes the entire composition
    const destinationViewElement = config.elements.find(el => el.type === 'destination-view');
    const hasDestinationView = !!destinationViewElement;

    if (hasDestinationView) {
      console.log(`🎬 Using integrated scene composition: ${destinationViewElement?.viewStyle || 'phone'}`);
    }
    
    // Determine which location to focus the background on
    const useDestinationFocus = config.backgroundFocus === 'destination' && 
                                 config.alternativeLocations && 
                                 config.alternativeLocations.length > 0;
    
    if (useDestinationFocus) {
      console.log(`🌍 Background focused on destination: ${config.alternativeLocations![0].name}`);
      if (config.alternativeLocations![0].weather) {
        console.log(`   Weather: ${config.alternativeLocations![0].weather.condition}, ${config.alternativeLocations![0].weather.temperature}°F`);
      }
    }
    
    // Determine focal location and weather for background
    const focalLocation = useDestinationFocus 
      ? config.alternativeLocations![0].name 
      : config.weather.location;
    
    const focalWeather = useDestinationFocus && config.alternativeLocations![0].weather
      ? {
          condition: config.alternativeLocations![0].weather.condition,
          temperature: config.alternativeLocations![0].weather.temperature,
        }
      : {
          condition: config.weather.condition,
          temperature: config.weather.temperature,
        };
    
    // Determine time of day for destination using actual weather data or override
    let focalTimeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
    let focalIsDay: boolean;
    
    // Check for manual override first
    if (config.timeOfDayOverride === 'day') {
      focalTimeOfDay = 'afternoon';
      focalIsDay = true;
      console.log('☀️ Time of day override: DAY (afternoon, bright)');
    } else if (config.timeOfDayOverride === 'night') {
      focalTimeOfDay = 'night';
      focalIsDay = false;
      console.log('🌙 Time of day override: NIGHT (dark, moody)');
    } else if (useDestinationFocus && config.alternativeLocations![0].weather?.validTimeLocal) {
      // Parse the actual local time at the destination
      const destTime = new Date(config.alternativeLocations![0].weather.validTimeLocal);
      const hour = destTime.getHours();
      
      // Determine time of day based on destination's local hour
      if (hour >= 5 && hour < 12) {
        focalTimeOfDay = 'morning';
      } else if (hour >= 12 && hour < 17) {
        focalTimeOfDay = 'afternoon';
      } else if (hour >= 17 && hour < 21) {
        focalTimeOfDay = 'evening';
      } else {
        focalTimeOfDay = 'night';
      }
      
      focalIsDay = config.alternativeLocations![0].weather.isDay ?? (hour >= 6 && hour < 20);
      
      console.log(`⏰ Destination time (AUTO): ${destTime.toLocaleTimeString()} (${focalTimeOfDay}, ${focalIsDay ? 'day' : 'night'})`);
    } else {
      // Fallback to current location time
      focalTimeOfDay = config.weather.timeOfDay;
      focalIsDay = config.weather.isDay;
      console.log(`⏰ Current location time (AUTO): ${focalTimeOfDay}, ${focalIsDay ? 'day' : 'night'}`);
    }

    // Build the comprehensive, directive prompt
    const backgroundDesc = hasDestinationView 
      ? buildIntegratedSceneBackground(config, destinationViewElement!, focalTimeOfDay)
      : BACKGROUND_STYLE_DESCRIPTIONS[config.backgroundStyle];
    
    // Filter out destination-view from placement instructions since it's now the base scene
    const elementsForPlacement = hasDestinationView 
      ? config.elements.filter(el => el.type !== 'destination-view')
      : config.elements;
    
    const placementInstructions = buildPlacementInstructions(elementsForPlacement);
    const elementContent = buildElementContent(config);
    
    const prompt = `${sponsorImage ? '⚠️ CRITICAL: A sponsor/brand image has been provided above. You MUST use the brand asset EXACTLY as shown - DO NOT redraw, reimagine, or recreate ANY part of the logos or text. Copy them CHARACTER-FOR-CHARACTER and SHAPE-FOR-SHAPE. Think of it as TRACING or placing a STICKER - not as a creative prompt to reinterpret. The brand elements are SACRED and must be transferred exactly as they appear in the source image.\n\n' : ''}Create a high-quality ${hasDestinationView ? 'integrated scene' : 'app background image'} ${useDestinationFocus ? `focused on ${focalLocation} as a travel destination` : `for ${focalLocation} (current location)`} during ${focalTimeOfDay}.

${hasDestinationView ? 'BASE SCENE (CRITICAL):' : 'BACKGROUND (CRITICAL):'}
${hasDestinationView ? backgroundDesc : `Create ${backgroundDesc} that fills the ENTIRE image.
${useDestinationFocus ? `
- Scene represents ${focalLocation} AS A TRAVEL DESTINATION
- Show what makes ${focalLocation} appealing and desirable to visit
- Highlight iconic or signature elements that define ${focalLocation} as a vacation spot
- Create an ASPIRATIONAL atmosphere - this should make viewers want to visit
- Consider what travelers seek in ${focalLocation}: beaches, culture, adventure, relaxation, etc.
- Professional travel photography aesthetic` : `- Scene represents ${focalLocation} (current location)`}
- Weather: ${focalWeather.condition}, ${focalWeather.temperature}°F
- Time: ${focalTimeOfDay} (${focalIsDay ? 'daytime' : 'nighttime'})
- Location atmosphere and context: ${focalLocation}
${config.mood ? `- Mood: ${config.mood}` : ''}
${config.colorScheme ? `- Color scheme: ${config.colorScheme}` : ''}
- The background should be visible in ALL areas of the image, including where no elements are placed
${useDestinationFocus ? '- Focus on the destination experience, not just generic scenery' : `- IMPORTANT: Keep the background simple and contextual to ${focalLocation}. Do NOT add random landscape features like rivers, lakes, or mountains unless they are a defining characteristic of this specific location`}`}

${placementInstructions ? `ELEMENT PLACEMENT:
Using a 3x3 grid system (top/middle/bottom × left/center/right) as a general guide, place elements as follows:
${placementInstructions}

These elements should be naturally integrated into the ${hasDestinationView ? 'scene' : 'background'} where they make sense visually.` : ''}

ELEMENT CONTENT AND STYLING:
${elementContent}

DESIGN REQUIREMENTS:
${hasDestinationView ? '1. INTEGRATED COMPOSITION: Create a complete scene where everything feels cohesive and natural' : '1. PLACEMENT: Use the grid system as a guide for element placement'}
2. NATURAL INTEGRATION: Elements should feel like part of the ${hasDestinationView ? 'scene' : 'design'}, not awkwardly placed or floating
3. READABILITY: Text should be clear and readable with good contrast
4. PROFESSIONAL QUALITY: High-quality, polished result
5. COHESIVE AESTHETIC: All elements should work together visually
6. ${sponsorImage ? 'BRAND PRESERVATION (CRITICAL): COPY the brand asset EXACTLY as shown in source image - DO NOT redraw, redesign, or reinterpret. Transfer it CHARACTER-FOR-CHARACTER and SHAPE-FOR-SHAPE like tracing. Logos and text are UNTOUCHABLE.' : 'Clean composition'}
7. ${hasDestinationView ? 'REALISTIC: The image should look like a real photograph' : 'LOCATION-APPROPRIATE: Keep elements relevant to the location context'}

LAYOUT GUIDANCE:
- Top zones: Good for headers, branding, location
- Middle zones: Good for CTAs, focal points
- Bottom zones: Good for secondary info, alternative locations
- Keep important elements away from screen edges (safe zones)
${hasDestinationView ? '\n- ALL ELEMENTS must feel naturally integrated into the scene, not floating on top\n- The entire image should be a cohesive, realistic composition' : ''}

${sponsorImage ? '\n🚨 FINAL CRITICAL REMINDER - BRAND ASSET PRESERVATION:\nThe brand image provided above is REFERENCE MATERIAL that must be COPIED EXACTLY:\n- DO NOT redraw, redesign, reimagine, or recreate ANY logos\n- DO NOT modify ANY text or letters - copy CHARACTER-FOR-CHARACTER\n- DO NOT change shapes, colors, or proportions\n- Think of it as TRACING or placing a STICKER - exact transfer only\n- Treat logos and text as SACRED - they are untouchable\n- You are COPYING, not INTERPRETING\n\nIf you cannot copy it exactly, include it as-is without any modifications.\n' : ''}
Generate a beautiful, professional ${hasDestinationView ? 'integrated scene composition' : 'app background'} with ${hasDestinationView ? 'all elements naturally integrated into the scene' : 'the specified elements placed naturally'}.`;

    parts.push({ text: prompt });

    const requestBody = {
      contents: [{
        parts: parts
      }],
      generationConfig: {
        responseModalities: ["Text", "Image"],
        temperature: sponsorImage ? 0.5 : 0.7, // Lower temperature for better brand accuracy
        imageConfig: {
          aspectRatio: config.aspectRatio || "9:16"
        }
      }
    };

    console.log('Calling Gemini API...');
    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    console.log('Response status:', response.status);

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Gemini API error:', errorData);
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    const candidate = data.candidates?.[0];
    const responseParts = candidate?.content?.parts || [];
    const imagePart = responseParts.find((part: any) => part.inlineData);

    if (!imagePart?.inlineData) {
      console.error('No image data in response');
      throw new Error('No image data in response');
    }

    const imageSize = imagePart.inlineData.data.length;
    console.log(`✅ Sponsored asset generated! (${Math.round(imageSize / 1024)}KB)`);

    return {
      imageData: imagePart.inlineData.data,
      mimeType: imagePart.inlineData.mimeType || 'image/png',
      prompt,
      config,
    };
  } catch (error) {
    console.error('❌ Failed to generate sponsored asset:', error);
    throw error;
  }
}

/**
 * Helper to create a default sponsored asset configuration
 */
export function createDefaultSponsoredAssetConfig(
  weather: WeatherContext
): SponsoredAssetConfig {
  return {
    elements: [
      {
        type: 'location',
        placement: 'top-left',
        content: weather.location,
        size: 'medium',
      },
      {
        type: 'weather',
        placement: 'top-right',
        size: 'small',
      },
    ],
    backgroundStyle: 'weather-scene',
    weather,
    aspectRatio: '9:16',
  };
}

/**
 * Generate a contextual CTA using AI based on weather and destinations
 */
export async function generateContextualCTA(params: {
  currentLocation: string;
  currentWeather: WeatherContext;
  alternativeLocation?: AlternativeLocation;
  mood?: string;
  brandContext?: string;
}): Promise<string> {
  const OPENROUTER_API_KEY = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  
  if (!OPENROUTER_API_KEY) {
    throw new Error('OpenRouter API key not configured');
  }

  const {
    currentLocation,
    currentWeather,
    alternativeLocation,
    mood,
    brandContext,
  } = params;

  console.log('🎯 Generating contextual CTA...');
  console.log(`   Current: ${currentLocation} - ${currentWeather.condition}, ${currentWeather.temperature}°F`);
  if (alternativeLocation) {
    console.log(`   Alternative: ${alternativeLocation.name}${alternativeLocation.distance ? ` (${alternativeLocation.distance})` : ''}`);
  }

  try {
    const systemPrompt = `You are a creative copywriter specializing in contextual, weather-aware calls-to-action (CTAs) for travel and destination marketing.

Your task is to analyze the current weather conditions and create a compelling, short CTA that encourages users to consider an alternative destination.

ANALYSIS APPROACH:
1. Evaluate if current weather conditions are favorable or unfavorable
2. Compare to the alternative destination (if provided)
3. Create a CTA that:
   - Acknowledges the current situation subtly (without being too negative)
   - Presents the alternative as an opportunity or inspiration
   - Uses weather as a motivator (e.g., rain can inspire dreams of sunny beaches)
   - Is emotionally compelling and action-oriented

CTA GUIDELINES:
- Length: 8-15 words maximum (very short and punchy)
- Tone: Inspirational, positive, aspirational
- Style: Poetic but clear, evocative but action-oriented
- Avoid: Being too literal, complaining about weather, hard selling
- Include: Emotional appeal, sense of possibility, subtle call to action

EXAMPLES:
- Rainy day, beach destination: "Great vacations are inspired by falling rain."
- Cold weather, warm destination: "Every snowflake is a reason to dream of sunshine."
- Hot weather, cool destination: "Escape the heat. Embrace the altitude."
- Perfect weather, different experience: "Today's perfect. Tomorrow could be paradise."`;

    const userPrompt = `Current Location: ${currentLocation}
Current Weather: ${currentWeather.condition}, ${currentWeather.temperature}°F
Time of Day: ${currentWeather.timeOfDay}
Is Daytime: ${currentWeather.isDay}
${alternativeLocation ? `\nAlternative Destination: ${alternativeLocation.name}${alternativeLocation.distance ? ` (${alternativeLocation.distance} away)` : ''}${alternativeLocation.highlight ? `\nHighlight: ${alternativeLocation.highlight}` : ''}` : ''}
${mood ? `\nDesired Mood: ${mood}` : ''}
${brandContext ? `\nBrand Context: ${brandContext}` : ''}

Generate a compelling CTA (8-15 words) that:
1. Considers whether current weather is favorable or unfavorable
2. Creates desire for the alternative destination
3. Uses weather as inspiration or motivation
4. Is emotionally resonant and action-oriented

CTA:`;

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'HTTP-Referer': 'https://weather.brainivy.com',
        'X-Title': 'Weather AI POC',
      },
      body: JSON.stringify({
        model: 'anthropic/claude-3.5-sonnet',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.9, // Higher temperature for more creative CTAs
        max_tokens: 50,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('OpenRouter API error:', errorData);
      throw new Error(`OpenRouter API error: ${response.status}`);
    }

    const data = await response.json();
    const cta = data.choices?.[0]?.message?.content?.trim();

    if (!cta) {
      throw new Error('No CTA generated');
    }

    console.log('✅ CTA generated:', cta);
    return cta;
  } catch (error) {
    console.error('❌ Failed to generate CTA:', error);
    throw error;
  }
}

