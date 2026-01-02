# HeyGen Voice Setup Guide

## Overview

The video generation feature requires both avatar IDs and voice IDs. This guide will help you set up the correct voice IDs for your weather forecaster avatars.

## Required Environment Variables

```bash
# Required - These must be set
EXPO_PUBLIC_HEYGEN_API_KEY=your_api_key_here
EXPO_PUBLIC_HEYGEN_WEATHER_WOMAN_ID=your_female_avatar_id
EXPO_PUBLIC_HEYGEN_WEATHER_MAN_ID=your_male_avatar_id

# Optional - Voice IDs (uses defaults if not provided)
EXPO_PUBLIC_HEYGEN_WEATHER_WOMAN_VOICE_ID=your_female_voice_id
EXPO_PUBLIC_HEYGEN_WEATHER_MAN_VOICE_ID=your_male_voice_id
```

## How to Find Voice IDs

### Method 1: API Call

Use the HeyGen API to get a list of all available voices:

```bash
curl --request GET \
  --url https://api.heygen.com/v2/voices \
  --header 'accept: application/json' \
  --header 'x-api-key: YOUR_HEYGEN_API_KEY'
```

### Method 2: HeyGen Dashboard

1. Log in to your HeyGen account at https://app.heygen.com
2. Navigate to the Voices section
3. Browse available voices and note their IDs
4. Listen to preview audio to select appropriate voices

## Voice Selection Tips

### For Weather Woman Avatar
- Look for **female** voices
- Choose **English** language
- Consider voices that support **pauses** (for natural delivery)
- Preview audio to match your brand tone

### For Weather Man Avatar
- Look for **male** voices
- Choose **English** language
- Consider voices that support **pauses** (for natural delivery)
- Preview audio to match your brand tone

## Voice Response Format

The API returns voices in this format:

```json
{
  "error": null,
  "data": {
    "voices": [
      {
        "voice_id": "1bd001e7e50f421d891986aad5158bc8",
        "language": "English",
        "gender": "female",
        "name": "Standard Female",
        "preview_audio": "https://cdn.heygen.com/audio/preview.mp3",
        "support_pause": true,
        "emotion_support": false,
        "support_interactive_avatar": true,
        "support_locale": false
      }
    ]
  }
}
```

## Default Voice IDs

If you don't provide custom voice IDs, the application will use these defaults:

- **Default Female Voice**: `1bd001e7e50f421d891986aad5158bc8`
- **Default Male Voice**: `2d5b0e6cf36f44c7b86f8e89d3b3c25e`

These are common HeyGen voices that work well for general use cases.

## Recommended Voice Features

For weather forecasting videos, look for voices with these features:

1. **support_pause: true** - Allows natural pauses in speech
2. **language: "English"** - For English weather reports
3. **Clear pronunciation** - Listen to preview audio
4. **Professional tone** - Matches weather forecasting style

## Testing Your Voice Selection

After setting up voice IDs:

1. Generate a test script
2. Create a short video
3. Listen to the voice quality and pacing
4. Adjust voice IDs if needed

## Troubleshooting

### Error: "voice_id is invalid: Field required"
- **Cause**: Voice ID is not set or invalid
- **Solution**: Set voice IDs in environment variables or let defaults be used

### Error: "Invalid voice_id"
- **Cause**: The voice ID doesn't exist or is not accessible
- **Solution**: Verify the voice ID by calling the `/v2/voices` endpoint

### Voice doesn't match avatar
- **Cause**: Using wrong gender voice for avatar
- **Solution**: Ensure female avatars use female voices and vice versa

## Advanced: Custom Voice API Integration

You can also programmatically fetch and cache available voices in your application:

```typescript
import { heygenVideoService } from '@/services/heygenVideoService';

// In your app initialization
const voices = await fetch('https://api.heygen.com/v2/voices', {
  headers: {
    'accept': 'application/json',
    'x-api-key': process.env.EXPO_PUBLIC_HEYGEN_API_KEY
  }
});

const voiceData = await voices.json();
console.log('Available voices:', voiceData.data.voices);
```

## Support

For more information about HeyGen voices:
- HeyGen API Documentation: https://docs.heygen.com
- Voice API Reference: https://docs.heygen.com/reference/list-voices-v2
- HeyGen Support: https://help.heygen.com

