# Video Generation Integration

## Overview

The weather app now supports generating AI-powered weather forecast videos using HeyGen API. This feature creates videos with professional weather forecaster avatars presenting current conditions and forecasts.

## Architecture

### New Files Created

1. **`services/heygenVideoService.ts`** - Core video generation service
   - Script generation using OpenRouter/Claude
   - Video creation with HeyGen API
   - Status polling for video completion

2. **`components/generation/WeatherVideoConfig.tsx`** - Configuration UI component
   - Avatar selection (Weather Woman / Weather Man)
   - Tone options (Professional, Playful, Weather Nerd, Casual)
   - Focus options (Current, Next Hours, Week Ahead, Complete)
   - Script editing capabilities
   - Option to reference other generated assets

### Modified Files

1. **`components/generation/AssetTypeIndicator.tsx`**
   - Added 'video' to AssetType union
   - Added video emoji and label to ASSET_TYPES array

2. **`components/generation/AssetPreview.tsx`**
   - Added video playback support using expo-av
   - Video preview in main view
   - Full-screen video modal with controls
   - Video sharing capabilities

3. **`services/r2UploadService.ts`**
   - Added `uploadVideo()` method
   - Downloads video from HeyGen URL and re-uploads to R2
   - Supports 'video' type in UploadMetadata

4. **`components/generation/index.ts`**
   - Exports WeatherVideoConfig component and types

## Environment Variables

Add these to your `.env` file:

```bash
# Required
EXPO_PUBLIC_HEYGEN_API_KEY=your_heygen_api_key
EXPO_PUBLIC_HEYGEN_WEATHER_WOMAN_ID=avatar_id_for_female_forecaster
EXPO_PUBLIC_HEYGEN_WEATHER_MAN_ID=avatar_id_for_male_forecaster

# Optional - Voice IDs (will use defaults if not provided)
EXPO_PUBLIC_HEYGEN_WEATHER_WOMAN_VOICE_ID=voice_id_for_female_voice
EXPO_PUBLIC_HEYGEN_WEATHER_MAN_VOICE_ID=voice_id_for_male_voice
```

### Quick Setup

**Need to find your avatar and voice IDs?** 

📖 See **[HeyGen Quick Test Guide](./heygen-quick-test.md)** for step-by-step commands to:
- List all available avatars
- List all available voices  
- Test your configuration
- Quick troubleshooting

### Detailed Setup Guides

- **[HeyGen Avatar Setup](./heygen-avatar-setup.md)** - Complete guide to finding and configuring avatars
- **[HeyGen Voice Setup](./heygen-voice-setup.md)** - Complete guide to finding and configuring voices

### Finding Avatar IDs

```bash
curl --request GET \
  --url https://api.heygen.com/v2/avatars \
  --header 'accept: application/json' \
  --header 'x-api-key: YOUR_API_KEY'
```

### Finding Voice IDs

```bash
curl --request GET \
  --url https://api.heygen.com/v2/voices \
  --header 'accept: application/json' \
  --header 'x-api-key: YOUR_API_KEY'
```

**Default Voice IDs**: If you don't provide custom voice IDs, the service uses common HeyGen default voices that work well for most use cases.

## Usage Flow

### 1. Configuration

Users configure the video with:
- **Avatar**: Choose between Weather Woman or Weather Man
- **Avatar Name**: Customize the name (e.g., "Sarah", "Mike", or leave blank for default)
- **Tone**: Select presentation style (Professional, Playful, Weather Nerd, Casual)
- **Focus**: Choose content focus (Current, Next Hours, Week Ahead, Complete)
- **Include Assets**: Optionally reference previously generated weather scenes or infographics

### 2. Script Generation

```typescript
import { heygenVideoService } from '@/services/heygenVideoService';

const weatherData = {
  currentConditions: { /* ... */ },
  forecast: { /* ... */ },
  locationName: 'San Francisco, CA'
};

const config = {
  tone: 'professional',
  focus: 'full-forecast',
  includeWeatherScene: false,
  includeInfographic: false
};

// Generate script
const script = await heygenVideoService.generateScript(weatherData, config);
```

The script is automatically generated based on:
- Current weather conditions
- 7-day forecast data
- Selected avatar (Weather Woman or Weather Man)
- Custom avatar name (if provided) or default based on avatar selection
- Selected tone and focus
- Location name

