/**
 * HeyGen Video Service
 * 
 * Handles video generation using HeyGen API with weather forecaster avatars.
 * Generates scripts based on weather data and creates videos with selected avatars.
 */

import { fetchWithRetry } from '@/utils/fetchWithRetry';
import { ApiError } from '@/utils/ApiError';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CurrentConditionsData } from './currentConditionsService';
import { SevenDayForecastData } from './sevenDayForecastService';

// HeyGen API configuration
const HEYGEN_API_KEY = process.env.EXPO_PUBLIC_HEYGEN_API_KEY;
const HEYGEN_API_BASE = 'https://api.heygen.com/v2';

// Cache configuration
const AVATAR_CACHE_KEY = '@heygen_avatars_cache';
const AVATAR_CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

// Avatar IDs from environment
const WEATHER_WOMAN_ID = process.env.EXPO_PUBLIC_HEYGEN_WEATHER_WOMAN_ID;
const WEATHER_MAN_ID = process.env.EXPO_PUBLIC_HEYGEN_WEATHER_MAN_ID;

// Voice IDs from environment (optional - will use default if not provided)
const WEATHER_WOMAN_VOICE_ID = process.env.EXPO_PUBLIC_HEYGEN_WEATHER_WOMAN_VOICE_ID;
const WEATHER_MAN_VOICE_ID = process.env.EXPO_PUBLIC_HEYGEN_WEATHER_MAN_VOICE_ID;

// Default voice IDs (common HeyGen voices)
// These are fallback voices if custom voice IDs are not provided
const DEFAULT_FEMALE_VOICE_ID = '1bd001e7e50f421d891986aad5158bc8'; // Common female voice
const DEFAULT_MALE_VOICE_ID = '2d5b0e6cf36f44c7b86f8e89d3b3c25e'; // Common male voice

export type VideoTone = 'professional' | 'playful' | 'weather-nerd' | 'casual';
export type VideoFocus = 'current' | 'next-hours' | 'week-ahead' | 'full-forecast';
export type AvatarGender = 'woman' | 'man';
export type AspectRatio = '9:16' | '16:9';

export interface VideoScriptConfig {
  tone: VideoTone;
  focus: VideoFocus;
  avatar: AvatarGender;
  avatarName?: string;
  aspectRatio?: AspectRatio;
  includeWeatherScene?: boolean;
}

export interface VideoScriptResult {
  currentScript: string; // Intro + current conditions (avatar on right)
  upNextScript: string; // Next few hours/days forecast
  weekAheadScript: string; // Week ahead forecast
}

export interface VideoGenerationConfig extends VideoScriptConfig {
  avatar: AvatarGender;
  avatarId?: string; // Direct avatar ID (overrides gender-based selection)
  avatarName?: string;
  avatarVoiceId?: string; // Voice ID associated with the avatar
  isTalkingPhoto?: boolean; // Whether the avatar is a talking photo
  currentScript: string; // Intro + current conditions
  upNextScript: string; // Next few hours/days forecast
  weekAheadScript: string; // Week ahead forecast
  locationName: string;
  currentBackgroundUrl?: string; // Background for current conditions scene
  upNextBackgroundUrl?: string; // Background for up next scene
  weekAheadBackgroundUrl?: string; // Background for week ahead scene
}

export interface WeatherData {
  currentConditions: CurrentConditionsData;
  forecast: SevenDayForecastData;
  locationName: string;
}

export interface VideoGenerationResult {
  videoId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  videoUrl?: string;
  error?: string;
}

export interface HeyGenAvatar {
  id: string;
  name: string;
  image_url: string;
  preview_video_url?: string;
  gender?: string;
  status: string;
  group_id: string;
  group_name?: string;
  default_voice_id?: string;
  business_type?: string; // 'generated' for talking photos
  is_talking_photo?: boolean; // Derived from business_type or image_url
}

export interface HeyGenAvatarGroup {
  id: string;
  name: string;
  avatar_count?: number;
}

const TONE_DESCRIPTIONS: Record<VideoTone, string> = {
  professional: 'professional and authoritative meteorologist',
  playful: 'fun and enthusiastic presenter',
  'weather-nerd': 'passionate weather enthusiast with technical details',
  casual: 'friendly and conversational neighbor',
};

const FOCUS_INSTRUCTIONS: Record<VideoFocus, string> = {
  current: 'Focus primarily on current weather conditions and what people should expect right now.',
  'next-hours': 'Focus on what\'s coming up in the next few hours and any changes to expect.',
  'week-ahead': 'Give an overview of the week ahead, highlighting major weather patterns and trends.',
  'full-forecast': 'Provide a comprehensive forecast covering current conditions and the week ahead.',
};

class HeyGenVideoService {
  private isConfigured: boolean = false;

  constructor() {
    this.initialize();
  }

  /**
   * Initialize and validate HeyGen configuration
   */
  private initialize() {
    if (!HEYGEN_API_KEY) {
      console.warn('⚠️ HeyGen API key not configured');
      this.isConfigured = false;
      return;
    }

    if (!WEATHER_WOMAN_ID || !WEATHER_MAN_ID) {
      console.warn('⚠️ HeyGen avatar IDs not configured');
      this.isConfigured = false;
      return;
    }

    this.isConfigured = true;
    console.log('✅ HeyGen video service initialized');
  }

