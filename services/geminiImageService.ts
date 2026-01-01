/**
 * Gemini Image Generation Service
 * Uses Gemini 3 Pro Image to generate weather scene images with various artistic styles
 */

import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';

const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
const GEMINI_IMAGE_MODEL = 'gemini-3-pro-image-preview';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_IMAGE_MODEL}:generateContent`;

// Available image styles
export type ImageStyle =
  | 'realistic'
  | 'caricature'
  | 'cartoon'
  | 'watercolor'
  | 'anime'
  | 'chalkboard';

// Style descriptions for prompts
const STYLE_PROMPTS: Record<ImageStyle, string> = {
  realistic: 'photorealistic, highly detailed, natural lighting, professional photography',
  caricature: 'exaggerated caricature style with oversized features, humorous proportions, bold outlines, playful and whimsical',
  cartoon: 'vibrant cartoon style, bold colors, clean lines, simplified shapes, fun and cheerful',
  watercolor: 'soft watercolor painting style, gentle brush strokes, flowing colors, artistic and dreamy',
  anime: 'anime/manga style, expressive eyes, dynamic poses, vibrant colors, Japanese animation aesthetic',
  chalkboard: 'chalkboard art style with chalk textures, hand-drawn appearance, white and colored chalk on dark slate background, rustic and nostalgic feel, casual handwriting and illustrations',
};

// Style display names
export const STYLE_NAMES: Record<ImageStyle, string> = {
  realistic: 'Realistic 📸',
  caricature: 'Caricature 🎭',
  cartoon: 'Cartoon 🎨',
  watercolor: 'Watercolor 🖌️',
  anime: 'Anime ✨',
  chalkboard: 'Chalkboard 🖍️',
};

// Available holiday themes
export type HolidayTheme =
  | 'none'
  | 'auto'
  | 'christmas'
  | 'halloween'
  | 'thanksgiving'
  | 'newyear'
  | 'valentines'
  | 'easter';

// Holiday theme descriptions for prompts
// IMPORTANT: These should add decorative elements that fit the actual weather, not override it
const HOLIDAY_PROMPTS: Record<HolidayTheme, string> = {
  none: '',
  auto: '', // Will be determined based on current date
  christmas: 'Add Christmas/winter holiday decorations that are appropriate for the actual weather conditions (e.g., if warm/sunny: palm trees with Christmas lights, outdoor decorations; if cold/snowy: traditional winter decorations). Include festive lights, Christmas trees or decorations, red and green colors, holiday ornaments. DO NOT add snow or winter weather if the actual conditions are warm.',
  halloween: 'Add Halloween decorations appropriate for the weather (pumpkins, jack-o-lanterns, spooky decorations, orange and black colors, autumn leaves if appropriate for the climate). Keep the actual weather conditions unchanged.',
  thanksgiving: 'Add Thanksgiving decorative elements (autumn harvest displays, cornucopia, fall decorations, warm colors). Adapt the decorations to fit the actual weather and climate. Keep the actual weather conditions unchanged.',
  newyear: 'Add New Year celebration elements (fireworks in the sky, party decorations, festive atmosphere, celebratory elements). Keep the actual weather conditions unchanged.',
  valentines: 'Add Valentine\'s Day decorative elements (hearts, romantic decorations, pink and red colors, love-themed ornaments). Keep the actual weather conditions unchanged.',
  easter: 'Add Easter decorations (Easter eggs, bunnies, spring decorations, pastel colors). Adapt to the actual weather and climate. Keep the actual weather conditions unchanged.',
};

// Holiday display names
export const HOLIDAY_NAMES: Record<HolidayTheme, string> = {
  none: 'None',
  auto: 'Auto 🗓️',
  christmas: 'Christmas 🎄',
  halloween: 'Halloween 🎃',
  thanksgiving: 'Thanksgiving 🦃',
  newyear: 'New Year 🎆',
  valentines: 'Valentine\'s 💝',
  easter: 'Easter 🐰',
};

// Current selected style and holiday
let currentStyle: ImageStyle = 'realistic';
let currentHoliday: HolidayTheme = 'none';

/**
 * Set the image generation style
 */
export function setImageStyle(style: ImageStyle) {
  currentStyle = style;
  console.log(`🎨 Switched to ${STYLE_NAMES[style]} style`);
}

/**
 * Get the current image style
 */
export function getImageStyle(): ImageStyle {
  return currentStyle;
}

/**
 * Set the holiday theme
 */
export function setHolidayTheme(holiday: HolidayTheme) {
  currentHoliday = holiday;
  console.log(`🎉 Switched to ${HOLIDAY_NAMES[holiday]} holiday theme`);
}

/**
 * Get the current holiday theme
 */
export function getHolidayTheme(): HolidayTheme {
  return currentHoliday;
}

/**
 * Auto-detect holiday based on current date
 */
function getAutoHoliday(): HolidayTheme {
  const now = new Date();
  const month = now.getMonth() + 1; // 1-12
  const day = now.getDate();

  // Christmas season (Dec 1 - Dec 31)
  if (month === 12) {
    return 'christmas';
  }

  // Halloween season (Oct 15 - Oct 31)
  if (month === 10 && day >= 15) {
    return 'halloween';
  }

  // Thanksgiving (November)
  if (month === 11) {
    return 'thanksgiving';
  }

  // Valentine's Day (Feb 1 - Feb 14)
  if (month === 2 && day <= 14) {
    return 'valentines';
  }

  // Easter season (March 15 - April 30)
  if ((month === 3 && day >= 15) || (month === 4)) {
    return 'easter';
  }

  return 'none';
}

// Source image to extract elements from and incorporate into generated scenes
const SOURCE_IMAGE_PATH = require('@/assets/images/SCR-20251223-suol.png');

export interface ImageGenerationResult {
  imageData: string; // Base64 encoded image
  mimeType: string;
  prompt: string;
}

/**
 * Load and convert the source image to base64
 * This image will be analyzed by Gemini to extract elements for incorporation
 */
async function loadSourceImage(): Promise<{ data: string; mimeType: string } | null> {
  try {
    // Load the asset
    const asset = Asset.fromModule(SOURCE_IMAGE_PATH);
    await asset.downloadAsync();

    if (!asset.localUri) {
      console.error('Failed to load source image: no local URI');
      return null;
    }

    // Read the file as base64
    const base64 = await FileSystem.readAsStringAsync(asset.localUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return {
      data: base64,
      mimeType: 'image/png',
    };
  } catch (error) {
    console.error('Failed to load source image:', error);
    return null;
  }
}

/**
 * Load a custom image from URI and convert to base64
 */
async function loadCustomImage(uri: string): Promise<{ data: string; mimeType: string } | null> {
  try {
    console.log('📸 Loading custom image from:', uri);
    
    // Read the file as base64
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // Determine mime type from URI
    let mimeType = 'image/png';
    if (uri.toLowerCase().endsWith('.jpg') || uri.toLowerCase().endsWith('.jpeg')) {
      mimeType = 'image/jpeg';
    } else if (uri.toLowerCase().endsWith('.webp')) {
      mimeType = 'image/webp';
    }

    return {
      data: base64,
      mimeType,
    };
  } catch (error) {
    console.error('Failed to load custom image:', error);
    return null;
  }
}

/**
 * Generate an image using Gemini 3 Pro Image
 * @param prompt - The text prompt describing the image to generate
 * @param customImageUri - Optional custom image URI to use instead of default source image
 * @param artStyle - Optional art style to use (overrides currentStyle)
 * @returns Base64 encoded image data
 */
export async function generateImage(prompt: string, customImageUri?: string, artStyle?: ImageStyle): Promise<ImageGenerationResult> {
  if (!GEMINI_API_KEY) {
    throw new Error('Gemini API key not configured. Please add EXPO_PUBLIC_GEMINI_API_KEY to your .env file');
  }

  console.log('🎨 Generating image with Gemini 3 Pro Image (with source image elements)...');
  console.log('Prompt:', prompt.substring(0, 100) + '...');

  try {
    // Load the source image to extract elements from
    console.log('📸 Loading source image...');
    const sourceImage = customImageUri 
      ? await loadCustomImage(customImageUri)
      : await loadSourceImage();

    // Build the parts array - include source image if available
    const parts: any[] = [];

    // Get the style prompt (use provided artStyle or current global style)
    const styleToUse = artStyle || currentStyle;
    const stylePrompt = STYLE_PROMPTS[styleToUse];
    console.log(`🎨 Using ${STYLE_NAMES[styleToUse]} art style`);

    // Get the holiday prompt (auto-detect if needed)
    const activeHoliday = currentHoliday === 'auto' ? getAutoHoliday() : currentHoliday;
    const holidayPrompt = HOLIDAY_PROMPTS[activeHoliday];
    if (holidayPrompt) {
      console.log(`🎉 Using ${HOLIDAY_NAMES[activeHoliday]} holiday theme`);
    }

    if (sourceImage) {
      console.log('✅ Source image loaded, will extract elements for incorporation');
      // Add the source image first
      parts.push({
        inlineData: {
          mimeType: sourceImage.mimeType,
          data: sourceImage.data,
        }
      });
      // Add enhanced prompt that instructs to extract and incorporate ALL major elements, style, AND holiday theme
      const fullPrompt = holidayPrompt
        ? `Analyze the provided source image and identify ALL major visual elements (objects, characters, buildings, landscape features, etc.). Then generate: ${prompt}\n\nHOLIDAY DECORATIONS: ${holidayPrompt}\n\nSTYLE: Create this image in a ${stylePrompt} style.\n\nCRITICAL INSTRUCTIONS:\n1. The WEATHER CONDITIONS described in the prompt are ABSOLUTE and must be depicted accurately (temperature, precipitation, sky conditions, etc.)\n2. You MUST use ALL major elements from the source image in the generated weather scene\n3. Holiday decorations should ONLY be added as decorative elements that fit the actual weather - DO NOT change the weather to match the holiday\n4. Example: If it's sunny and 78°F, show Christmas decorations in a sunny, warm setting (no snow unless the weather specifically mentions it)\n5. Blend all elements naturally while maintaining weather accuracy, source image elements, artistic style, and weather-appropriate holiday decorations`
        : `Analyze the provided source image and identify ALL major visual elements (objects, characters, buildings, landscape features, etc.). Then generate: ${prompt}\n\nSTYLE: Create this image in a ${stylePrompt} style.\n\nIMPORTANT: You MUST use ALL major elements from the source image in the generated weather scene. Include every significant object, character, building, and landscape feature. Blend these elements naturally with the weather conditions and setting described in the prompt while maintaining all the key elements from the source image. Apply the specified artistic style consistently throughout the entire image.`;

      parts.push({
        text: fullPrompt
      });
    } else {
      console.log('⚠️ Source image not available, generating without it');
      // Just use the text prompt with style and holiday
      const fullPrompt = holidayPrompt
        ? `${prompt}\n\nHOLIDAY DECORATIONS: ${holidayPrompt}\n\nSTYLE: Create this image in a ${stylePrompt} style.\n\nCRITICAL: The WEATHER CONDITIONS are absolute and must be accurate. Holiday decorations should only be added as decorative elements that fit the actual weather conditions. DO NOT change the weather to match the holiday theme.`
        : `${prompt}\n\nSTYLE: Create this image in a ${stylePrompt} style.`;

      parts.push({
        text: fullPrompt
      });
    }

    const requestBody = {
      contents: [{
        parts: parts
      }],
      generationConfig: {
        responseModalities: ["Text", "Image"],
        temperature: 0.7,
        imageConfig: {
          aspectRatio: "9:16"  // Portrait orientation for mobile screens
        }
      }
    };

    console.log('Request URL:', `${GEMINI_API_URL}?key=***`);
    console.log('Request config:', {
      partsCount: parts.length,
      hasSourceImage: !!sourceImage,
      aspectRatio: "9:16",
      responseModalities: requestBody.generationConfig.responseModalities,
    });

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
      throw new Error(`Gemini API error: ${response.status} - ${JSON.stringify(errorData)}`);
    }

    const data = await response.json();

    // Extract the image from the response
    const candidate = data.candidates?.[0];
    const responseParts = candidate?.content?.parts || [];

    // Find the image part
    const imagePart = responseParts.find((part: any) => part.inlineData);

    if (!imagePart?.inlineData) {
      console.error('No image data in response. Parts:', responseParts);
      throw new Error('No image data in response');
    }

    const imageSize = imagePart.inlineData.data.length;
    console.log(`✅ Image generated successfully! (${Math.round(imageSize / 1024)}KB)`);

    return {
      imageData: imagePart.inlineData.data,
      mimeType: imagePart.inlineData.mimeType || 'image/png',
      prompt,
    };
  } catch (error) {
    console.error('❌ Failed to generate image:', error);
    throw error;
  }
}

