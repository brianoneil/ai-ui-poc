/**
 * Google Imagen Image Generation Service
 * Uses Imagen 4 Fast to generate weather scene images quickly
 */

import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';

const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
const IMAGEN_MODEL = 'imagen-4.0-fast-generate-001';
const IMAGEN_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${IMAGEN_MODEL}:predict`;

// Source image to extract elements from and incorporate into generated scenes
const SOURCE_IMAGE_PATH = require('@/assets/images/SCR-20251223-suol.png');

export interface ImageGenerationResult {
  imageData: string; // Base64 encoded image
  mimeType: string;
  prompt: string;
}

/**
 * Load and convert the source image to base64
 * This image will be analyzed to extract elements for incorporation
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
 * Generate an image using Imagen 4 Fast
 * @param prompt - The text prompt describing the image to generate
 * @returns Base64 encoded image data
 */
export async function generateImage(prompt: string): Promise<ImageGenerationResult> {
  if (!GEMINI_API_KEY) {
    throw new Error('Gemini API key not configured. Please add EXPO_PUBLIC_GEMINI_API_KEY to your .env file');
  }

  console.log('⚡ Generating image with Imagen 4 Fast (with source image elements)...');
  console.log('Prompt:', prompt.substring(0, 100) + '...');

  try {
    // Load the source image to extract elements from
    console.log('📸 Loading source image...');
    const sourceImage = await loadSourceImage();

    // Build the instance object
    const instance: any = {
      prompt: prompt
    };

    // Try to add source image if available
    if (sourceImage) {
      console.log('✅ Source image loaded, will attempt to extract elements for incorporation');
      // Add enhanced prompt that instructs to extract and incorporate elements
      instance.prompt = `Analyze the provided source image and identify key visual elements (objects, characters, buildings, landscape features, etc.). Then generate: ${prompt}\n\nImportant: Extract and incorporate relevant elements from the source image into the generated weather scene. Blend these elements naturally with the weather conditions and setting described in the prompt.`;

      // Attempt to include the image in the request
      // Note: This may not be supported by Imagen API, but we'll try
      instance.image = {
        bytesBase64Encoded: sourceImage.data
      };
    } else {
      console.log('⚠️ Source image not available, generating without it');
    }

    const requestBody = {
      instances: [instance],
      parameters: {
        sampleCount: 1,
        aspectRatio: "9:16",  // Portrait orientation for mobile screens
        personGeneration: "allow_adult"
      }
    };

    console.log('Request URL:', `${IMAGEN_API_URL}?key=***`);
    console.log('Request config:', {
      model: IMAGEN_MODEL,
      aspectRatio: "9:16",
      sampleCount: 1,
      hasSourceImage: !!sourceImage,
    });

    const response = await fetch(`${IMAGEN_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    console.log('Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Imagen API error:', errorText);
      throw new Error(`Imagen API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    // Extract the image from the response
    const predictions = data.predictions || [];
    
    if (predictions.length === 0) {
      console.error('No predictions in response:', data);
      throw new Error('No image data in response');
    }

    const prediction = predictions[0];
    const imageBytes = prediction.bytesBase64Encoded;

    if (!imageBytes) {
      console.error('No image bytes in prediction:', prediction);
      throw new Error('No image data in prediction');
    }

    const imageSize = imageBytes.length;
    console.log(`✅ Image generated successfully! (${Math.round(imageSize / 1024)}KB)`);

    return {
      imageData: imageBytes,
      mimeType: prediction.mimeType || 'image/png',
      prompt: prompt,
    };
  } catch (error) {
    console.error('Error generating image with Imagen:', error);
    throw error;
  }
}

/**
 * Generate a weather scene image
 * This is a convenience wrapper that uses the same interface as other image services
 */
export async function generateWeatherScene(params: {
  location: string;
  condition: string;
  timeOfDay: string;
  temperature: number;
  isDay: boolean;
}): Promise<ImageGenerationResult> {
  const { location, condition, timeOfDay, temperature, isDay } = params;

  const prompt = `A photorealistic weather scene of ${location} during ${timeOfDay} with ${condition} conditions.
Temperature: ${temperature}°F.
${isDay ? 'Daytime' : 'Nighttime'} lighting.
Style: Professional photography, 4K quality, cinematic lighting, atmospheric, detailed, portrait orientation.`;

  return generateImage(prompt);
}

