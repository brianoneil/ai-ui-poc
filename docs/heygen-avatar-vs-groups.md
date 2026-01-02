# HeyGen: Avatar Groups vs. Avatars

## Important: Different Endpoints for Different Purposes

### ❌ Avatar Groups (What You're Looking At)

**Endpoint**: `GET https://api.heygen.com/v2/avatar_group.list`

**Purpose**: Lists **groups** of avatars (folders/collections)
- These are organizational containers
- Group IDs are **NOT** used for video generation
- Used for organizing your avatars in the HeyGen dashboard

**Response Example**:
```json
{
  "data": {
    "avatar_groups": [
      {
        "id": "group_abc123",  // ❌ This is a GROUP ID, not an avatar ID
        "name": "My Avatar Group"
      }
    ]
  }
}
```

### ✅ Avatars (What You Need)

**Endpoint**: `GET https://api.heygen.com/v2/avatars`

**Purpose**: Lists individual **avatars** you can use
- These are the actual avatars
- Avatar IDs from here **ARE** used for video generation
- Each avatar can speak and be used in videos

**Response Example**:
```json
{
  "data": {
    "avatars": [
      {
        "avatar_id": "Lina_Dress_Sitting_Side_public",  // ✅ Use this for videos
        "avatar_name": "Lina",
        "gender": "female",
        "preview_image_url": "...",
        "preview_video_url": "..."
      }
    ]
  }
}
```

## The Correct Commands

### Step 1: List All Avatars (Not Groups!)

```bash
curl --request GET \
  --url https://api.heygen.com/v2/avatars \
  --header 'accept: application/json' \
  --header 'x-api-key: YOUR_HEYGEN_API_KEY'
```

### Step 2: Find Avatar IDs in Response

Look for the `avatar_id` field in the response:

```json
{
  "error": null,
  "data": {
    "avatars": [
      {
        "avatar_id": "Angela_Christmas_public",  // ← Use this
        "avatar_name": "Angela",
        "gender": "female",
        "preview_image_url": "https://...",
        "preview_video_url": "https://..."
      },
      {
        "avatar_id": "Tyler_Front_Sitting_public",  // ← Or this
        "avatar_name": "Tyler", 
        "gender": "male",
        "preview_image_url": "https://...",
        "preview_video_url": "https://..."
      }
    ],
    "talking_photos": [...]
  }
}
```

### Step 3: Use the `avatar_id` in Your .env

```bash
# Use the avatar_id values from step 2
EXPO_PUBLIC_HEYGEN_WEATHER_WOMAN_ID=Angela_Christmas_public
EXPO_PUBLIC_HEYGEN_WEATHER_MAN_ID=Tyler_Front_Sitting_public
```

## Common Mistakes

### ❌ Wrong: Using Group IDs
```bash
# This won't work - it's a group ID
EXPO_PUBLIC_HEYGEN_WEATHER_WOMAN_ID=default_avatar_group_123
```

### ❌ Wrong: Using Display Names
```bash
# This won't work - need the ID, not the name
EXPO_PUBLIC_HEYGEN_WEATHER_WOMAN_ID=Lina
```

### ✅ Correct: Using Avatar IDs
```bash
# This works - it's the actual avatar_id
EXPO_PUBLIC_HEYGEN_WEATHER_WOMAN_ID=Lina_Dress_Sitting_Side_public
```

## API Comparison

| Endpoint | Purpose | Returns | Use For |
|----------|---------|---------|---------|
| `/v2/avatar_group.list` | List groups | Group IDs | Organization only |
| `/v2/avatars` | List avatars | Avatar IDs | **Video generation** ✅ |

## Why This Happens

HeyGen organizes avatars into groups (like folders):
- **Groups** = Folders/collections (for organization)
- **Avatars** = The actual avatar characters (for videos)

You need the **avatar IDs**, not the group IDs!

## Quick Fix

1. Run the correct command:
```bash
curl --request GET \
  --url https://api.heygen.com/v2/avatars \
  --header 'accept: application/json' \
  --header 'x-api-key: YOUR_API_KEY' | json_pp
```

2. Look for avatars with:
   - `"gender": "female"` - for Weather Woman
   - `"gender": "male"` - for Weather Man

3. Copy the **`avatar_id`** values (not the group IDs!)

4. Update your `.env` file

5. Restart your development server

## Still Not Working?

If you're still getting "avatar not found" errors:

1. Make sure you're using `/v2/avatars` not `/v2/avatar_group.list`
2. Copy the **exact** `avatar_id` string (including underscores)
3. Check your HeyGen account tier - some avatars are premium only
4. Try a "public" avatar (ones ending in `_public`)

## Testing an Avatar ID

Test if an avatar ID works:

```bash
curl --request POST \
  --url https://api.heygen.com/v2/video/generate \
  --header 'accept: application/json' \
  --header 'content-type: application/json' \
  --header 'x-api-key: YOUR_API_KEY' \
  --data '{
    "title": "Test",
    "video_inputs": [{
      "character": {
        "type": "avatar",
        "avatar_id": "YOUR_AVATAR_ID_HERE",
        "avatar_style": "normal"
      },
      "voice": {
        "type": "text",
        "input_text": "Test",
        "voice_id": "1bd001e7e50f421d891986aad5158bc8"
      }
    }]
  }'
```

If you get a `video_id` back, the avatar ID is valid! ✅

