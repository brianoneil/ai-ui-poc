# Dynamic Avatar Selection Feature

## Overview

The video generation now features dynamic avatar selection with live previews from your HeyGen account. Users can see and select from all available avatars instead of being limited to hardcoded options.

## Features

### 1. **Dynamic Avatar Fetching**
- Fetches all available avatars from your HeyGen account on component mount
- Uses HeyGen's `/v2/avatars` API endpoint
- Automatically filters by avatar status (only shows 'completed' avatars)

### 2. **Visual Avatar Selection**
- Displays avatar preview images in a scrollable gallery
- Shows avatar names below each preview
- Gender-based filtering (Female/Male avatars)
- Selected avatar highlighted with blue border and checkmark

### 3. **Smart Fallbacks**
- Environment variables still work as fallback defaults
- If API fails, gracefully shows error message
- Falls back to env vars if no avatar is selected

### 4. **Loading States**
- Shows loading spinner while fetching avatars
- Clear error messages if fetch fails
- "Loading avatars..." indicator

## Implementation Details

### New Service Methods

#### `fetchAllAvailableAvatars()`
Fetches all avatars from your HeyGen account:

```typescript
const avatars = await heygenVideoService.fetchAllAvailableAvatars();
// Returns: HeyGenAvatar[]
```

#### `fetchAvatarGroups()`
Fetches available avatar groups:

```typescript
const groups = await heygenVideoService.fetchAvatarGroups();
// Returns: HeyGenAvatarGroup[]
```

#### `fetchAvatarsFromGroup(groupId)`
Fetches avatars from a specific group:

```typescript
const avatars = await heygenVideoService.fetchAvatarsFromGroup('group_id');
// Returns: HeyGenAvatar[]
```

### Data Types

```typescript
interface HeyGenAvatar {
  id: string;                // Avatar ID for video generation
  name: string;              // Display name
  image_url: string;         // Preview image URL
  preview_video_url?: string;// Preview video URL
  gender?: string;           // 'female' or 'male'
  status: string;            // 'completed', 'processing', etc.
  group_id: string;          // Group this avatar belongs to
  default_voice_id?: string; // Default voice for this avatar
}
```

### State Management

The config now includes `avatarId`:

```typescript
interface WeatherVideoConfigState {
  // ... other fields
  avatarId: string | null;  // Selected avatar ID from API
  avatar: AvatarGender;     // Gender filter (woman/man)
}
```

### Video Generation

When creating a video:

```typescript
// If avatarId is set, use it directly
// Otherwise, fall back to env vars based on gender
const videoConfig = {
  avatar: 'woman',
  avatarId: 'abc123xyz',  // Overrides env var
  script: '...',
  // ...
};
```

## UI Components

### Gender Filter Tabs
```
┌─────────────────┬─────────────────┐
│ 👩 Female       │ 👨 Male         │
│   Avatars       │   Avatars       │
└─────────────────┴─────────────────┘
```

### Avatar Gallery
```
┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐
│      │  │  ✓   │  │      │  │      │
│ Img  │  │ Img  │  │ Img  │  │ Img  │
│      │  │      │  │      │  │      │
├──────┤  ├──────┤  ├──────┤  ├──────┤
│ Name │  │ Name │  │ Name │  │ Name │
└──────┘  └──────┘  └──────┘  └──────┘
          (Selected)

[Scrolls horizontally] →
```

## User Flow

1. **Open Video Config**
   - Component mounts
   - Automatically fetches avatars from HeyGen
   - Shows loading spinner

2. **Browse Avatars**
   - Toggle between Female/Male tabs
   - Scroll through available avatars
   - See preview images for each

3. **Select Avatar**
   - Tap on avatar preview card
   - Card highlights with blue border
   - Checkmark appears on selected avatar

4. **Configure Settings**
   - Set tone, focus, avatar name
   - Generate script

5. **Create Video**
   - Video uses selected avatar ID
   - Falls back to env var if none selected

## Environment Variables (Optional)

Still supported as fallback defaults:

```bash
# Optional - used as fallback if no avatar selected
EXPO_PUBLIC_HEYGEN_WEATHER_WOMAN_ID=default_female_avatar_id
EXPO_PUBLIC_HEYGEN_WEATHER_MAN_ID=default_male_avatar_id
```

## Error Handling

### API Not Configured
```
⚠️ HeyGen API not configured
```
Shows warning, avatar selection disabled.

### Failed to Fetch
```
⚠️ Failed to load avatars. Using default selection.
```
Shows error message, falls back to env vars.

### No Avatars Available
If no avatars match gender filter, shows empty state.

## Benefits

### For Users
- ✅ **Visual Selection** - See what avatars look like
- ✅ **More Choices** - Access all avatars in account
- ✅ **Better UX** - No need to know avatar IDs
- ✅ **Preview Images** - Know exactly what you're getting

### For Developers
- ✅ **No Hardcoding** - Avatars loaded dynamically
- ✅ **Flexible** - Works with any HeyGen account
- ✅ **Maintainable** - No manual avatar list updates
- ✅ **Scalable** - Handles any number of avatars

## API Calls

### On Component Mount
```
GET https://api.heygen.com/v2/avatars
```

Returns all available avatars with preview images.

### Response Format
```json
{
  "error": null,
  "data": {
    "avatars": [
      {
        "avatar_id": "abc123",
        "avatar_name": "Professional Woman",
        "gender": "female",
        "preview_image_url": "https://...",
        "preview_video_url": "https://...",
        "premium": false,
        "status": "completed"
      }
    ]
  }
}
```

## Performance

- **Initial Load**: ~1-2 seconds to fetch avatars
- **Caching**: Avatars fetched once per session
- **Images**: Lazy loaded as user scrolls
- **Network**: Only fetches on mount, not on config changes

## Future Enhancements

### Possible Additions
- [ ] Video previews on hover/tap
- [ ] Search/filter avatars by name
- [ ] Favorite avatars
- [ ] Custom avatar upload support
- [ ] Avatar preview modal with more details
- [ ] Cache avatars locally
- [ ] Fetch avatars from specific groups only
- [ ] Sort avatars by recently used

## Troubleshooting

### Avatars Not Loading

**Check:**
1. HeyGen API key is set correctly
2. Network connectivity
3. Console for error messages
4. HeyGen account has avatars

**Fallback:**
- Set environment variables as backup
- App will use defaults if API fails

### Wrong Avatars Showing

**Check:**
1. Avatar gender field matches filter
2. Avatar status is 'completed'
3. Avatar is not premium (if not subscribed)

### Video Generation Fails

**Check:**
1. Selected avatar ID is valid
2. Avatar is available for video generation
3. Avatar is not being moderated

## Code References

- **Service**: `services/heygenVideoService.ts`
- **Component**: `components/generation/WeatherVideoConfig.tsx`
- **Main Screen**: `app/index.tsx`
- **Types**: `services/heygenVideoService.ts` (exports)

## Summary

The dynamic avatar selection feature transforms the video generation experience by:
- Providing visual avatar selection with previews
- Automatically fetching available avatars from your HeyGen account
- Offering a much better UX than environment variable configuration
- Maintaining backward compatibility with env vars as fallback

Users can now see exactly which avatar they're choosing, making the video generation process more intuitive and professional!