**Important**: All scripts start with the phrase "Hello, I am [Avatar Name] and this is my weather." followed by a brief pause before continuing with the weather information. The avatar name can be customized or will default to "Weather Woman" or "Weather Man".

### 3. Script Editing (Optional)

Users can edit the generated script before creating the video:
- Click "Edit" button
- Modify the script text
- Save or cancel changes
- Reset to regenerate script

### 4. Video Creation

```typescript
const videoConfig = {
  ...config,
  script: editedScript,
  avatar: 'woman',
  locationName: 'San Francisco, CA'
};

// Create video
const result = await heygenVideoService.createVideo(videoConfig);

// Poll for completion (returns when video is ready)
const completedVideo = await heygenVideoService.pollVideoCompletion(result.videoId);

console.log('Video URL:', completedVideo.videoUrl);
```

**Video Structure**: The service creates a single-scene video with the avatar speaking the full script. This is the standard approach for short talking-head videos (15-30 seconds). HeyGen's `video_inputs` array can contain multiple scenes for more complex videos with different segments, but for weather forecasts, a single continuous scene is appropriate.

### 5. Upload to R2

```typescript
import { r2UploadService } from '@/services/r2UploadService';

const uploadResult = await r2UploadService.uploadVideo(
  completedVideo.videoUrl,
  {
    type: 'video',
    location: 'San Francisco',
    timestamp: new Date().toISOString(),
    tone: 'professional',
    focus: 'full-forecast'
  }
);

console.log('R2 URL:', uploadResult.url);
```

## Component Integration

### In your main generation screen:

```typescript
import { 
  AssetTypeIndicator, 
  AssetType, 
  WeatherVideoConfig,
  WeatherVideoConfigState 
} from '@/components/generation';

const [currentAssetType, setCurrentAssetType] = useState<AssetType>('video');
const [videoConfig, setVideoConfig] = useState<WeatherVideoConfigState>({
  tone: 'professional',
  focus: 'full-forecast',
  avatar: 'woman',
  includeWeatherScene: false,
  includeInfographic: false,
  script: null,
  scriptIsEdited: false
});

// Show asset type selector
<AssetTypeIndicator 
  currentType={currentAssetType} 
  onTypeChange={setCurrentAssetType} 
/>

// Show video configuration when video type is selected
{currentAssetType === 'video' && (
  <WeatherVideoConfig
    config={videoConfig}
    onConfigChange={(updates) => setVideoConfig({ ...videoConfig, ...updates })}
    generatedAssets={{
      hasWeatherScene: !!sceneImageData,
      hasInfographic: !!infographicImageData
    }}
  />
)}

// Show preview
<AssetPreview
  assetType={currentAssetType}
  videoUrl={videoUrl}
  isLoading={isGenerating}
  locationName={location.name}
/>
```

## Video Generation Workflow

### Step-by-Step Process:

1. **User configures video settings** (avatar, tone, focus)
2. **Generate Script button clicked**
   - Calls `heygenVideoService.generateScript()`
   - Script appears in UI for review/editing
3. **User reviews/edits script** (optional)
4. **Generate Video button clicked**
   - Calls `heygenVideoService.createVideo()`
   - Returns videoId and status 'processing'
5. **Poll for completion**
   - Calls `heygenVideoService.pollVideoCompletion()`
   - Polls every 5 seconds (configurable)
   - Returns when status is 'completed'
6. **Display video in preview**
   - Shows video player with controls
   - Allows full-screen viewing
   - Enables sharing
7. **Upload to R2** (optional but recommended)
   - Calls `r2UploadService.uploadVideo()`
   - Stores video in your R2 bucket

## HeyGen API Details

### Script Generation
- Uses OpenRouter with Claude 3.5 Sonnet
- Generates 15-30 second scripts (40-80 words)
- Always starts with: "Hello, I am [Avatar Name] and this is my weather." with a pause after
- Natural, conversational speech patterns with appropriate pacing
- Context-aware based on tone, focus, and avatar selection

### Video Creation
- Endpoint: `POST https://api.heygen.com/v2/video/generate`
- Uses avatar IDs from environment variables
- Supports text-to-speech with default avatar voices
- Returns video ID for status checking

