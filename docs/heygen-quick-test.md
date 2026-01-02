# HeyGen Quick Test Guide

## Quick Commands to Get Started

### 1. List All Available Avatars

Run this command to see all avatars available in your HeyGen account:

```bash
curl --request GET \
  --url https://api.heygen.com/v2/avatars \
  --header 'accept: application/json' \
  --header 'x-api-key: YOUR_HEYGEN_API_KEY' | json_pp
```

**Look for**:
- `avatar_id` - This is what you need for your `.env` file
- `avatar_name` - To identify the avatar
- `gender` - Choose "female" for Weather Woman, "male" for Weather Man
- `preview_video_url` - Click to see how the avatar looks

### 2. List All Available Voices

```bash
curl --request GET \
  --url https://api.heygen.com/v2/voices \
  --header 'accept: application/json' \
  --header 'x-api-key: YOUR_HEYGEN_API_KEY' | json_pp
```

**Look for**:
- `voice_id` - This is what you need for voice configuration
- `name` - Voice name
- `gender` - Should match your avatar
- `preview_audio` - Click to hear the voice

### 3. Test Avatar + Voice Combination

Once you have an `avatar_id` and `voice_id`, test them:

```bash
curl --request POST \
  --url https://api.heygen.com/v2/video/generate \
  --header 'accept: application/json' \
  --header 'content-type: application/json' \
  --header 'x-api-key: YOUR_HEYGEN_API_KEY' \
  --data '{
    "title": "Test Weather Video",
    "video_inputs": [{
      "character": {
        "type": "avatar",
        "avatar_id": "YOUR_AVATAR_ID",
        "avatar_style": "normal"
      },
      "voice": {
        "type": "text",
        "input_text": "Hello, I am Weather Woman and this is my weather. Today we have sunny skies with a high of 75 degrees.",
        "voice_id": "YOUR_VOICE_ID"
      }
    }]
  }'
```

If successful, you'll get a response like:
```json
{
  "error": null,
  "data": {
    "video_id": "abc123..."
  }
}
```

### 4. Check Video Status

Use the `video_id` from step 3:

```bash
curl --request GET \
  --url "https://api.heygen.com/v2/video_status.get?video_id=YOUR_VIDEO_ID" \
  --header 'accept: application/json' \
  --header 'x-api-key: YOUR_HEYGEN_API_KEY'
```

Wait until `status` is `"completed"`, then you'll get a `video_url`.

## Common Public Avatars

These avatar IDs often work if they're available in your account:

### Female Avatars
```
Lina_Dress_Sitting_Side_public
Monica_Dress_Sitting_Side_public
Anna_Dress_Sitting_Side_public
```

### Male Avatars
```
Tyler_Front_Sitting_public
Josh_Front_Sitting_public
Eric_Front_Sitting_public
```

## Your Environment Variables Template

After finding your avatar and voice IDs, update your `.env`:

```bash
# HeyGen Configuration
EXPO_PUBLIC_HEYGEN_API_KEY=sk-xxxxxxxxxxxxxxxx

# Female Avatar
EXPO_PUBLIC_HEYGEN_WEATHER_WOMAN_ID=Lina_Dress_Sitting_Side_public
EXPO_PUBLIC_HEYGEN_WEATHER_WOMAN_VOICE_ID=1bd001e7e50f421d891986aad5158bc8

# Male Avatar
EXPO_PUBLIC_HEYGEN_WEATHER_MAN_ID=Tyler_Front_Sitting_public
EXPO_PUBLIC_HEYGEN_WEATHER_MAN_VOICE_ID=2d5b0e6cf36f44c7b86f8e89d3b3c25e
```

## Troubleshooting Avatar Errors

### Error: "Avatar not found"
1. Run the "List All Available Avatars" command above
2. Copy an exact `avatar_id` from the response
3. Update your `.env` file
4. Restart your development server

### Error: "voice_id is invalid"
1. Run the "List All Available Voices" command above
2. Copy an exact `voice_id` from the response
3. Make sure gender matches (female voice for female avatar)
4. Update your `.env` file
5. Restart your development server

### Can't access certain avatars
- Some avatars are premium and require specific HeyGen plans
- Check your account tier at https://app.heygen.com
- Try "public" avatars or those marked as non-premium

## Quick Validation Checklist

Before running the app:
- [ ] Have valid HeyGen API key
- [ ] Listed available avatars
- [ ] Chose one female and one male avatar
- [ ] Noted their exact `avatar_id` values
- [ ] Listed available voices
- [ ] Chose matching gender voices
- [ ] Noted their exact `voice_id` values
- [ ] Updated `.env` file with all IDs
- [ ] Restarted development server
- [ ] Tested with a simple video generation

## Need More Help?

- Full avatar setup: See `heygen-avatar-setup.md`
- Full voice setup: See `heygen-voice-setup.md`
- Integration guide: See `video-generation-integration.md`
- HeyGen Docs: https://docs.heygen.com