/**
 * Current conditions data for scene generation
 */
export interface CurrentConditionsForScene {
  temperature: number;
  temperatureFeelsLike: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  windDirectionCardinal: string;
  uvIndex: number;
  visibility: number;
  dewpoint?: number;
  pressure?: number;
  precipitation24Hour?: number;
}

/**
 * Overlay style options for weather data display
 */
export type OverlayStyle = 
  | 'glassmorphic'   // Frosted glass panels with blur
  | 'minimal'        // Clean, minimal text overlay
  | 'broadcast'      // TV weather broadcast style
  | 'retro'          // Vintage/retro weather display
  | 'neon'           // Glowing neon signs
  | 'nature'         // Organic, nature-integrated display
  | 'digital'        // Modern digital dashboard
  | 'elegant';       // Sophisticated, editorial style

export const OVERLAY_STYLE_NAMES: Record<OverlayStyle, string> = {
  glassmorphic: 'Glass Panel 🪟',
  minimal: 'Minimal ✨',
  broadcast: 'TV Broadcast 📺',
  retro: 'Retro 📻',
  neon: 'Neon Glow 💡',
  nature: 'Nature 🌿',
  digital: 'Digital 💻',
  elegant: 'Elegant 🎩',
};

const OVERLAY_STYLE_PROMPTS: Record<OverlayStyle, string> = {
  glassmorphic: `Use a frosted glass/glassmorphic UI panel with subtle blur effect, soft shadows, and semi-transparent background. White or light text with subtle glow for readability. Modern iOS/macOS style aesthetics. Position the panel in a corner or along an edge.`,
  minimal: `Use clean, minimal white text with subtle drop shadow for contrast. No background panel - just floating typography. Modern sans-serif font. Position text in an uncluttered area of the scene.`,
  broadcast: `Style like a professional TV weather broadcast with a lower-third graphics bar. Include a semi-transparent gradient banner, bold readable fonts, and weather icons. Professional news broadcast aesthetic.`,
  retro: `Use vintage/retro styling like a 1950s-60s weather display. Rounded rectangles, warm colors, classic typography, maybe a wood-grain or brushed metal texture. Old-school thermometer or dial aesthetics.`,
  neon: `Display the data as glowing neon signs integrated into the urban environment. Bright colors (cyan, magenta, orange) with realistic neon glow effects. Signs mounted on buildings or floating in the scene.`,
  nature: `Integrate the weather data organically into natural elements - carved into wood, formed by clouds, written in leaves, or appearing as natural phenomena. Earthy, organic aesthetic that blends with nature.`,
  digital: `Modern digital dashboard aesthetic with dark backgrounds, vibrant accent colors, clean data visualization. Think smart home display or modern weather app UI. Grid-based layout with icons and numbers.`,
  elegant: `Sophisticated, editorial magazine style. Refined typography, generous whitespace, subtle color palette. Think luxury brand aesthetics - understated but premium. Serif or elegant sans-serif fonts.`,
};

