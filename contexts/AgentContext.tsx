import type { LayoutType } from '@/components/layouts/WeatherScreenLayout';
import { WeatherThemeName } from '@/constants/weatherThemes';
import { OpenRouterProvider } from '@/providers/OpenRouterProvider';
import { generateImage, generateWeatherScene, ImageGenerationResult } from '@/services/geminiImageService';
import { AgentDecisionTree } from 'agent-decision-tree';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

// Component size options
export type ComponentSize = 'small' | 'medium' | 'large';

// Weather component types
export type WeatherComponentType = 'compact' | 'standard' | 'detailed' | 'minimal';
export type ForecastComponentType = 'horizontal' | 'vertical' | 'cards';

// UI Decision result
export interface UIDecision {
  layoutType: LayoutType;
  weatherComponentType: WeatherComponentType;
  weatherComponentSize: ComponentSize;
  forecastComponentType: ForecastComponentType;
  forecastComponentSize: ComponentSize;
  weatherSummary?: string;
  theme?: WeatherThemeName;
}

interface AgentContextValue {
  agent: AgentDecisionTree | null;
  uiDecision: UIDecision | null;
  isDeciding: boolean;
  decideUI: (context: Record<string, any>) => Promise<void>;
  generateWeatherSummary: (weatherData: Record<string, any>) => Promise<string>;
  selectWeatherTheme: (weatherData: Record<string, any>) => Promise<WeatherThemeName>;
  generateWeatherSceneImage: (weatherData: Record<string, any>) => Promise<ImageGenerationResult | null>;
}

const AgentContext = createContext<AgentContextValue | undefined>(undefined);

interface AgentProviderProps {
  children: ReactNode;
}

/**
 * Agent Provider - manages AI-driven UI decisions
 * Uses agent-decision-tree to determine optimal UI layout and components
 */