  /**
   * Check if service is ready
   */
  public isReady(): boolean {
    return this.isConfigured;
  }

  /**
   * Infer gender from avatar or group name
   * @param name - Name to analyze
   * @returns Inferred gender or undefined
   */
  private inferGenderFromName(name: string): string | undefined {
    const lowerName = name.toLowerCase();
    
    // Check for female indicators
    if (lowerName.includes('woman') || lowerName.includes('female') || 
        lowerName.includes('girl') || lowerName.includes('lady') ||
        // Common female names
        ['sophie', 'emma', 'olivia', 'ava', 'isabella', 'mia', 'emily', 'charlotte'].some(n => lowerName.includes(n))) {
      return 'female';
    }
    
    // Check for male indicators
    if (lowerName.includes('man') || lowerName.includes('male') || 
        lowerName.includes('boy') || lowerName.includes('guy') ||
        // Common male names
        ['john', 'mike', 'david', 'james', 'robert', 'william', 'thomas'].some(n => lowerName.includes(n))) {
      return 'male';
    }
    
    return undefined;
  }

  /**
   * Fetch all avatar groups
   * @returns Array of avatar groups
   */
  public async fetchAvatarGroups(): Promise<HeyGenAvatarGroup[]> {
    if (!HEYGEN_API_KEY) {
      throw new ApiError('HeyGen API key not configured', 'HEYGEN_NOT_CONFIGURED');
    }

    try {
      console.log('📋 Fetching avatar groups...');

      const response = await fetchWithRetry(
        `${HEYGEN_API_BASE}/avatar_group.list`,
        {
          method: 'GET',
          headers: {
            'accept': 'application/json',
            'x-api-key': HEYGEN_API_KEY,
          },
        }
      );

      const data = await response.json();

      if (data.error || !data.data?.avatar_group_list) {
        throw new ApiError('Failed to fetch avatar groups', 'FETCH_GROUPS_FAILED');
      }

      console.log(`✅ Found ${data.data.avatar_group_list.length} avatar groups`);
      return data.data.avatar_group_list;
    } catch (error) {
      console.error('❌ Failed to fetch avatar groups:', error);
      if (error instanceof ApiError) throw error;
      throw new ApiError('Failed to fetch avatar groups', 'FETCH_GROUPS_FAILED');
    }
  }

  /**
   * Fetch avatars from a specific group
   * @param groupId - Avatar group ID
   * @returns Array of avatars in the group
   */
  public async fetchAvatarsFromGroup(groupId: string): Promise<HeyGenAvatar[]> {
    if (!HEYGEN_API_KEY) {
      throw new ApiError('HeyGen API key not configured', 'HEYGEN_NOT_CONFIGURED');
    }

    try {
      console.log(`📋 Fetching avatars from group: ${groupId}...`);

      const response = await fetchWithRetry(
        `${HEYGEN_API_BASE}/avatar_group/${groupId}/avatars`,
        {
          method: 'GET',
          headers: {
            'accept': 'application/json',
            'x-api-key': HEYGEN_API_KEY,
          },
        }
      );

      const data = await response.json();
      console.log(`📦 Raw avatar list response for group ${groupId}:`, JSON.stringify(data, null, 2));

      if (data.error) {
        console.error('❌ API error fetching avatars from group:', data.error);
        throw new ApiError('Failed to fetch avatars from group', 'FETCH_AVATARS_FAILED');
      }

      if (!data.data?.avatar_list) {
        console.error('❌ No avatar_list in response. Keys:', data.data ? Object.keys(data.data) : 'no data');
        throw new ApiError('Failed to fetch avatars from group', 'FETCH_AVATARS_FAILED');
      }

      console.log(`📦 First avatar in list:`, JSON.stringify(data.data.avatar_list[0], null, 2));

      // Map the API response to our interface format
      const avatars = data.data.avatar_list
        .filter((avatar: any) => avatar.status === 'completed' || !avatar.status)
        .map((avatar: any) => {
          // Detect if this is a talking photo
          const isTalkingPhoto = 
            avatar.business_type === 'generated' || 
            avatar.image_url?.includes('/talking_photo/');
          
          const mapped = {
            id: avatar.id || avatar.avatar_id,
            name: avatar.name || avatar.avatar_name,
            image_url: avatar.image_url || avatar.preview_image_url || avatar.preview_image || '',
            preview_video_url: avatar.preview_video_url || avatar.motion_preview_url,
            gender: avatar.gender,
            status: avatar.status || 'completed',
            group_id: groupId,
            default_voice_id: avatar.default_voice_id,
            business_type: avatar.business_type,
            is_talking_photo: isTalkingPhoto,
          };
          console.log(`   Mapped avatar: ${mapped.name} -> ID: ${mapped.id} (${isTalkingPhoto ? 'talking photo' : 'regular avatar'})`);
          return mapped;
        });

      console.log(`✅ Found ${avatars.length} available avatars in group`);
      return avatars;
    } catch (error) {
      console.error('❌ Failed to fetch avatars from group:', error);
      if (error instanceof ApiError) throw error;
      throw new ApiError('Failed to fetch avatars from group', 'FETCH_AVATARS_FAILED');
    }
  }

