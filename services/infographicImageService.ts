/**
 * Infographic Image Generation Service
 * 
 * Uses AI image generation to create beautiful 9:16 weather infographics
 * that display 7-day forecasts with local landmarks and sponsor branding.
 * 
 * Supports two infographic types:
 * - 'weekOverview': Grid/card style with all 7 days displayed at once
 * - 'dayFlow': Flowing narrative style with visual transitions between days
 */

import { generateImage, ImageGenerationResult, ImageStyle } from './geminiImageService';
import { SevenDayForecastDay, SevenDayForecastData } from './sevenDayForecastService';
import { CurrentConditionsData } from './currentConditionsService';
import { getPrimaryLandmark } from '@/utils/landmarkSuggestions';

// Infographic types
export type InfographicType = 
  | 'weekOverview'  // Grid/card style - all days at once
  | 'dayFlow';      // Flowing narrative with transitions

// Infographic visual styles (layout/design styles)
export type InfographicVisualStyle = 
  | 'modern'      // Clean, minimal, gradient backgrounds
  | 'editorial'   // Magazine-style layout
  | 'bold'        // High contrast, vibrant colors
  | 'elegant'     // Sophisticated, muted tones
  | 'playful'     // Fun, colorful, illustrated
  | 'dramatic';   // Cinematic, atmospheric

// Style descriptions for prompts (layout/design styles)
const INFOGRAPHIC_STYLE_PROMPTS: Record<InfographicVisualStyle, string> = {
  modern: 'modern minimalist design, clean typography, subtle gradients, professional layout, sleek and contemporary',
  editorial: 'editorial magazine style, sophisticated typography, elegant layout, print-quality design, refined aesthetics',
  bold: 'bold vibrant design, high contrast colors, dynamic layout, impactful typography, eye-catching visuals',
  elegant: 'elegant sophisticated design, muted color palette, refined typography, luxurious feel, understated beauty',
  playful: 'playful illustrated style, fun colors, whimsical icons, friendly typography, cheerful and inviting',
  dramatic: 'dramatic cinematic style, atmospheric imagery, bold contrasts, moody lighting, impactful visual storytelling',
};

export interface InfographicGenerationParams {
  // Weather data
  forecast: SevenDayForecastData;
  currentConditions?: CurrentConditionsData;
  locationName: string;
  
  // Infographic type
  infographicType?: InfographicType;
  
  // Visual style (layout)
  visualStyle?: InfographicVisualStyle;
  
  // Art style (rendering style)
  artStyle?: ImageStyle;
  
  // Optional customization
  landmark?: string;
  brandName?: string;
  tagline?: string;
  
  // Optional custom branding/source image URI
  customImageUri?: string;
  
  // Optional background image to incorporate (sponsor asset)
  backgroundImageDescription?: string;
}

/**
 * Build the forecast summary for the prompt
 */
function buildForecastSummary(days: SevenDayForecastDay[]): string {
  return days.slice(0, 7).map((day, index) => {
    const highTemp = day.temperatureMax !== null ? `${Math.round(day.temperatureMax)}°F` : 'N/A';
    const lowTemp = day.temperatureMin !== null ? `${Math.round(day.temperatureMin)}°F` : 'N/A';
    const condition = day.wxPhraseShort || 'Unknown';
    const precip = day.precipChance !== undefined ? `${day.precipChance}%` : 'N/A';
    
    return `${day.dayOfWeek}: High ${highTemp}, Low ${lowTemp}, ${condition}, Rain ${precip}`;
  }).join('\n');
}

/**
 * Analyze weather trends for storytelling
 */
function analyzeWeatherTrends(days: SevenDayForecastDay[]): string {
  const trends: string[] = [];
  
  // Temperature trend
  const temps = days.slice(0, 7).map(d => d.temperatureMax ?? 70);
  const firstHalfAvg = temps.slice(0, 3).reduce((a, b) => a + b, 0) / 3;
  const secondHalfAvg = temps.slice(4, 7).reduce((a, b) => a + b, 0) / Math.max(1, temps.slice(4, 7).length);
  
  if (secondHalfAvg > firstHalfAvg + 5) {
    trends.push('warming trend through the week');
  } else if (secondHalfAvg < firstHalfAvg - 5) {
    trends.push('cooling trend through the week');
  } else {
    trends.push('stable temperatures');
  }
  
  // Precipitation
  const rainyDays = days.filter(d => (d.precipChance ?? 0) > 40);
  if (rainyDays.length === 0) {
    trends.push('dry conditions expected');
  } else if (rainyDays.length >= 4) {
    trends.push('multiple days of rain expected');
  } else {
    trends.push(`rain likely on ${rainyDays.length} day(s)`);
  }
  
  return trends.join(', ');
}