export function AgentProvider({ children }: AgentProviderProps) {
  const [agent, setAgent] = useState<AgentDecisionTree | null>(null);
  const [uiDecision, setUiDecision] = useState<UIDecision | null>(null);
  const [isDeciding, setIsDeciding] = useState(false);

  // Initialize agent on mount
  useEffect(() => {
    const apiKey = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;

    if (!apiKey || apiKey === 'your_openai_api_key_here') {
      console.warn('OpenRouter API key not configured. Agent features will be disabled.');
      // Set default UI decision
      setUiDecision({
        layoutType: 'single-column',
        weatherComponentType: 'standard',
        weatherComponentSize: 'medium',
        forecastComponentType: 'vertical',
        forecastComponentSize: 'medium',
      });
      return;
    }

    try {
      // Setup OpenRouter provider
      const provider = new OpenRouterProvider('openrouter', {
        apiKey,
        baseUrl: 'https://openrouter.ai/api/v1',
      });

      // Setup Agent Decision Tree with OpenRouter models
      const adt = new AgentDecisionTree({
        providers: { main: provider },
        routing: {
          simple: { providerId: 'main', model: 'openai/gpt-4o-mini' },
          medium: { providerId: 'main', model: 'openai/gpt-4o' },
          complex: { providerId: 'main', model: 'openai/gpt-4o' },
          thinking: { providerId: 'main', model: 'openai/o1-preview' },
          decide: { providerId: 'main', model: 'openai/gpt-4o-mini' },
        },
      });

      setAgent(adt);
    } catch (error) {
      console.error('Failed to initialize agent:', error);
      // Set default UI decision on error
      setUiDecision({
        layoutType: 'single-column',
        weatherComponentType: 'standard',
        weatherComponentSize: 'medium',
        forecastComponentType: 'vertical',
        forecastComponentSize: 'medium',
      });
    }
  }, []);

  // Decide UI based on context
  const decideUI = async (context: Record<string, any>) => {
    if (!agent) {
      console.warn('Agent not initialized. Using default UI.');
      return;
    }

    setIsDeciding(true);

    try {
      const result = await agent.execute({
        id: `ui-decision-${Date.now()}`,
        name: 'Decide Weather UI Layout',
        description: `You are a UI decision engine. Based on the provided context, decide the optimal UI layout and components for the weather screen.

Context provided:
- Current weather conditions (temperature, condition, humidity, wind)
- Time of day (hour, period: morning/afternoon/evening)
- Screen dimensions (width, height, orientation)
- Forecast data availability

You must respond with ONLY a valid JSON object (no markdown, no explanation) with these exact fields:
{
  "layoutType": "single-column",
  "weatherComponentType": "standard",
  "weatherComponentSize": "medium",
  "forecastComponentType": "vertical",
  "forecastComponentSize": "medium"
}

Field options:
- layoutType: "single-column" | "two-column" | "grid" | "compact"
- weatherComponentType: "compact" | "standard" | "detailed" | "minimal"
- weatherComponentSize: "small" | "medium" | "large"
- forecastComponentType: "horizontal" | "vertical" | "cards"
- forecastComponentSize: "small" | "medium" | "large"

Decision guidelines:
- Mobile portrait (width < 400): Use "single-column" layout, "vertical" forecast
- Tablet/landscape: Use "two-column" or "grid" layout, "cards" or "horizontal" forecast
- Morning (6-12): Use "detailed" weather component for comprehensive info
- Afternoon (12-18): Use "standard" weather component
- Evening (18-24): Use "compact" weather component
- Night (0-6): Use "minimal" weather component
- Severe weather: Use "compact" or "minimal" to emphasize urgency
- Pleasant weather: Use "standard" or "detailed" for more information`,
        complexity: 'simple',
        context,
        outputFormat: 'json',
      });

      const decision = JSON.parse(result.content) as UIDecision;
      setUiDecision(decision);
    } catch (error) {
      console.error('Failed to decide UI:', error);
      // Keep existing decision or use default
      if (!uiDecision) {
        setUiDecision({
          layoutType: 'single-column',
          weatherComponentType: 'standard',
          weatherComponentSize: 'medium',
          forecastComponentType: 'vertical',
          forecastComponentSize: 'medium',
        });
      }
    } finally {
      setIsDeciding(false);
    }
  };

  const generateWeatherSummary = async (weatherData: Record<string, any>): Promise<string> => {
    if (!agent) {
      console.warn('Agent not initialized. Using default summary.');
      return 'Check out the weather conditions above!';
    }

    try {
      const result = await agent.execute({
        id: `weather-summary-${Date.now()}`,
        name: 'Generate Weather Summary with Historical Context',
        description: `You are a friendly, creative weather narrator with knowledge of local history. Generate a short, engaging summary of the current weather conditions that includes an interesting historical fact about the city.

Weather data provided:
- Temperature: ${weatherData.temperature}°F
- Condition: ${weatherData.condition}
- Feels like: ${weatherData.feelsLike}°F
- Humidity: ${weatherData.humidity}%
- Wind: ${weatherData.windSpeed} mph
- Location: ${weatherData.location}
- Time of day: ${weatherData.timeOfDay}

IMPORTANT: Use the time of day (${weatherData.timeOfDay}) to determine the appropriate greeting:
- sunrise/morning → "Good morning" or morning-related phrases
- midday/afternoon → "Good afternoon" or afternoon-related phrases
- sunset/evening/dusk → "Good evening" or evening-related phrases
- night/dawn → Night-time or late evening phrases

Create a 3-4 sentence summary that:
1. Starts with a greeting appropriate for ${weatherData.timeOfDay}
2. Describes the current weather in a friendly, conversational tone
3. Includes an interesting historical fact, landmark, or cultural tidbit about ${weatherData.location}
4. Connects the weather to an activity suggestion or observation
5. Uses emojis sparingly but effectively (1-2 max)
6. Matches the mood of the weather (upbeat for nice weather, cozy for rain, etc.)

Examples:
- "Good afternoon! It's a beautiful 72°F in San Francisco! ☀️ The city, founded during the 1849 Gold Rush, is showing off its famous microclimates today. Perfect weather for a walk across the Golden Gate Bridge or exploring Fisherman's Wharf."
- "Good morning! Bundle up, it's a chilly 45°F start to the day in Boston. 🌥️ This historic city, home to the Freedom Trail and America's oldest public park, feels extra atmospheric in this weather. Great day for visiting a cozy café in Beacon Hill or touring one of the many museums."
- "Rainy day vibes at 58°F in Seattle. 🌧️ The Emerald City, known for its coffee culture since the 1970s, is in its element today. Perfect weather for visiting Pike Place Market or settling into a local coffee shop with a good book."

Return ONLY the summary text, no JSON, no markdown, no extra formatting.`,
        complexity: 'simple',
        context: weatherData,
        outputFormat: 'text',
      });

      return result.content.trim();
    } catch (error) {
      console.error('Failed to generate weather summary:', error);
      return 'Enjoy the weather today!';
    }
  };

  /**
   * AI Task: Select Weather Theme
   * Uses AI to determine the best color theme based on weather conditions
   */
  const selectWeatherTheme = async (weatherData: Record<string, any>): Promise<WeatherThemeName> => {
    if (!agent) {
      console.warn('Agent not initialized, using default theme');
      return 'partlyCloudy';
    }

    try {
      const result = await agent.execute({
        id: `theme-selection-${Date.now()}`,
        name: 'Select Weather Theme',
        description: `You are a UI/UX expert specializing in weather app design. Select the most appropriate color theme based on the current weather conditions.

Weather data provided:
- Temperature: ${weatherData.temperature}°F
- Condition: ${weatherData.condition}
- Is Day: ${weatherData.isDay}
- Humidity: ${weatherData.humidity}%
- Wind Speed: ${weatherData.windSpeed} mph

Available themes:
- sunny: Bright yellow/orange gradients (for clear, sunny days)
- partlyCloudy: Purple/lavender gradients (for partly cloudy conditions)
- cloudy: Gray gradients (for overcast skies)
- rainy: Blue/purple gradients (for rain, drizzle)
- stormy: Dark gray/black gradients with yellow accents (for thunderstorms)
- snowy: Light blue/white gradients (for snow, sleet)
- foggy: Light gray gradients (for fog, mist)
- clear: Deep blue gradients (for clear night skies)
- hot: Red/orange gradients (for temperatures above 90°F)
- cold: Cyan/blue gradients (for temperatures below 32°F)

Selection criteria:
1. Temperature extremes (hot/cold) take priority
2. Match the weather condition (sunny, rainy, etc.)
3. Consider time of day (day vs night)
4. Choose themes that create the right mood and atmosphere

Return ONLY the theme name (e.g., "sunny", "rainy", "stormy"), no JSON, no markdown, no extra text.`,
        complexity: 'simple',
        context: weatherData,
        outputFormat: 'text',
      });

      const themeName = result.content.trim() as WeatherThemeName;

      // Validate the theme name
      const validThemes: WeatherThemeName[] = [
        'sunny', 'partlyCloudy', 'cloudy', 'rainy', 'stormy',
        'snowy', 'foggy', 'clear', 'hot', 'cold'
      ];

      if (validThemes.includes(themeName)) {
        return themeName;
      }

      // Fallback to default
      return 'partlyCloudy';
    } catch (error) {
      console.error('Failed to select weather theme:', error);
      return 'partlyCloudy';
    }
  };

  /**
   * AI Task: Generate Weather Scene Image
   * Uses AI to create an optimized prompt, then generates an image using Gemini 3 Pro Image
   */
  const generateWeatherSceneImage = async (weatherData: Record<string, any>): Promise<ImageGenerationResult | null> => {
    if (!agent) {
      console.warn('Agent not initialized, generating image without AI optimization');
      // Fall back to direct generation without AI prompt optimization
      try {
        return await generateWeatherScene({
          location: weatherData.location || 'Unknown Location',
          condition: weatherData.condition || 'clear',
          timeOfDay: weatherData.timeOfDay || 'day',
          temperature: weatherData.temperature || 70,
          isDay: weatherData.isDay !== false,
        });
      } catch (error) {
        console.error('Failed to generate weather scene image:', error);
        return null;
      }
    }

    try {
      // Use AI to create an optimized, creative prompt for the image
      const promptResult = await agent.execute({
        id: `image-prompt-${Date.now()}`,
        name: 'Create Weather Scene Image Prompt',
        description: `You are a professional concept artist and prompt engineer. Create a detailed prompt for generating a beautiful, semi-realistic weather scene with artistic polish.

Weather data:
- Location: ${weatherData.location}
- Condition: ${weatherData.condition}
- Temperature: ${weatherData.temperature}°F
- Time of Day: ${weatherData.timeOfDay} (CRITICAL: This must be accurately reflected in the lighting!)
- Is Daytime: ${weatherData.isDay}

Create a prompt that:
1. Specifies "semi-realistic illustration" or "stylized realism" - think high-end concept art or architectural visualization
2. MOST IMPORTANT: Uses accurate lighting for the specific time of day:
   - sunrise/dawn: warm golden light, long shadows, soft pink/orange sky
   - morning: bright clear light, fresh atmosphere
   - midday: strong overhead light, minimal shadows, bright sky
   - afternoon: warm light, moderate shadows
   - sunset/dusk: golden hour light, dramatic colors, long shadows, pink/purple/orange sky
   - evening: soft fading light, blue hour colors
   - night: dark sky, artificial lights, stars or moon if clear
3. Uses realistic atmospheric perspective and natural details appropriate for the time
4. Features vibrant, enhanced colors that match the time of day - like professional photography with artistic color grading
5. Includes realistic textures and details (clouds, buildings, landscapes) with a polished, refined finish
6. References iconic landmarks or characteristics of ${weatherData.location} in a realistic but slightly enhanced way
7. Creates a cinematic, atmospheric scene that feels real but beautifully composed
8. Uses semi-realistic language (e.g., "photographic quality", "realistic lighting", "atmospheric", "detailed", "polished realism", "enhanced colors", "cinematic")
9. More realistic than illustration, but still polished and refined - think professional travel photography meets concept art
10. NO text, watermarks, or labels in the image
11. Should feel like a premium, sophisticated weather app background

Return ONLY the image generation prompt, no JSON, no markdown, no extra text.`,
        complexity: 'medium',
        context: weatherData,
        outputFormat: 'text',
      });

      const optimizedPrompt = promptResult.content.trim();
      console.log('🎨 AI-generated cartoon image prompt:', optimizedPrompt);

      // Generate the image using the AI-optimized cartoon prompt directly
      const imageResult = await generateImage(optimizedPrompt);

      return imageResult;
    } catch (error) {
      console.error('Failed to generate weather scene image:', error);
      return null;
    }
  };

  return (
    <AgentContext.Provider value={{
      agent,
      uiDecision,
      isDeciding,
      decideUI,
      generateWeatherSummary,
      selectWeatherTheme,
      generateWeatherSceneImage
    }}>
      {children}
    </AgentContext.Provider>
  );
}

export function useAgent() {
  const context = useContext(AgentContext);
  if (context === undefined) {
    throw new Error('useAgent must be used within an AgentProvider');
  }
  return context;
}

