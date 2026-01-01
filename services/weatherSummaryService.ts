/**
 * Weather Summary Service
 * 
 * Generates natural language weather summaries using AI.
 * Creates contextual, actionable summaries based on time of day and week.
 */

import { CurrentConditionsData } from './currentConditionsService';
import { SevenDayForecastData, SevenDayForecastDay } from './sevenDayForecastService';

const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
const GEMINI_TEXT_MODEL = 'gemini-2.0-flash';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_TEXT_MODEL}:generateContent`;

// Summary style options
export type SummaryStyle = 
  | 'brief'       // Short and to the point
  | 'detailed'    // Comprehensive with all details
  | 'casual'      // Friendly, conversational tone
  | 'professional' // Formal, news-style
  | 'fun';        // Playful with personality

export const SUMMARY_STYLE_NAMES: Record<SummaryStyle, string> = {
  brief: 'Brief 📝',
  detailed: 'Detailed 📋',
  casual: 'Casual 😊',
  professional: 'Professional 📰',
  fun: 'Fun 🎉',
};

const SUMMARY_STYLE_PROMPTS: Record<SummaryStyle, string> = {
  brief: 'Be concise and to the point. Keep each section to 1-2 sentences.',
  detailed: 'Provide comprehensive details including temperatures, precipitation chances, and notable weather events.',
  casual: 'Write in a friendly, conversational tone like you\'re telling a friend about the weather.',
  professional: 'Write in a formal, news anchor style. Clear and authoritative.',
  fun: 'Be playful and creative! Use weather puns, emojis, and make it entertaining.',
};

export interface WeatherSummaryResult {
  summary: string;
  style: SummaryStyle;
  locationName: string;
  generatedAt: number;
}

export interface WeatherSummaryParams {
  currentConditions: CurrentConditionsData;
  forecast: SevenDayForecastData;
  locationName: string;
  style?: SummaryStyle;
}

/**
 * Get current time context
 */
function getTimeContext(): {
  timeOfDay: string;
  isEarlyInDay: boolean;
  isWeekend: boolean;
  dayOfWeek: string;
  season: string;
  month: string;
} {
  const now = new Date();
  const hour = now.getHours();
  const dayIndex = now.getDay(); // 0 = Sunday, 6 = Saturday
  const month = now.getMonth(); // 0-11
  
  // Determine time of day
  let timeOfDay: string;
  if (hour < 6) {
    timeOfDay = 'early morning';
  } else if (hour < 12) {
    timeOfDay = 'morning';
  } else if (hour < 17) {
    timeOfDay = 'afternoon';
  } else if (hour < 21) {
    timeOfDay = 'evening';
  } else {
    timeOfDay = 'night';
  }
  
  // Is it early enough to focus on "rest of today"?
  const isEarlyInDay = hour < 14; // Before 2pm
  
  // Weekend check
  const isWeekend = dayIndex === 0 || dayIndex === 6;
  
  // Day name
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayOfWeek = dayNames[dayIndex];
  
  // Season
  let season: string;
  if (month >= 2 && month <= 4) {
    season = 'spring';
  } else if (month >= 5 && month <= 7) {
    season = 'summer';
  } else if (month >= 8 && month <= 10) {
    season = 'fall';
  } else {
    season = 'winter';
  }
  
  // Month name
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                      'July', 'August', 'September', 'October', 'November', 'December'];
  const monthName = monthNames[month];
  
  return {
    timeOfDay,
    isEarlyInDay,
    isWeekend,
    dayOfWeek,
    season,
    month: monthName,
  };
}

/**
 * Build structured weather context for the AI prompt
 */
function buildWeatherContext(
  currentConditions: CurrentConditionsData,
  forecast: SevenDayForecastData,
  locationName: string
): string {
  // Current conditions
  const current = `