/**
 * Build the Week Overview prompt (grid/card style)
 */
function buildWeekOverviewPrompt(
  city: string,
  region: string,
  currentSummary: string,
  forecastSummary: string,
  weatherTrends: string,
  stylePrompt: string,
  displayLandmark: string | undefined,
  brandName: string | undefined,
  tagline: string | undefined,
  backgroundImageDescription: string | undefined
): string {
  return `
Create a beautiful, professional 9:16 vertical weather infographic image for ${city}${region ? `, ${region}` : ''}.

LAYOUT REQUIREMENTS:
- 9:16 portrait orientation (like a phone wallpaper or Instagram story)
- Clear visual hierarchy with the location name prominently displayed at the top
- 7-day weather forecast displayed clearly, one row per day
- Each day should show: day name, weather icon, high/low temperatures
- Use beautiful weather icons or illustrations for each day's conditions
- Include a current conditions section if space allows

WEATHER DATA TO DISPLAY:
${currentSummary}

7-DAY FORECAST:
${forecastSummary}

WEATHER STORY: ${weatherTrends}

VISUAL STYLE: ${stylePrompt}

${displayLandmark ? `LOCAL LANDMARK: Subtly incorporate imagery of ${displayLandmark} in the background or as a design element.` : ''}

${brandName ? `BRANDING: Include "${brandName}" as subtle branding at the bottom of the infographic.` : ''}

${tagline ? `TAGLINE: Include the tagline "${tagline}" near the branding.` : ''}

${backgroundImageDescription ? `BACKGROUND: Incorporate this imagery into the background: ${backgroundImageDescription}` : ''}

CRITICAL REQUIREMENTS:
1. This must be a DATA VISUALIZATION infographic, not just a scenic image
2. All 7 days of weather data must be clearly readable and displayed
3. Temperatures and conditions must be shown as TEXT/NUMBERS on the image
4. Use consistent, beautiful typography throughout
5. Weather icons should be clear and representative of each day's conditions
6. The design should be shareable on social media
7. NO watermarks or stock photo marks
8. Text must be legible and properly sized for mobile viewing
9. Use appropriate weather-related colors (blues for rain, yellows for sun, etc.)

SOURCE IMAGE INTEGRATION (CRITICAL):
- If a source/sponsor image is provided, integrate its elements ONCE as an INTEGRAL part of the infographic design
- DO NOT repeat the source image elements for each day - they should appear ONE TIME only in the composition
- Weave the source elements into the overall infographic layout as key visual features
- The source elements should be part of the design language - characters, objects, or features that are incorporated into the header, center focal point, or as part of the overall scene
- Make them feel like they belong in the infographic, not like a separate layer or repeated decoration
- Example: If source has characters/objects, show them once engaging with or observing the weather data
- The elements should enhance and complement the data presentation, integrated naturally into the visual hierarchy

TEXT AND LOGO PRESERVATION (ABSOLUTELY CRITICAL):
- ANY logos, brand names, text, or words in the source image MUST be reproduced EXACTLY as they appear
- DO NOT modify, stylize, or change any text - it must match the original perfectly
- Logos must maintain their exact appearance, colors, fonts, and proportions
- If there is company branding or text in the source image, preserve it character-for-character
- This is non-negotiable for brand consistency and legal requirements

Generate this as a polished, professional infographic that someone would want to share.
`.trim();
}

/**
 * Build detailed day-by-day data for flow infographic
 */
function buildDetailedDayData(days: SevenDayForecastDay[]): string {
  return days.slice(0, 7).map((day, index) => {
    const highTemp = day.temperatureMax !== null ? Math.round(day.temperatureMax) : 'N/A';
    const lowTemp = day.temperatureMin !== null ? Math.round(day.temperatureMin) : 'N/A';
    const condition = day.wxPhraseShort || 'Unknown';
    const narrative = day.narrative || condition;
    const precip = day.precipChance !== undefined ? day.precipChance : 0;
    const humidity = day.humidity !== undefined ? day.humidity : 50;
    
    return `DAY ${index + 1} - ${day.dayOfWeek.toUpperCase()}:
  • High: ${highTemp}°F / Low: ${lowTemp}°F
  • Condition: ${condition}
  • Rain Chance: ${precip}%
  • Story: ${narrative}`;
  }).join('\n\n');
}

