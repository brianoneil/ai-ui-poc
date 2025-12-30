# AI-Driven UI System

## Overview

This application implements an AI-driven UI system that dynamically selects the optimal layout and components based on context. The system uses the `agent-decision-tree` library with OpenRouter to make intelligent UI decisions.

## Architecture

### Components

#### Weather Display Components
Located in `components/weather/`:

1. **WeatherCardCompact** - Minimal information, small size
   - Best for: Quick glance, widget-style display
   - Shows: Location, temperature, icon, condition

2. **WeatherCardStandard** - Balanced information display
   - Best for: Main weather display, general use
   - Shows: Location, temperature, condition, feels-like, humidity, wind, UV

3. **WeatherCardDetailed** - Comprehensive information
   - Best for: Full weather details, main screen focus
   - Shows: All weather data including pressure, visibility, cloud cover, precipitation

4. **WeatherMinimal** - Ultra-compact display
   - Best for: Status bar, notification, minimal UI
   - Shows: Icon, temperature, location name only

#### Forecast Display Components
Located in `components/weather/`:

1. **ForecastHorizontal** - Horizontal scrolling forecast
   - Best for: Quick overview, space-efficient, mobile devices
   - Layout: Horizontal scroll with day cards

2. **ForecastVertical** - Vertical list forecast
   - Best for: Detailed daily view, scrollable content
   - Layout: Vertical list with full day information

3. **ForecastCards** - Card-based forecast grid
   - Best for: Visual emphasis, tablet/wide screens
   - Layout: 2-column grid with detailed cards

### Layouts

**WeatherScreenLayout** (`components/layouts/WeatherScreenLayout.tsx`)

Supports 4 layout types:
- **single-column**: Vertical stack (mobile-first)
- **two-column**: Side-by-side layout (tablets/landscape)
- **grid**: Grid-based layout (large screens)
- **compact**: Minimal spacing (small screens)

### AI Decision System

#### OpenRouter Provider
**File**: `providers/OpenRouterProvider.ts`

Custom provider implementing the `AIProvider` interface from `agent-decision-tree`. Connects to OpenRouter API to access various AI models.

#### Agent Context
**File**: `contexts/AgentContext.tsx`

Manages AI-driven UI decisions:
- Initializes AgentDecisionTree with OpenRouter
- Provides `decideUI()` function to request UI decisions
- Maintains current UI decision state
- Falls back to default UI if agent fails

**Configuration**:
```typescript
routing: {
  simple: 'openai/gpt-4o-mini',    // Fast, cheap decisions
  medium: 'openai/gpt-4o',          // Standard decisions
  complex: 'openai/gpt-4o',         // Complex analysis
  thinking: 'openai/o1-preview',    // Deep reasoning
  decide: 'openai/gpt-4o-mini'      // Auto-classification
}
```

## How It Works

### 1. Context Collection
When weather data loads, the app collects context:
```typescript
{
  weather: {
    temperature: 72,
    condition: "Partly cloudy",
    isDay: true,
    humidity: 65,
    windSpeed: 10
  },
  time: {
    hour: 14,
    period: "afternoon"
  },
  screen: {
    width: 390,
    height: 844,
    orientation: "portrait"
  },
  forecast: {
    days: 7
  }
}
```

### 2. AI Decision
The agent analyzes context and returns:
```typescript
{
  layoutType: "single-column",
  weatherComponentType: "standard",
  weatherComponentSize: "medium",
  forecastComponentType: "vertical",
  forecastComponentSize: "medium"
}
```

### 3. Dynamic Rendering
The UI renders using the AI's decision:
- Selects appropriate weather component
- Selects appropriate forecast component
- Applies chosen layout
- Renders with optimal sizing

## Decision Factors

The AI considers:
- **Weather conditions**: Severe weather → compact/minimal for urgency
- **Time of day**: Morning → detailed, Evening → compact
- **Screen size**: Mobile → single-column, Tablet → two-column/grid
- **Orientation**: Portrait → vertical, Landscape → horizontal
- **User context**: Any additional preferences or patterns

## Environment Setup

Required environment variables in `.env`:
```
EXPO_PUBLIC_WEATHER_API_KEY=your_weather_api_key
EXPO_PUBLIC_OPENAI_API_KEY=your_openrouter_api_key
```

## Usage Example

```typescript
import { useAgent } from '@/hooks/useAgent';
import { useWeather } from '@/hooks/useWeather';

function MyScreen() {
  const { currentWeather, forecast } = useWeather();
  const { uiDecision, isDeciding, decideUI } = useAgent();

  useEffect(() => {
    if (currentWeather && forecast) {
      decideUI({
        weather: { /* context */ },
        time: { /* context */ },
        screen: { /* context */ }
      });
    }
  }, [currentWeather, forecast]);

  // Render based on uiDecision
}
```

## Benefits

1. **Adaptive UX**: UI adapts to context automatically
2. **Intelligent Defaults**: AI learns optimal patterns
3. **Extensible**: Easy to add new components/layouts
4. **Context-Aware**: Considers multiple factors
5. **Fallback Safe**: Defaults to standard UI if AI fails

## Future Enhancements

- Memory integration for user preferences
- Auto-learning from user interactions
- A/B testing different UI decisions
- More component variations
- Custom decision rules
- Offline fallback strategies

