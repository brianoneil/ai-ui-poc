/**
 * Weather Story Generator
 * 
 * Utilities for generating weather narratives and stories
 * for the infographic component.
 */

import { SevenDayForecastDay } from '@/services/sevenDayForecastService';
import { CurrentConditionsData } from '@/services/currentConditionsService';

export interface WeatherTrend {
  type: 'warming' | 'cooling' | 'stable' | 'variable';
  description: string;
  magnitude: number; // degrees change
}

export interface WeatherPattern {
  hasPrecipitation: boolean;
  precipDays: number[];
  hasExtremeTemp: boolean;
  extremeType?: 'hot' | 'cold';
  bestDay: number; // index of best weather day
  worstDay: number; // index of worst weather day
}

/**
 * Analyze the 7-day forecast for trends
 */
export function analyzeWeatherTrend(days: SevenDayForecastDay[]): WeatherTrend {
  if (days.length < 2) {
    return { type: 'stable', description: 'Limited data available', magnitude: 0 };
  }

  const temps = days
    .slice(0, 7)
    .map(d => (d.temperatureMax ?? 70) + (d.temperatureMin ?? 50)) / 2;
  
  const firstHalf = days.slice(0, 3);
  const secondHalf = days.slice(4, 7);
  
  const firstAvg = firstHalf.reduce((sum, d) => sum + ((d.temperatureMax ?? 70) + (d.temperatureMin ?? 50)) / 2, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((sum, d) => sum + ((d.temperatureMax ?? 70) + (d.temperatureMin ?? 50)) / 2, 0) / (secondHalf.length || 1);
  
  const change = secondAvg - firstAvg;
  const magnitude = Math.abs(change);

  // Calculate variability
  const maxTemp = Math.max(...days.map(d => d.temperatureMax ?? 70));
  const minTemp = Math.min(...days.map(d => d.temperatureMin ?? 50));
  const range = maxTemp - minTemp;

  if (range > 30) {
    return { type: 'variable', description: 'Significant temperature swings expected', magnitude: range };
  }

  if (change > 5) {
    return { type: 'warming', description: 'Temperatures trending warmer', magnitude };
  } else if (change < -5) {
    return { type: 'cooling', description: 'Temperatures trending cooler', magnitude };
  }
  
  return { type: 'stable', description: 'Temperatures remaining steady', magnitude };
}

/**
 * Analyze weather patterns for the week
 */
export function analyzeWeatherPattern(days: SevenDayForecastDay[]): WeatherPattern {
  const precipDays: number[] = [];
  let bestDayIndex = 0;
  let worstDayIndex = 0;
  let bestScore = -Infinity;
  let worstScore = Infinity;

  days.forEach((day, index) => {
    // Check for precipitation
    if ((day.precipChance ?? 0) >= 40 || day.qpf > 0.1) {
      precipDays.push(index);
    }

    // Score each day (higher is better weather)
    // Good: clear skies, moderate temps, low precip chance
    const tempScore = 100 - Math.abs((day.temperatureMax ?? 70) - 75); // Ideal around 75°F
    const precipScore = 100 - (day.precipChance ?? 0);
    const score = tempScore * 0.4 + precipScore * 0.6;

    if (score > bestScore) {
      bestScore = score;
      bestDayIndex = index;
    }
    if (score < worstScore) {
      worstScore = score;
      worstDayIndex = index;
    }
  });

  // Check for extreme temperatures
  const maxTemp = Math.max(...days.map(d => d.temperatureMax ?? 70));
  const minTemp = Math.min(...days.map(d => d.temperatureMin ?? 50));
  const hasExtremeTemp = maxTemp > 95 || minTemp < 32;
  const extremeType = maxTemp > 95 ? 'hot' : minTemp < 32 ? 'cold' : undefined;

  return {
    hasPrecipitation: precipDays.length > 0,
    precipDays,
    hasExtremeTemp,
    extremeType,
    bestDay: bestDayIndex,
    worstDay: worstDayIndex,
  };
}

/**
 * Generate a simple weather story without AI
 * This is a fallback/quick version that doesn't require API calls
 */
export function generateSimpleWeatherStory(
  days: SevenDayForecastDay[],
  locationName: string,
  currentConditions?: CurrentConditionsData
): string {
  if (days.length === 0) {
    return 'Weather data is currently unavailable.';
  }

  const trend = analyzeWeatherTrend(days);
  const pattern = analyzeWeatherPattern(days);
  const location = locationName.split(',')[0]; // Just city name

  const parts: string[] = [];

  // Opening
  if (currentConditions) {
    parts.push(
      `Currently ${Math.round(currentConditions.temperature)}° and ${currentConditions.conditionText.toLowerCase()} in ${location}.`
    );
  }

  // Week overview based on trend
  switch (trend.type) {
    case 'warming':
      parts.push(`Expect ${trend.description.toLowerCase()} through the week with temperatures rising.`);
      break;
    case 'cooling':
      parts.push(`${trend.description} as we head through the week.`);
      break;
    case 'variable':
      parts.push(`${trend.description} this week.`);
      break;
    default:
      parts.push('Expect relatively consistent temperatures throughout the week.');
  }

  // Precipitation info
  if (pattern.hasPrecipitation) {
    const precipDayNames = pattern.precipDays.map(i => days[i]?.dayOfWeek || '').filter(Boolean);
    if (precipDayNames.length === 1) {
      parts.push(`Rain possible on ${precipDayNames[0]}.`);
    } else if (precipDayNames.length > 1) {
      parts.push(`Chances of rain on ${precipDayNames.slice(0, -1).join(', ')} and ${precipDayNames.slice(-1)}.`);
    }
  } else {
    parts.push('Dry conditions expected throughout the week.');
  }

  // Extreme weather warning
  if (pattern.hasExtremeTemp) {
    if (pattern.extremeType === 'hot') {
      parts.push('⚠️ High temperatures expected - stay hydrated!');
    } else if (pattern.extremeType === 'cold') {
      parts.push('❄️ Cold temperatures ahead - bundle up!');
    }
  }

  // Best day recommendation
  const bestDay = days[pattern.bestDay];
  if (bestDay && pattern.bestDay > 0) {
    parts.push(`Best outdoor weather expected on ${bestDay.dayOfWeek}.`);
  }

  return parts.join(' ');
}

/**
 * Generate weather story prompts for AI generation
 * Returns a structured prompt that can be sent to an AI service
 */
export function generateWeatherStoryPrompt(
  days: SevenDayForecastDay[],
  locationName: string,
  currentConditions?: CurrentConditionsData,
  landmark?: string
): string {
  const trend = analyzeWeatherTrend(days);
  const pattern = analyzeWeatherPattern(days);

  const daysSummary = days.slice(0, 7).map((day, i) => {
    return `${day.dayOfWeek}: High ${day.temperatureMax ?? 'N/A'}°, Low ${day.temperatureMin ?? 'N/A'}°, ${day.wxPhraseShort || 'N/A'}, ${day.precipChance ?? 0}% chance of rain`;
  }).join('\n');

  return `
Generate a brief, engaging weather story (2-3 sentences) for ${locationName}.
${landmark ? `Local landmark: ${landmark}` : ''}

Current conditions: ${currentConditions ? `${Math.round(currentConditions.temperature)}°F, ${currentConditions.conditionText}` : 'N/A'}

7-Day Forecast:
${daysSummary}

Trend: ${trend.description}
${pattern.hasPrecipitation ? `Rain expected on ${pattern.precipDays.length} day(s)` : 'No significant precipitation expected'}
${pattern.hasExtremeTemp ? `Extreme ${pattern.extremeType} temperatures expected` : ''}

Write a friendly, informative summary that helps people plan their week. Keep it under 50 words.
`.trim();
}

