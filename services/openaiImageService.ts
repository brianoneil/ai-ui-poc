/**
 * OpenAI DALL-E Image Generation Service
 * Uses DALL-E 3 to generate weather scene images
 */

const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;
const OPENAI_API_URL = 'https://api.openai.com/v1/images/generations';
const DALLE_MODEL = 'dall-e-3';

export interface ImageGenerationResult {
  imageData: string; // Base64 encoded image
  mimeType: string;
  prompt: string;
}

/**
 * Generate an image using DALL-E 3
 * @param prompt - The text prompt describing the image to generate
 * @returns Base64 encoded image data
 */
export async function generateImage(prompt: string): Promise<ImageGenerationResult> {
  if (!OPENAI_API_KEY) {
    throw new Error('OpenAI API key not configured. Please add EXPO_PUBLIC_OPENAI_API_KEY to your .env file');
  }

  console.log('🎨 Generating image with DALL-E 3...');
  console.log('Prompt:', prompt.substring(0, 100) + '...');

  try {
    const requestBody = {
      model: DALLE_MODEL,
      prompt: prompt,
      n: 1,
      size: '1024x1024', // DALL-E 3 supports: 1024x1024, 1024x1792, 1792x1024
      quality: 'standard', // 'standard' or 'hd'
      response_format: 'b64_json', // Get base64 instead of URL
    };

    console.log('Request URL:', OPENAI_API_URL);
    console.log('Request config:', {
      model: requestBody.model,
      size: requestBody.size,
      quality: requestBody.quality,
      response_format: requestBody.response_format,
    });

    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify(requestBody),
    });

    console.log('Response status:', response.status);

    if (!response.ok) {
      const errorData = await response.json();
      console.error('OpenAI API error:', errorData);
      throw new Error(`OpenAI API error: ${response.status} - ${JSON.stringify(errorData)}`);
    }

    const data = await response.json();

    // Extract the image from the response
    const imageData = data.data?.[0]?.b64_json;

    if (!imageData) {
      console.error('No image data in response:', data);
      throw new Error('No image data in response');
    }

    const imageSize = imageData.length;
    console.log(`✅ Image generated successfully! (${Math.round(imageSize / 1024)}KB)`);

    return {
      imageData: imageData,
      mimeType: 'image/png',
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