### Status Polling
- Endpoint: `GET https://api.heygen.com/v2/video_status.get`
- Statuses: 'pending', 'processing', 'completed', 'failed'
- Typical generation time: 1-3 minutes
- Default polling: 60 attempts × 5 seconds = 5 minutes max

## Configuration Options

### Tone Descriptions

| Tone | Description | Use Case |
|------|-------------|----------|
| Professional | Authoritative meteorologist | TV broadcast style |
| Playful | Fun and enthusiastic | Social media content |
| Weather Nerd | Technical and passionate | Weather enthusiasts |
| Casual | Friendly neighbor vibe | Informal updates |

### Focus Options

| Focus | Description | Content |
|-------|-------------|---------|
| Current | Right now conditions | Temperature, conditions, wind |
| Next Hours | What's coming up | Short-term changes |
| Week Ahead | Full week overview | 7-day trends |
| Complete | Comprehensive forecast | Current + full week |

### Avatar Options

- **Weather Woman**: Professional female forecaster (default name: "Weather Woman")
- **Weather Man**: Professional male forecaster (default name: "Weather Man")

Each avatar has unique voice and presentation style.

**Custom Names**: Users can provide a custom name for the avatar (e.g., "Sarah", "Mike", "Storm Tracker Pro"). If no custom name is provided, the default names are used.

## Error Handling

The service includes comprehensive error handling:

```typescript
try {
  const script = await heygenVideoService.generateScript(weatherData, config);
} catch (error) {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'HEYGEN_NOT_CONFIGURED':
        // Show configuration error
        break;
      case 'SCRIPT_GENERATION_FAILED':
        // Show script generation error
        break;
      case 'VIDEO_CREATION_FAILED':
        // Show video creation error
        break;
      case 'VIDEO_TIMEOUT':
        // Video took too long to generate
        break;
    }
  }
}
```

## Best Practices

1. **Script Review**: Always allow users to review and edit scripts before video generation
2. **Asset References**: Enable include options only when other assets exist
3. **Progress Indication**: Show clear status during polling (can take 1-3 minutes)
4. **Error Recovery**: Provide retry options for failed generations
5. **R2 Upload**: Upload videos to R2 for long-term storage and faster delivery
6. **Caching**: Consider caching scripts and videos to avoid regeneration

## Performance Considerations

- **Script Generation**: ~2-5 seconds
- **Video Creation Request**: ~1-2 seconds
- **Video Processing**: ~1-3 minutes
- **R2 Upload**: ~5-15 seconds (depending on video size)

Total time: approximately 1.5-4 minutes per video

## Limitations

1. **Video Length**: 15-30 seconds (configurable in script generation)
2. **Avatar Selection**: Limited to configured avatars
3. **Language**: Currently English only
4. **Cost**: HeyGen API charges per video generation
5. **Rate Limits**: Subject to HeyGen API rate limits

## Future Enhancements

- [ ] Multiple language support
- [ ] Custom avatar upload
- [ ] Background scene selection
- [ ] Custom branding overlays
- [ ] Batch video generation
- [ ] Video template system
- [ ] Analytics integration

## Testing

To test the integration:

1. Ensure environment variables are set
2. Select 'Video Forecast' asset type
3. Choose avatar, tone, and focus
4. Click "Generate Script"
5. Review and optionally edit script
6. Click "Generate Video"
7. Wait for completion (progress indicator should show)
8. Preview video in full screen
9. Test sharing functionality

## Troubleshooting

### Script Generation Fails
- Check OpenRouter API key
- Verify weather data is valid
- Check network connectivity

### Video Creation Fails
- Verify HeyGen API key
- Check avatar IDs are correct
- Ensure script is not empty
- Check HeyGen API status

### Video Never Completes
- Check HeyGen service status
- Increase polling timeout
- Verify video ID is correct

### Upload to R2 Fails
- Verify R2 credentials
- Check bucket permissions
- Ensure video URL is accessible

## Support

For issues with:
- **HeyGen API**: https://docs.heygen.com
- **OpenRouter**: https://openrouter.ai/docs
- **Expo AV**: https://docs.expo.dev/versions/latest/sdk/av/

## License

This integration follows the main application license.