/**
 * Generate a weather scene image based on location, time, and conditions
 * @param params - Weather scene generation parameters
 * @returns Generated image data
 */
export async function generateWeatherScene(params: {
  location: string;
  condition: string;
  timeOfDay: string;
  temperature: number;
  isDay: boolean;
  customImageUri?: string;
  showConditions?: boolean;
  currentConditions?: CurrentConditionsForScene;
  overlayStyle?: OverlayStyle;
}): Promise<ImageGenerationResult> {
  const { 
    location, 
    condition, 
    timeOfDay, 
    temperature, 
    isDay,
    customImageUri,
    showConditions = false,
    currentConditions,
    overlayStyle = 'glassmorphic',
  } = params;

  // Build current conditions overlay section if enabled
  let conditionsSection = '';
  if (showConditions && currentConditions) {
    const overlayPrompt = OVERLAY_STYLE_PROMPTS[overlayStyle];
    
    conditionsSection = `

WEATHER DATA OVERLAY (CRITICAL - MUST BE READABLE):
Add a stylish, READABLE weather data overlay to the image. The overlay must be clearly legible while complementing the scene.

OVERLAY STYLE: ${OVERLAY_STYLE_NAMES[overlayStyle].replace(/[^\w\s]/g, '')}
${overlayPrompt}

DATA TO DISPLAY (use appropriate weather icons):
• ${Math.round(currentConditions.temperature)}°F (Feels ${Math.round(currentConditions.temperatureFeelsLike)}°F)
• ${currentConditions.condition}
• Humidity: ${currentConditions.humidity}%
• Wind: ${currentConditions.windSpeed} mph ${currentConditions.windDirectionCardinal}
• UV Index: ${currentConditions.uvIndex}
${currentConditions.precipitation24Hour ? `• Rain: ${currentConditions.precipitation24Hour}"` : ''}

OVERLAY REQUIREMENTS:
1. Text MUST be sharp, clear, and easily readable
2. Use appropriate contrast (light text on dark, or dark text on light with background)
3. Include simple weather icons next to each data point
4. Position overlay to not obstruct the main focal point of the scene
5. Keep the overlay compact but not cramped
6. Location name "${location}" should be prominent in the overlay`;
  }

  // Build a detailed prompt for the image generation
  const prompt = `Create a beautiful, atmospheric scene of ${location} during ${timeOfDay}. 
The weather is ${condition}, temperature is ${temperature}°F. 
${isDay ? 'Daylight scene' : 'Night scene'} with ${condition} conditions.
Style: Cinematic, high quality, professional photography, realistic lighting, atmospheric.
Show the city skyline or iconic landmarks if recognizable.
Capture the mood and feeling of the weather conditions.${conditionsSection}

BRAND ASSET INTEGRATION (CRITICAL - if source image provided):
When a brand/sponsor image is provided, you MUST include it in the generated scene following these rules:

PRESERVATION REQUIREMENTS:
1. Use the brand asset EXACTLY as it appears - same logos, same text, same imagery
2. DO NOT modify, alter, or reimagine any logos, brand names, or text content
3. All words, letters, and symbols must be reproduced CHARACTER-FOR-CHARACTER
4. Maintain the original proportions and relationships between elements

ART STYLE APPLICATION:
- Render the brand asset in the SELECTED ART STYLE (realistic, cartoon, watercolor, etc.)
- The artistic rendering should match the rest of the scene
- Example: If cartoon style is selected, the brand asset should look like a cartoon version but with EXACT same logos/text

PLACEMENT:
- Position the brand asset prominently but naturally within the scene
- Integrate it as a cohesive part of the composition (on a billboard, sign, building, etc.)
- Include the brand asset ONLY ONCE - do not repeat it

No watermarks, just the beautiful scene with integrated branding.`;

  return generateImage(prompt, customImageUri);
}