CURRENT CONDITIONS:
- Location: ${locationName}
- Temperature: ${Math.round(currentConditions.temperature)}°F (feels like ${Math.round(currentConditions.temperatureFeelsLike)}°F)
- Condition: ${currentConditions.conditionText}
- Humidity: ${currentConditions.humidity}%
- Wind: ${currentConditions.windSpeed} mph ${currentConditions.windDirectionCardinal}
- UV Index: ${currentConditions.uvIndex}
- Visibility: ${currentConditions.visibility} miles
- Day/Night: ${currentConditions.isDay ? 'Daytime' : 'Nighttime'}
`;

  // Format forecast days with day names
  const forecastDays = forecast.days.slice(0, 7).map((day: SevenDayForecastDay, index: number) => {
    const high = day.temperatureMax !== null ? Math.round(day.temperatureMax) : 'N/A';
    const low = day.temperatureMin !== null ? Math.round(day.temperatureMin) : 'N/A';
    const precip = day.precipChance ?? 0;
    const label = index === 0 ? `${day.dayOfWeek} (Today)` : 
                  index === 1 ? `${day.dayOfWeek} (Tomorrow)` : day.dayOfWeek;
    return `- ${label}: High ${high}°F, Low ${low}°F | ${day.wxPhraseShort || 'Unknown'} | ${precip}% chance of rain`;
  }).join('\n');

  return `${current}
7-DAY FORECAST:
${forecastDays}`;
}

/**
 * Generate a weather summary using AI
 * 
 * @param params - Weather data and style options
 * @returns Promise<WeatherSummaryResult> - The generated summary
 */
export async function generateWeatherSummary(
  params: WeatherSummaryParams
): Promise<WeatherSummaryResult> {
  const {
    currentConditions,
    forecast,
    locationName,
    style = 'casual',
  } = params;

  if (!GEMINI_API_KEY) {
    throw new Error('Gemini API key not configured. Please add EXPO_PUBLIC_GEMINI_API_KEY to your .env file');
  }

  const weatherContext = buildWeatherContext(currentConditions, forecast, locationName);
  const timeContext = getTimeContext();
  const stylePrompt = SUMMARY_STYLE_PROMPTS[style];

  // Build the structured prompt
  const prompt = `You are a helpful weather assistant creating a personalized weather summary for someone in ${locationName}.

CURRENT TIME CONTEXT:
- It is currently ${timeContext.timeOfDay} on ${timeContext.dayOfWeek}
- Season: ${timeContext.season} (${timeContext.month})
- Is weekend: ${timeContext.isWeekend ? 'Yes' : 'No'}
- Early in day (before 2pm): ${timeContext.isEarlyInDay ? 'Yes' : 'No'}

${weatherContext}

STYLE: ${stylePrompt}

CREATE A WEATHER SUMMARY WITH THESE THREE SECTIONS:

1. RIGHT NOW - Current Conditions
   - Describe the current weather considering the time of day and season
   - Include something ACTIONABLE and USEFUL for right now
   - Examples: "Great time for a walk", "You'll want a jacket", "Perfect grilling weather", "Stay hydrated", "Watch for ice", etc.
   - Consider seasonal context (is this normal for this time of year?)

2. WHAT'S NEXT
   ${timeContext.isEarlyInDay 
     ? '- Since it\'s still early, focus on THE REST OF TODAY\n   - Any changes coming later today?\n   - What should they plan for this afternoon/evening?'
     : '- Since it\'s later in the day, focus on TOMORROW\n   - What does tomorrow look like?\n   - Any significant changes from today?'}

3. THE WEEK AHEAD
   - Brief summary of the rest of the week's weather
   ${!timeContext.isWeekend 
     ? '- Include a "heading into the weekend" outlook - what does the weekend look like?\n   - Is it good for outdoor activities?'
     : '- Since it\'s the weekend, focus on how the rest of the weekend looks\n   - Mention what Monday/early next week might bring'}
   - Highlight any significant weather events (storms, temperature swings, etc.)

FORMATTING:
- Write in flowing paragraphs, not bullet points
- Keep it conversational and natural
- Do NOT use section headers or labels
- Do NOT include JSON or markdown formatting
- Transition smoothly between the three parts
- Make it feel like one cohesive narrative

Generate the weather summary:`;

  console.log('📝 Generating weather summary...');
  console.log('Location:', locationName);
  console.log('Style:', style);
  console.log('Time context:', timeContext);

  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 600,
        }
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Gemini API error:', errorData);
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    const summary = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!summary) {
      throw new Error('No summary generated');
    }

    console.log('✅ Weather summary generated successfully!');

    return {
      summary,
      style,
      locationName,
      generatedAt: Date.now(),
    };
  } catch (error) {
    console.error('❌ Failed to generate weather summary:', error);
    throw error;
  }
}
