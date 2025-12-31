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
 * Generate a weather scene image based on location, time, and conditions
 * @param location - City/location name
 * @param condition - Weather condition (e.g., "sunny", "rainy")
 * @param timeOfDay - Time of day (e.g., "morning", "afternoon", "evening")
 * @param temperature - Temperature in Fahrenheit
 * @param isDay - Whether it's daytime
 * @returns Generated image data
 */
export async function generateWeatherScene(params: {
  location: string;
  condition: string;
  timeOfDay: string;
  temperature: number;
  isDay: boolean;
}): Promise<ImageGenerationResult> {
  const { location, condition, timeOfDay, temperature, isDay } = params;

  // Build a detailed prompt for the image generation
  const prompt = `Create a beautiful, atmospheric photograph of ${location} during ${timeOfDay}. 
The weather is ${condition}, temperature is ${temperature}°F. 
${isDay ? 'Daylight scene' : 'Night scene'} with ${condition} conditions.
Style: Cinematic, high quality, professional photography, realistic lighting, atmospheric.
Show the city skyline or iconic landmarks if recognizable.
Capture the mood and feeling of the weather conditions.
No text, no watermarks, just the beautiful scene.`;

  return generateImage(prompt);
}