/**
 * Build the Day Flow prompt (flowing narrative with transitions)
 */
function buildDayFlowPrompt(
  city: string,
  region: string,
  currentSummary: string,
  days: SevenDayForecastDay[],
  weatherTrends: string,
  stylePrompt: string,
  displayLandmark: string | undefined,
  brandName: string | undefined,
  tagline: string | undefined,
  backgroundImageDescription: string | undefined
): string {
  const detailedDayData = buildDetailedDayData(days);
  
  // Analyze weather transitions for the flow
  const transitions: string[] = [];
  for (let i = 0; i < Math.min(6, days.length - 1); i++) {
    const today = days[i];
    const tomorrow = days[i + 1];
    const todayTemp = today.temperatureMax ?? 70;
    const tomorrowTemp = tomorrow.temperatureMax ?? 70;
    const tempChange = tomorrowTemp - todayTemp;
    
    if (Math.abs(tempChange) > 5) {
      transitions.push(`${today.dayOfWeek} → ${tomorrow.dayOfWeek}: ${tempChange > 0 ? 'warming' : 'cooling'} ${Math.abs(Math.round(tempChange))}°`);
    }
    if (today.wxPhraseShort !== tomorrow.wxPhraseShort) {
      transitions.push(`${today.dayOfWeek} → ${tomorrow.dayOfWeek}: ${today.wxPhraseShort} changes to ${tomorrow.wxPhraseShort}`);
    }
  }
  
  return `
Create a stunning 9:16 vertical WEATHER JOURNEY INFOGRAPHIC for ${city}${region ? `, ${region}` : ''}.

THIS IS A FLOWING, NARRATIVE-STYLE INFOGRAPHIC that tells the story of the week's weather as a visual journey from top to bottom.

DESIGN CONCEPT:
- Design this as a FLOWING VISUAL STORY that guides the eye from Day 1 at the top to Day 7 at the bottom
- Each day should have its own distinct visual zone with weather-appropriate imagery
- Use visual TRANSITIONS between days (flowing lines, gradients, weather elements morphing)
- The weather conditions should be ILLUSTRATED - show clouds, sun, rain, etc. as visual elements
- Create a sense of MOVEMENT and TIME PROGRESSION down the infographic
- Think of it as a weather "timeline" or "journey" through the week

LAYOUT STRUCTURE (Top to Bottom):
1. HEADER: "${city}" with current conditions (${currentSummary})
2. DAYS 1-7: Each day flows into the next with visual transitions
   - Day name prominently displayed
   - Temperature shown large and clear
   - Weather illustrated (not just icons - actual visual representations)
   - Smooth visual transitions between conditions
3. FOOTER: Overall trend summary and branding

WEATHER DATA FOR EACH DAY:
${detailedDayData}

WEATHER TRANSITIONS TO VISUALIZE:
${transitions.length > 0 ? transitions.join('\n') : 'Relatively stable weather pattern'}

OVERALL TREND: ${weatherTrends}

VISUAL STYLE: ${stylePrompt}

${displayLandmark ? `LANDMARK INTEGRATION: Weave ${displayLandmark} into the background as a consistent element that the weather interacts with throughout the week.` : ''}

${brandName ? `BRANDING: Include "${brandName}" elegantly at the bottom.` : ''}

${tagline ? `TAGLINE: Include "${tagline}" near the branding.` : ''}

${backgroundImageDescription ? `BACKGROUND THEME: ${backgroundImageDescription}` : ''}

CRITICAL REQUIREMENTS:
1. This is a FLOW INFOGRAPHIC - days must visually connect and transition into each other
2. Each day's temperature MUST be displayed as readable text/numbers
3. Weather conditions should be ILLUSTRATED (sun rays, rain drops, clouds, etc.) not just icons
4. The design should flow naturally from top to bottom like a visual story
5. Use color transitions that reflect weather changes (warm colors for sunny, cool for rain)
6. Include visual elements that show weather patterns (sun breaking through clouds, rain giving way to clear skies, etc.)
7. All 7 days must be clearly distinguishable but connected
8. Typography must be legible at mobile sizes
9. NO watermarks or stock photo marks
10. This should look like a premium, shareable social media graphic

SOURCE IMAGE INTEGRATION (CRITICAL):
- If a source/sponsor image is provided, integrate its elements ONCE as an INTEGRAL part of the flowing infographic narrative
- DO NOT repeat the source image elements for each day - they should appear ONE TIME only in the composition
- Weave the source elements into the flow as key visual anchors or focal points
- The source elements should be part of the storytelling - characters, objects, or features that interact with or observe the weather journey
- Make them feel like they're experiencing the weather story alongside the viewer
- Example: If source has characters/objects, position them once in the composition (header, center, or footer) where they relate to the overall weather narrative
- The elements should feel natural and integrated into the visual flow, not duplicated across each day's section
- Think of them as protagonists in the weather story - present once, not repeated

TEXT AND LOGO PRESERVATION (ABSOLUTELY CRITICAL):
- ANY logos, brand names, text, or words in the source image MUST be reproduced EXACTLY as they appear
- DO NOT modify, stylize, or change any text - it must match the original perfectly
- Logos must maintain their exact appearance, colors, fonts, and proportions
- If there is company branding or text in the source image, preserve it character-for-character
- This is non-negotiable for brand consistency and legal requirements

Generate a visually stunning, flowing weather story infographic.
`.trim();
}

