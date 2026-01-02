# HeyGen Avatar Setup Guide

## Overview

To generate weather forecast videos, you need to configure valid HeyGen avatar IDs. This guide will help you find and set up the correct avatar IDs for your application.

## Required Environment Variables

```bash
EXPO_PUBLIC_HEYGEN_API_KEY=your_api_key_here
EXPO_PUBLIC_HEYGEN_WEATHER_WOMAN_ID=your_female_avatar_id
EXPO_PUBLIC_HEYGEN_WEATHER_MAN_ID=your_male_avatar_id
```

## How to Find Avatar IDs

### Method 1: API Call - List Available Avatars

Use the HeyGen API to get a list of all avatars available in your account:

```bash
curl --request GET \
  --url https://api.heygen.com/v2/avatars \
  --header 'accept: application/json' \
  --header 'x-api-key: YOUR_HEYGEN_API_KEY'
```

**Response Format:**
```json
{
  "error": null,
  "data": {
    "avatars": [
      {
        "avatar_id": "abc123...",
        "avatar_name": "Professional Woman",
        "gender": "female",
        "preview_image_url": "https://...",
        "preview_video_url": "https://..."
      }
    ]
  }
}
```

### Method 2: HeyGen Dashboard

1. Log in to https://app.heygen.com
2. Navigate to **Avatars** section
3. Browse your available avatars
4. Click on an avatar to see its details and ID
5. Note down the `avatar_id` for each avatar you want to use

### Method 3: Public/Demo Avatars

HeyGen provides some public avatars you can use for testing:

**Common Public Avatar IDs** (these may work if available in your account):
- Female avatars often start with names like "Lina", "Monica", "Anna"
- Male avatars often start with names like "Josh", "Tyler", "Eric"

**Example Public Avatar ID:**
- `Lina_Dress_Sitting_Side_public` (Female presenter)
- `Tyler_Front_Sitting_public` (Male presenter)

> **Note**: Public avatar availability varies by HeyGen account tier. Check your account for available avatars.

## Finding Gender-Specific Avatars

When selecting avatars, look for:

### For Weather Woman:
- `"gender": "female"` in the API response
- Professional appearance
- Clear, camera-facing pose
- Appropriate attire for weather presentation

### For Weather Man:
- `"gender": "male"` in the API response
- Professional appearance
- Clear, camera-facing pose
- Appropriate attire for weather presentation

## Complete Setup Example

```bash
# In your .env file:

# Your HeyGen API Key (required)
EXPO_PUBLIC_HEYGEN_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxx

# Female Avatar (choose one from your account)
EXPO_PUBLIC_HEYGEN_WEATHER_WOMAN_ID=Lina_Dress_Sitting_Side_public

# Male Avatar (choose one from your account)
EXPO_PUBLIC_HEYGEN_WEATHER_MAN_ID=Tyler_Front_Sitting_public

# Optional: Voice IDs (uses defaults if not set)
EXPO_PUBLIC_HEYGEN_WEATHER_WOMAN_VOICE_ID=1bd001e7e50f421d891986aad5158bc8
EXPO_PUBLIC_HEYGEN_WEATHER_MAN_VOICE_ID=2d5b0e6cf36f44c7b86f8e89d3b3c25e
```

## Verifying Avatar IDs

To verify an avatar ID works, you can test it with a simple API call:

```bash
curl --request POST \
  --url https://api.heygen.com/v2/video/generate \
  --header 'accept: application/json' \
  --header 'content-type: application/json' \
  --header 'x-api-key: YOUR_API_KEY' \
  --data '{
    "title": "Test Video",
    "video_inputs": [{
      "character": {
        "type": "avatar",
        "avatar_id": "YOUR_AVATAR_ID",
        "avatar_style": "normal"
      },
      "voice": {
        "type": "text",
        "input_text": "This is a test.",
        "voice_id": "1bd001e7e50f421d891986aad5158bc8"
      }
    }]
  }'
```

If the avatar ID is valid, you'll get a successful response with a `video_id`.

## Troubleshooting

### Error: "Avatar not found or no longer available"

**Cause**: The avatar ID in your environment variables is:
- Incorrect or misspelled
- Not available in your HeyGen account
- A premium avatar not accessible in your plan
- Deleted or deprecated

**Solutions**:
1. List all avatars available in your account using the API
2. Verify you're using the correct `avatar_id` (not the display name)
3. Check your HeyGen account tier and avatar access
4. Try using a different avatar from your available list

### Error: "Avatar ID is empty"

**Cause**: Environment variables not set correctly

**Solution**: 
- Check your `.env` file exists
- Verify variable names match exactly (case-sensitive)
- Restart your development server after changing `.env`

### Avatar looks wrong or doesn't match

**Cause**: Using wrong avatar ID or gender

**Solution**:
- Preview avatars in HeyGen dashboard before using
- Ensure female/male avatars match your intended gender
- Check `preview_video_url` from the API response

## Avatar Selection Best Practices

1. **Professional Appearance**: Choose avatars that look professional and trustworthy
2. **Clear Face**: Select avatars with clear, front-facing poses
3. **Appropriate Setting**: Consider background and attire
4. **Voice Match**: Pair avatars with appropriate voice IDs
5. **Test First**: Generate a test video before using in production

## Avatar API Reference

### List All Avatars

```bash
GET https://api.heygen.com/v2/avatars
```

**Response includes**:
- `avatar_id` - Unique identifier (use this in your env vars)
- `avatar_name` - Display name
- `gender` - "male" or "female"
- `preview_image_url` - Static preview image
- `preview_video_url` - Video preview of avatar

### Using Avatars in Videos

Avatars are specified in the video generation request:

```json
{
  "character": {
    "type": "avatar",
    "avatar_id": "your_avatar_id_here",
    "avatar_style": "normal"
  }
}
```

## Need Help?

1. **HeyGen Documentation**: https://docs.heygen.com/reference/list-avatars-v2
2. **HeyGen Support**: https://help.heygen.com
3. **Check Avatar Access**: Log in to https://app.heygen.com/avatars

## Quick Start Checklist

- [ ] Get HeyGen API key from your account
- [ ] List available avatars using API or dashboard
- [ ] Choose one female avatar, note its ID
- [ ] Choose one male avatar, note its ID
- [ ] Add IDs to `.env` file
- [ ] Restart development server
- [ ] Test video generation