  /**
   * Fetch all available avatar groups (private groups only) and their avatars
   * @param forceRefresh - If true, bypass cache and fetch fresh data
   * @returns Array of all available avatars from private groups
   */
  public async fetchAllAvailableAvatars(forceRefresh: boolean = false): Promise<HeyGenAvatar[]> {
    if (!HEYGEN_API_KEY) {
      throw new ApiError('HeyGen API key not configured', 'HEYGEN_NOT_CONFIGURED');
    }

    // Try to load from cache first (unless force refresh)
    if (!forceRefresh) {
      try {
        const cachedData = await AsyncStorage.getItem(AVATAR_CACHE_KEY);
        if (cachedData) {
          const { avatars, timestamp } = JSON.parse(cachedData);
          const age = Date.now() - timestamp;
          
          if (age < AVATAR_CACHE_DURATION) {
            console.log(`✅ Loaded ${avatars.length} avatars from cache (age: ${Math.round(age / 1000 / 60)} minutes)`);
            return avatars;
          } else {
            console.log('📋 Cache expired, fetching fresh data...');
          }
        }
      } catch (error) {
        console.warn('⚠️ Failed to load avatar cache:', error);
      }
    } else {
      console.log('📋 Force refresh requested, bypassing cache...');
    }

    try {
      console.log('📋 Fetching avatar groups from API...');

      // Step 1: Fetch all avatar groups
      const response = await fetchWithRetry(
        `${HEYGEN_API_BASE}/avatar_group.list?is_public=false`,
        {
          method: 'GET',
          headers: {
            'accept': 'application/json',
            'x-api-key': HEYGEN_API_KEY,
          },
        }
      );

      const data = await response.json();

      if (data.error) {
        console.error('❌ API returned error:', data.error);
        throw new ApiError(`Failed to fetch avatar groups: ${data.error.message || data.error}`, 'FETCH_AVATARS_FAILED');
      }

      if (!data.data?.avatar_group_list) {
        console.error('❌ No avatar_group_list in response');
        throw new ApiError('Failed to fetch avatar groups - unexpected response structure', 'FETCH_AVATARS_FAILED');
      }

      const groups = data.data.avatar_group_list;
      console.log(`✅ Found ${groups.length} avatar groups`);

      // Step 2: Fetch avatars from each group
      const allAvatars: HeyGenAvatar[] = [];
      
      for (const group of groups) {
        try {
          console.log(`   📥 Fetching avatars from group: ${group.name} (${group.id})`);
          const groupAvatars = await this.fetchAvatarsFromGroup(group.id);
          
          // Infer gender from group name if not set
          const inferredGender = this.inferGenderFromName(group.name);
          
          // Add group name, default voice, and inferred gender to each avatar
          const enrichedAvatars = groupAvatars.map(avatar => ({
            ...avatar,
            group_name: group.name,
            default_voice_id: avatar.default_voice_id || group.default_voice_id,
            gender: avatar.gender || inferredGender,
            is_talking_photo: avatar.is_talking_photo, // Preserve talking photo flag
          }));
          
          allAvatars.push(...enrichedAvatars);
          console.log(`      ✅ Added ${groupAvatars.length} avatars from ${group.name}`);
        } catch (error) {
          console.error(`      ⚠️ Failed to fetch avatars from group ${group.name}:`, error);
          // Continue with other groups even if one fails
        }
      }

      console.log(`✅ Total avatars loaded: ${allAvatars.length}`);
      if (allAvatars.length > 0) {
        console.log(`   Sample avatar:`, allAvatars[0]);
      }
      
      // Save to cache
      try {
        await AsyncStorage.setItem(AVATAR_CACHE_KEY, JSON.stringify({
          avatars: allAvatars,
          timestamp: Date.now(),
        }));
        console.log('💾 Avatars cached successfully');
      } catch (error) {
        console.warn('⚠️ Failed to cache avatars:', error);
      }
      
      return allAvatars;
    } catch (error) {
      console.error('❌ Failed to fetch avatars:', error);
      if (error instanceof ApiError) throw error;
      throw new ApiError('Failed to fetch avatars', 'FETCH_AVATARS_FAILED');
    }
  }