/**
 * Generate a weather infographic image using AI
 * 
 * @param params - Generation parameters including forecast data and styling options
 * @returns Promise<ImageGenerationResult> - The generated infographic image
 * 
 * @example
 * ```typescript
 * const infographic = await generateWeatherInfographic({
 *   forecast: sevenDayForecast,
 *   currentConditions: currentConditions,
 *   locationName: 'San Francisco, CA',
 *   infographicType: 'dayFlow',
 *   visualStyle: 'modern',
 *   landmark: 'Golden Gate Bridge',
 *   brandName: 'Weather Pro',
 * });
 * ```
 */
export async function generateWeatherInfographic(
  params: InfographicGenerationParams
): Promise<ImageGenerationResult> {
  const {
    forecast,
    currentConditions,
    locationName,
    infographicType = 'dayFlow',
    visualStyle = 'modern',
    artStyle = 'realistic',
    landmark,
    brandName,
    tagline,
    customImageUri,
    backgroundImageDescription,
  } = params;

  // Get location parts
  const locationParts = locationName.split(',').map(s => s.trim());
  const city = locationParts[0];
  const region = locationParts[1] || '';
  
  // Auto-detect landmark if not provided
  const displayLandmark = landmark || getPrimaryLandmark(locationName)?.name;
  
  // Build forecast summary for week overview
  const forecastSummary = buildForecastSummary(forecast.days);
  const weatherTrends = analyzeWeatherTrends(forecast.days);
  
  // Current conditions summary
  const currentSummary = currentConditions 
    ? `Currently: ${Math.round(currentConditions.temperature)}°F, ${currentConditions.conditionText}`
    : '';
  
  // Get style prompt
  const stylePrompt = INFOGRAPHIC_STYLE_PROMPTS[visualStyle];
  
  // Build prompt based on infographic type
  let prompt: string;
  
  if (infographicType === 'dayFlow') {
    prompt = buildDayFlowPrompt(
      city,
      region,
      currentSummary,
      forecast.days,
      weatherTrends,
      stylePrompt,
      displayLandmark,
      brandName,
      tagline,
      backgroundImageDescription
    );
  } else {
    prompt = buildWeekOverviewPrompt(
      city,
      region,
      currentSummary,
      forecastSummary,
      weatherTrends,
      stylePrompt,
      displayLandmark,
      brandName,
      tagline,
      backgroundImageDescription
    );
  }

  console.log('📊 Generating weather infographic...');
  console.log('Type:', infographicType);
  console.log('Location:', locationName);
  console.log('Layout Style:', visualStyle);
  console.log('Art Style:', artStyle);
  console.log('Landmark:', displayLandmark || 'none');
  console.log('Custom Image:', customImageUri ? 'Yes' : 'Default');
  
  try {
    const result = await generateImage(prompt, customImageUri, artStyle);
    console.log('✅ Infographic generated successfully!');
    return result;
  } catch (error) {
    console.error('❌ Failed to generate infographic:', error);
    throw error;
  }
}

/**
 * Generate an infographic with a custom prompt override
 * Useful for more specific customization
 */
export async function generateCustomInfographic(
  customPrompt: string
): Promise<ImageGenerationResult> {
  console.log('📊 Generating custom infographic...');
  return generateImage(customPrompt);
}