  /**
   * Generate weather forecast script using OpenRouter
   * @param weatherData - Current weather and forecast data
   * @param config - Script configuration (tone, focus, avatar, etc.)
   * @returns Generated script text
   */
  public async generateScript(
    weatherData: WeatherData,
    config: VideoScriptConfig
  ): Promise<VideoScriptResult> {
    if (!this.isConfigured) {
      throw new ApiError('HeyGen service not configured', 'HEYGEN_NOT_CONFIGURED');
    }

    try {
      console.log('🎬 Generating weather forecast script...');
      console.log(`   Location: ${locationName}`);
      console.log(`   Avatar: ${config.avatar}`);
      console.log(`   Tone: ${config.tone}`);
      console.log(`   Focus: ${config.focus}`);

      const { currentConditions, forecast, locationName } = weatherData;
      
      // Log the raw weather data being used
      console.log('\n📊 Weather Data for Script Generation:');
      console.log('   Current Conditions:', JSON.stringify(currentConditions, null, 2));
      console.log('   7-Day Forecast:', JSON.stringify(forecast?.days?.slice(0, 7), null, 2));
      
      // Extract comprehensive current conditions
      // Note: Using actual structure from currentConditionsService
      const current = {
        temp: currentConditions?.temperature,
        feelsLike: currentConditions?.temperatureFeelsLike,
        description: currentConditions?.conditionText,
        humidity: currentConditions?.humidity,
        windSpeed: currentConditions?.windSpeed,
        windDirection: currentConditions?.windDirectionCardinal,
        uvIndex: currentConditions?.uvIndex,
        visibility: currentConditions?.visibility,
        cloudCeiling: currentConditions?.cloudCeiling,
        precipitation1Hour: currentConditions?.precipitation1Hour,
        precipitation24Hour: currentConditions?.precipitation24Hour,
      };

      // Extract detailed 7-day forecast
      // Note: Using actual structure from sevenDayForecastService (days array, not daily)
      const forecastDays = forecast?.days?.slice(0, 7) || [];
      const forecastDetails = forecastDays.map((day: any, idx: number) => {
        const dayName = idx === 0 ? 'Today' : idx === 1 ? 'Tomorrow' : day.dayOfWeek || `Day ${idx + 1}`;
        return {
          day: dayName,
          date: day.validTimeLocal,
          highTemp: day.temperatureMax,
          lowTemp: day.temperatureMin,
          description: day.wxPhraseLong || day.wxPhraseShort || day.narrative,
          precipChance: day.precipChance,
          windSpeed: day.windSpeed,
          windDirection: day.windDirectionCardinal,
          humidity: day.humidity,
          uvIndex: day.uvIndex,
        };
      });

      // Format current conditions for prompt
      const currentConditionsText = `
Temperature: ${current.temp}°F (Feels like ${current.feelsLike}°F)
Conditions: ${current.description}
Humidity: ${current.humidity}%
Wind: ${current.windSpeed} mph ${current.windDirection ? `from ${current.windDirection}` : ''}
${current.uvIndex !== undefined ? `UV Index: ${current.uvIndex}` : ''}
${current.visibility !== undefined ? `Visibility: ${current.visibility} miles` : ''}
${current.cloudCeiling !== undefined ? `Cloud Ceiling: ${current.cloudCeiling} feet` : ''}
${current.precipitation1Hour !== undefined ? `Precipitation (1hr): ${current.precipitation1Hour} inches` : ''}
${current.precipitation24Hour !== undefined ? `Precipitation (24hr): ${current.precipitation24Hour} inches` : ''}`.trim();

      // Format forecast for prompt
      const forecastText = forecastDetails.map(day => `
${day.day}:
  High: ${day.highTemp}°F, Low: ${day.lowTemp}°F
  Conditions: ${day.description}
  ${day.precipChance !== undefined ? `Precipitation: ${day.precipChance}% chance` : ''}
  ${day.windSpeed !== undefined ? `Wind: ${day.windSpeed} mph ${day.windDirection || ''}` : ''}
  ${day.humidity !== undefined ? `Humidity: ${day.humidity}%` : ''}
  ${day.uvIndex !== undefined ? `UV Index: ${day.uvIndex}` : ''}`).join('\n');

      // Log extracted and formatted data
      console.log('\n📋 Formatted Weather Data for Prompt:');
      console.log('   Current Conditions:');
      console.log(`      Temp: ${current.temp}°F (Feels like: ${current.feelsLike}°F)`);
      console.log(`      Description: ${current.description}`);
      console.log(`      Humidity: ${current.humidity}%`);
      console.log(`      Wind: ${current.windSpeed} mph ${current.windDirection || ''}`);
      console.log(`      UV Index: ${current.uvIndex !== undefined ? current.uvIndex : 'N/A'}`);
      console.log(`      Visibility: ${current.visibility !== undefined ? current.visibility + ' miles' : 'N/A'}`);
      console.log(`      Cloud Ceiling: ${current.cloudCeiling !== undefined ? current.cloudCeiling + ' feet' : 'N/A'}`);
      console.log(`      Precip (1hr): ${current.precipitation1Hour !== undefined ? current.precipitation1Hour + ' in' : 'N/A'}`);
      console.log(`      Precip (24hr): ${current.precipitation24Hour !== undefined ? current.precipitation24Hour + ' in' : 'N/A'}`);
      
      console.log('\n   Forecast Summary:');
      forecastDetails.forEach((day, idx) => {
        console.log(`      ${day.day}: ${day.highTemp}°/${day.lowTemp}° - ${day.description} (${day.precipChance !== undefined ? day.precipChance : 0}% precip)`);
      });
      
      console.log(`\n   Total forecast days: ${forecastDetails.length}`);

      // Use custom avatar name if provided, otherwise use default based on gender
      const avatarName = config.avatarName?.trim() || (config.avatar === 'woman' ? 'Weather Woman' : 'Weather Man');
      console.log(`   Avatar name for script: "${avatarName}"${config.avatarName?.trim() ? ' (custom)' : ' (default)'}`);
      
      // Always generate 3 separate scripts based on time horizons
      console.log('\n🎬 Generating 3-scene script (Current, Up Next, Week Ahead)...');
      
      // Extract next 2 days and remaining days for different scenes
      const nextTwoDays = forecastDetails.slice(0, 2);
      const weekAhead = forecastDetails.slice(0, 7);
      
      {
        // Scene 1: Current Conditions (Intro)
        const currentSystemPrompt = `You are a weather forecast script writer for video content. Generate the CURRENT CONDITIONS scene for a weather forecaster avatar.

CRITICAL RULES:
1. Use ONLY the weather data provided below - do not make up, assume, or infer any information
2. If specific data is missing or "N/A", do not mention that aspect at all
3. The script MUST start with: "Hi! I am ${avatarName} and this is my weather." followed by a brief pause
4. Keep the script very concise: 10-15 seconds (approximately 25-40 words total)
5. Focus ONLY on greeting and RIGHT NOW current conditions
6. Natural speech patterns with appropriate pauses
7. No stage directions, visual cues, or meta-commentary
8. Do NOT mention upcoming forecast - that will be in separate scenes

STYLE REQUIREMENTS:
- Tone: ${TONE_DESCRIPTIONS[config.tone]}

OUTPUT FORMAT:
Generate ONLY the spoken script text. Start with "Hi! I am ${avatarName} and this is my weather." followed by current conditions.`;

        const currentUserPrompt = `Location: ${locationName}

=== CURRENT CONDITIONS (RIGHT NOW) ===
${currentConditionsText}

INSTRUCTIONS:
Create the intro scene covering ONLY the greeting and current conditions. Keep it brief (25-40 words).
- Start with "Hi! I am ${avatarName} and this is my weather." + pause
- Mention current conditions only (what it's like RIGHT NOW)
- Do not mention any forecast or upcoming weather`;

        // Scene 2: Up Next (Next 1-2 Days)
        const upNextSystemPrompt = `You are a weather forecast script writer. Generate the UP NEXT scene covering the next day or two of weather.

CRITICAL RULES:
1. Use ONLY the forecast data provided below - do not make up, assume, or infer any information
2. If specific data is missing or "N/A", do not mention that aspect at all
3. Keep the script concise: 12-18 seconds (approximately 30-45 words)
4. Focus on TODAY and TOMORROW (or next 1-2 days)
5. Natural speech patterns with appropriate pauses
6. No stage directions, visual cues, or meta-commentary
7. Do NOT include greetings - get straight to the forecast

STYLE REQUIREMENTS:
- Tone: ${TONE_DESCRIPTIONS[config.tone]}

OUTPUT FORMAT:
Generate ONLY the spoken text for the next day or two of weather.`;

        // Format next 2 days forecast
        const nextTwoDaysText = nextTwoDays.map(day => `
${day.day}:
  High: ${day.highTemp}°F, Low: ${day.lowTemp}°F
  Conditions: ${day.description}
  ${day.precipChance !== undefined ? `Precipitation: ${day.precipChance}% chance` : ''}
  ${day.windSpeed !== undefined ? `Wind: ${day.windSpeed} mph ${day.windDirection || ''}` : ''}`).join('\n');

        const upNextUserPrompt = `Location: ${locationName}

=== NEXT 1-2 DAYS FORECAST ===
${nextTwoDaysText}

INSTRUCTIONS:
Create the up next scene covering TODAY and TOMORROW (or next 1-2 days). Keep it brief (30-45 words).
- Focus on what's coming in the next day or two
- Mention key weather changes or patterns
- Use only the forecast data provided`;

        // Scene 3: Week Ahead
        const weekAheadSystemPrompt = `You are a weather forecast script writer. Generate the WEEK AHEAD scene covering the full 7-day forecast.

CRITICAL RULES:
1. Use ONLY the forecast data provided below - do not make up, assume, or infer any information
2. If specific data is missing or "N/A", do not mention that aspect at all
3. Keep the script concise: 15-20 seconds (approximately 35-50 words)
4. Focus on the full week's weather trends and patterns
5. Natural speech patterns with appropriate pauses
6. No stage directions, visual cues, or meta-commentary
7. Include a brief, friendly sign-off at the end

STYLE REQUIREMENTS:
- Tone: ${TONE_DESCRIPTIONS[config.tone]}

OUTPUT FORMAT:
Generate ONLY the spoken text about the week ahead with a sign-off.`;

        const weekAheadUserPrompt = `Location: ${locationName}

=== FULL 7-DAY FORECAST ===
${forecastText}

INSTRUCTIONS:
Create the week ahead scene covering the full 7-day forecast. Keep it brief (35-50 words).
- Talk about weekly weather trends and patterns
- Mention any significant changes throughout the week
- End with a friendly, brief sign-off
- Use only the forecast data provided`;

        console.log('\n🤖 Generating Scene 1 (Current Conditions)...');
        const currentResponse = await fetchWithRetry(
          'https://openrouter.ai/api/v1/chat/completions',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${process.env.EXPO_PUBLIC_OPENROUTER_API_KEY}`,
              'HTTP-Referer': 'https://weather.brainivy.com',
              'X-Title': 'Weather AI POC',
            },
            body: JSON.stringify({
              model: 'anthropic/claude-3.5-sonnet',
              messages: [
                { role: 'system', content: currentSystemPrompt },
                { role: 'user', content: currentUserPrompt },
              ],
              temperature: 0.8,
              max_tokens: 150,
            }),
          }
        );

        console.log('\n🤖 Generating Scene 2 (Up Next - Next 1-2 Days)...');
        const upNextResponse = await fetchWithRetry(
          'https://openrouter.ai/api/v1/chat/completions',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${process.env.EXPO_PUBLIC_OPENROUTER_API_KEY}`,
              'HTTP-Referer': 'https://weather.brainivy.com',
              'X-Title': 'Weather AI POC',
            },
            body: JSON.stringify({
              model: 'anthropic/claude-3.5-sonnet',
              messages: [
                { role: 'system', content: upNextSystemPrompt },
                { role: 'user', content: upNextUserPrompt },
              ],
              temperature: 0.8,
              max_tokens: 150,
            }),
          }
        );

        console.log('\n🤖 Generating Scene 3 (Week Ahead)...');
        const weekAheadResponse = await fetchWithRetry(
          'https://openrouter.ai/api/v1/chat/completions',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${process.env.EXPO_PUBLIC_OPENROUTER_API_KEY}`,
              'HTTP-Referer': 'https://weather.brainivy.com',
              'X-Title': 'Weather AI POC',
            },
            body: JSON.stringify({
              model: 'anthropic/claude-3.5-sonnet',
              messages: [
                { role: 'system', content: weekAheadSystemPrompt },
                { role: 'user', content: weekAheadUserPrompt },
              ],
              temperature: 0.8,
              max_tokens: 150,
            }),
          }
        );

        const currentData = await currentResponse.json();
        const upNextData = await upNextResponse.json();
        const weekAheadData = await weekAheadResponse.json();
        
        if (!currentData.choices?.[0]?.message?.content ||
            !upNextData.choices?.[0]?.message?.content ||
            !weekAheadData.choices?.[0]?.message?.content) {
          throw new ApiError('Invalid response from script generation', 'INVALID_RESPONSE');
        }

        const currentScript = currentData.choices[0].message.content.trim();
        const upNextScript = upNextData.choices[0].message.content.trim();
        const weekAheadScript = weekAheadData.choices[0].message.content.trim();
        
        console.log('\n✅ 3-scene scripts generated successfully');
        console.log('\n📝 Scene 1 (Current Conditions):');
        console.log('─────────────────────────────────────────────');
        console.log(currentScript);
        console.log(`Length: ${currentScript.length} chars (${currentScript.split(' ').length} words)`);
        console.log('\n📝 Scene 2 (Up Next - Next 1-2 Days):');
        console.log('─────────────────────────────────────────────');
        console.log(upNextScript);
        console.log(`Length: ${upNextScript.length} chars (${upNextScript.split(' ').length} words)`);
        console.log('\n📝 Scene 3 (Week Ahead):');
        console.log('─────────────────────────────────────────────');
        console.log(weekAheadScript);
        console.log(`Length: ${weekAheadScript.length} chars (${weekAheadScript.split(' ').length} words)`);
        console.log('─────────────────────────────────────────────');

        return {
          currentScript,
          upNextScript,
          weekAheadScript,
        };
      }
    } catch (error) {
      console.error('❌ Failed to generate script:', error);
      if (error instanceof ApiError) throw error;
      throw new ApiError(
        error instanceof Error ? error.message : 'Failed to generate script',
        'SCRIPT_GENERATION_FAILED'
      );
    }
  }

  /**
   * Create video with HeyGen API
   * @param config - Video generation configuration including script and avatar
   * @returns Video generation result with video ID and status
   */
  public async createVideo(
    config: VideoGenerationConfig
  ): Promise<VideoGenerationResult> {
    if (!this.isConfigured) {
      throw new ApiError('HeyGen service not configured', 'HEYGEN_NOT_CONFIGURED');
    }

    try {
      console.log('🎥 Creating HeyGen video with 3 scenes...');
      console.log(`   Avatar: ${config.avatar}`);
      console.log(`   Current script length: ${config.currentScript.length} characters`);
      console.log(`   Up Next script length: ${config.upNextScript.length} characters`);
      console.log(`   Week Ahead script length: ${config.weekAheadScript.length} characters`);
      console.log(`   Provided avatarId: ${config.avatarId || 'none'}`);

      // Select avatar ID - use provided avatarId, or fall back to env vars based on gender
      const avatarId = config.avatarId || 
        (config.avatar === 'woman' ? WEATHER_WOMAN_ID! : WEATHER_MAN_ID!);
      
      // Use avatar's default voice if available, otherwise fall back to gender-based defaults
      const voiceId = config.avatarVoiceId || 
        (config.avatar === 'woman' 
          ? (WEATHER_WOMAN_VOICE_ID || DEFAULT_FEMALE_VOICE_ID)
          : (WEATHER_MAN_VOICE_ID || DEFAULT_MALE_VOICE_ID));

      console.log(`   Using avatar ID: ${avatarId}`);
      console.log(`   Using voice ID: ${voiceId}${config.avatarVoiceId ? ' (from avatar)' : ' (fallback)'}`);
      console.log(`   Is talking photo: ${config.isTalkingPhoto || false}`);

      // Calculate dimensions and scale based on aspect ratio
      const aspectRatio = config.aspectRatio || '9:16'; // Default to vertical/portrait
      let width: number, height: number, scale: number;
      
      if (aspectRatio === '9:16') {
        // Vertical/Portrait - common for mobile/social media
        width = 270;
        height = 480;
        scale = 1.3; // Moderate scale to fill portrait frame without cutting off
      } else {
        // 16:9 - Horizontal/Landscape - standard widescreen
        width = 854;
        height = 480;
        scale = 1.0; // Normal scale for landscape
      }

      console.log(`   Aspect ratio: ${aspectRatio} (${width}x${height}, scale: ${scale})`);

      // Determine if we have any backgrounds to show
      const hasBackgrounds = !!config.currentBackgroundUrl || !!config.upNextBackgroundUrl || !!config.weekAheadBackgroundUrl;
      
      // Helper function to create character object with optional positioning
      // offset_x: positive moves right, negative moves left (0 = center)
      // offset_y: positive moves down, negative moves up (0 = center)
      const createCharacterObject = (offsetX: number = 0, offsetY: number = 0) => {
        const charObj: any = {
          type: config.isTalkingPhoto ? 'talking_photo' : 'avatar',
          scale: scale,
        };

        // Add positioning offsets if not centered
        if (offsetX !== 0) {
          charObj.offset_x = offsetX;
        }
        if (offsetY !== 0) {
          charObj.offset_y = offsetY;
        }

        // Add the appropriate ID field based on type
        if (config.isTalkingPhoto) {
          charObj.talking_photo_id = avatarId;
        } else {
          charObj.avatar_id = avatarId;
          charObj.avatar_style = 'normal';
        }

        // Enable matting (transparent background) when we have custom backgrounds
        if (hasBackgrounds) {
          charObj.matting = true;
        }

        return charObj;
      };

      // Build video_inputs array (3 scenes based on time horizons)
      const videoInputs: any[] = [];
      
      console.log('   Background URLs:');
      console.log('     - Current:', config.currentBackgroundUrl || 'none');
      console.log('     - Up Next:', config.upNextBackgroundUrl || 'none');
      console.log('     - Week Ahead:', config.weekAheadBackgroundUrl || 'none');
      console.log('   Has backgrounds:', hasBackgrounds);
      if (hasBackgrounds) {
        console.log('   ✓ Enabling avatar matting for transparent background');
      }

      // Scene 1: Current Conditions (avatar on RIGHT side)
      console.log('   ✓ Creating Scene 1: Current Conditions (avatar on right)');
      const scene1: any = {
        character: createCharacterObject(0.3, 0), // Offset right by 0.3 (30% of width)
        voice: {
          type: 'text',
          input_text: config.currentScript,
          voice_id: voiceId,
        },
      };
      
      // Add background if available
      if (config.currentBackgroundUrl) {
        console.log('     - Adding background to current scene');
        scene1.background = {
          type: 'image',
          url: config.currentBackgroundUrl,
        };
      }
      
      videoInputs.push(scene1);

      // Scene 2: Up Next (avatar CENTERED)
      console.log('   ✓ Creating Scene 2: Up Next (avatar centered)');
      const scene2: any = {
        character: createCharacterObject(0, 0), // Centered (no offset)
        voice: {
          type: 'text',
          input_text: config.upNextScript,
          voice_id: voiceId,
        },
      };
      
      // Add background if available
      if (config.upNextBackgroundUrl) {
        console.log('     - Adding background to up next scene');
        scene2.background = {
          type: 'image',
          url: config.upNextBackgroundUrl,
        };
      }
      
      videoInputs.push(scene2);

      // Scene 3: Week Ahead (avatar CENTERED)
      console.log('   ✓ Creating Scene 3: Week Ahead (avatar centered)');
      const scene3: any = {
        character: createCharacterObject(0, 0), // Centered (no offset)
        voice: {
          type: 'text',
          input_text: config.weekAheadScript,
          voice_id: voiceId,
        },
      };
      
      // Add background if available
      if (config.weekAheadBackgroundUrl) {
        console.log('     - Adding background to week ahead scene');
        scene3.background = {
          type: 'image',
          url: config.weekAheadBackgroundUrl,
        };
      }
      
      videoInputs.push(scene3);

      console.log(`   Total scenes: ${videoInputs.length} (always 3)`);

      // Build request payload
      // Note: Using 480p resolution to work with free/basic plans
      // Higher resolutions like 720p (1280x720) or 1080p (1920x1080) require paid plans
      const requestPayload = {
        title: `Weather Forecast - ${config.locationName}`,
        dimension: {
          width,
          height,
        },
        video_inputs: videoInputs,
      };

      console.log('📦 Request payload summary:');
      console.log('   Title:', requestPayload.title);
      console.log('   Dimensions:', `${width}x${height}`);
      console.log('   Scenes:', videoInputs.length);
      videoInputs.forEach((scene, index) => {
        console.log(`   Scene ${index + 1}:`);
        console.log(`     - Has matting: ${scene.character.matting || false}`);
        console.log(`     - Has background: ${!!scene.background}`);
        if (scene.background) {
          console.log(`     - Background type: ${scene.background.type}`);
        }
      });
      console.log('📦 Full payload:', JSON.stringify(requestPayload, null, 2));

      // Create video generation request
      // Note: video_inputs is an array of "scenes". Each scene can have different
      // avatars, backgrounds, or scripts. When infographic is included, we create
      // 3 scenes: avatar intro, infographic with voiceover, avatar wrap-up.
      const response = await fetchWithRetry(
        `${HEYGEN_API_BASE}/video/generate`,
        {
          method: 'POST',
          headers: {
            'accept': 'application/json',
            'content-type': 'application/json',
            'x-api-key': HEYGEN_API_KEY!,
          },
          body: JSON.stringify(requestPayload),
        },
        30000 // 30 second timeout for video generation
      );

      const data = await response.json();
      console.log('📦 Video creation response:', JSON.stringify(data, null, 2));

      if (!data.data?.video_id) {
        console.error('HeyGen API error:', data);
        
        // Provide more helpful error messages for common issues
        let errorMessage = data.error?.message || data.message || 'Failed to create video';
        
        if (data.error?.code === 'avatar_not_found') {
          errorMessage = `Avatar not found. Please check your avatar IDs in environment variables.\n\n` +
            `Current avatar ID: ${avatarId}\n` +
            `To find valid avatar IDs, call: GET https://api.heygen.com/v2/avatars\n` +
            `See docs/heygen-avatar-setup.md for detailed instructions.`;
        } else if (data.error?.code === 'invalid_parameter') {
          errorMessage = `Invalid parameter: ${data.error.message}\n` +
            `Please check your configuration and environment variables.`;
        }
        
        throw new ApiError(errorMessage, data.error?.code || 'VIDEO_CREATION_FAILED');
      }

      const videoId = data.data.video_id;
      
      console.log('✅ Video creation initiated');
      console.log(`   Video ID: ${videoId}`);

      return {
        videoId,
        status: 'processing',
      };
    } catch (error) {
      console.error('❌ Failed to create video:', error);
      if (error instanceof ApiError) throw error;
      throw new ApiError(
        error instanceof Error ? error.message : 'Failed to create video',
        'VIDEO_CREATION_FAILED'
      );
    }
  }

  /**
   * Check video generation status
   * @param videoId - HeyGen video ID
   * @returns Video status and URL if completed
   */
  public async checkVideoStatus(videoId: string): Promise<VideoGenerationResult> {
    if (!this.isConfigured) {
      throw new ApiError('HeyGen service not configured', 'HEYGEN_NOT_CONFIGURED');
    }

    try {
      console.log(`🔍 Checking video status for ID: ${videoId}`);
      const response = await fetchWithRetry(
        `https://api.heygen.com/v1/video_status.get?video_id=${videoId}`,
        {
          method: 'GET',
          headers: {
            'accept': 'application/json',
            'x-api-key': HEYGEN_API_KEY!,
          },
        }
      );

      // Check if response is actually JSON
      const contentType = response.headers.get('content-type');
      console.log(`   Response content-type: ${contentType}`);
      console.log(`   Response status: ${response.status}`);
      
      if (!contentType?.includes('application/json')) {
        const text = await response.text();
        console.error('❌ Non-JSON response received:', text.substring(0, 500));
        throw new ApiError('Server returned non-JSON response', 'INVALID_RESPONSE_TYPE');
      }

      const data = await response.json();

      if (!data.data) {
        console.error('❌ Invalid response structure:', data);
        throw new ApiError('Invalid status response', 'INVALID_RESPONSE');
      }

      const status = data.data.status as 'pending' | 'processing' | 'completed' | 'failed';
      const videoUrl = data.data.video_url;
      const errorData = data.data.error || data.data.message;
      
      // Stringify error if it's an object
      const errorMessage = errorData 
        ? (typeof errorData === 'object' ? JSON.stringify(errorData, null, 2) : errorData)
        : undefined;

      console.log(`   Video status: ${status}`);
      if (status === 'failed') {
        console.error(`   Full status data:`, JSON.stringify(data.data, null, 2));
        if (errorMessage) {
          console.error(`   Error message:`, errorMessage);
        }
      }

      return {
        videoId,
        status,
        videoUrl,
        error: errorMessage,
      };
    } catch (error) {
      console.error('❌ Failed to check video status:', error);
      if (error instanceof ApiError) throw error;
      throw new ApiError(
        error instanceof Error ? error.message : 'Failed to check video status',
        'STATUS_CHECK_FAILED'
      );
    }
  }

  /**
   * Poll for video completion
   * @param videoId - HeyGen video ID
   * @param maxAttempts - Maximum number of polling attempts (default: 120 = 10 minutes)
   * @param intervalMs - Polling interval in milliseconds (default: 5000)
   * @returns Completed video result with URL
   */
  public async pollVideoCompletion(
    videoId: string,
    maxAttempts: number = 120,
    intervalMs: number = 5000
  ): Promise<VideoGenerationResult> {
    console.log('🔄 Polling for video completion...');
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const result = await this.checkVideoStatus(videoId);
      
      console.log(`   Attempt ${attempt}/${maxAttempts}: ${result.status}`);

      if (result.status === 'completed') {
        console.log('✅ Video completed!');
        console.log(`   URL: ${result.videoUrl}`);
        return result;
      }

      if (result.status === 'failed') {
        const errorMsg = result.error 
          ? `Video generation failed: ${result.error}`
          : 'Video generation failed';
        console.error(`❌ ${errorMsg}`);
        throw new ApiError(errorMsg, 'VIDEO_GENERATION_FAILED');
      }

      // Wait before next poll
      if (attempt < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, intervalMs));
      }
    }

    throw new ApiError('Video generation timeout', 'VIDEO_TIMEOUT');
  }
}

// Export singleton instance
export const heygenVideoService = new HeyGenVideoService();

