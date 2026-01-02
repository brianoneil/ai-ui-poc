# HeyGen Video Structure Guide

## Overview

HeyGen videos are composed of **scenes**. This document explains how scenes work and when to use single vs. multiple scenes.

## Video Structure

### Basic Structure

```json
{
  "title": "Video Title",
  "video_inputs": [
    // Array of scenes - each item is one scene
    {
      "character": { "avatar_id": "...", "avatar_style": "normal" },
      "voice": { "type": "text", "input_text": "...", "voice_id": "..." }
    }
  ]
}
```

### What is a Scene?

A **scene** is a single continuous segment with:
- One avatar
- One voice/script segment  
- One background (optional)
- Consistent camera position

## Single Scene vs. Multiple Scenes

### Single Scene (Our Current Implementation)

**Use for:**
- ✅ Short videos (15-60 seconds)
- ✅ Single avatar talking continuously
- ✅ One topic/message
- ✅ Simple talking head videos
- ✅ Weather forecasts

**Example:**
```json
{
  "title": "Weather Forecast",
  "video_inputs": [
    {
      "character": {
        "type": "avatar",
        "avatar_id": "Lina_Dress_Sitting_Side_public",
        "avatar_style": "normal"
      },
      "voice": {
        "type": "text",
        "input_text": "Hello, I am Weather Woman and this is my weather. Currently in San Francisco, it's sunny and 72 degrees with clear skies expected through the weekend.",
        "voice_id": "1bd001e7e50f421d891986aad5158bc8"
      }
    }
  ]
}
```

**Advantages:**
- Simpler to implement
- Faster generation
- More natural for short messages
- No scene transitions to manage

### Multiple Scenes

**Use for:**
- Longer videos (multiple minutes)
- Different topics/segments
- Multiple avatars
- Different backgrounds
- Camera angle changes
- Chapter-based content

**Example:**
```json
{
  "title": "Weekly Weather Update",
  "video_inputs": [
    {
      // Scene 1: Introduction
      "character": { "avatar_id": "avatar_1", "avatar_style": "normal" },
      "voice": { 
        "type": "text",
        "input_text": "Hello, I am Weather Woman. Let's look at this week's forecast.",
        "voice_id": "voice_1"
      }
    },
    {
      // Scene 2: Current conditions
      "character": { "avatar_id": "avatar_1", "avatar_style": "closeup" },
      "voice": {
        "type": "text", 
        "input_text": "Currently, we're seeing sunny skies with 72 degrees.",
        "voice_id": "voice_1"
      },
      "background": {
        "type": "image",
        "url": "https://example.com/sunny-background.jpg"
      }
    },
    {
      // Scene 3: Week ahead
      "character": { "avatar_id": "avatar_1", "avatar_style": "normal" },
      "voice": {
        "type": "text",
        "input_text": "Looking ahead to next week, expect temperatures in the mid-70s.",
        "voice_id": "voice_1"
      }
    }
  ]
}
```

**Advantages:**
- Visual variety with backgrounds
- Different camera angles/styles
- Can emphasize different segments
- Better for longer content

## Weather Forecast Best Practices

### Our Current Approach ✅

For 15-30 second weather forecasts:

```typescript
// Single scene with complete script
video_inputs: [
  {
    character: { avatar_id, avatar_style: 'normal' },
    voice: { 
      type: 'text',
      input_text: COMPLETE_SCRIPT,  // All 40-80 words
      voice_id
    }
  }
]
```

**Why this works:**
- Natural continuous delivery
- No awkward scene breaks
- Faster video generation
- Simpler user experience
- Appropriate for short forecasts

### When to Consider Multiple Scenes

Consider breaking into scenes if:
- Video is longer than 60 seconds
- Want to show different weather images/backgrounds
- Need to emphasize different forecast segments
- Want closeup for current conditions, wide shot for week ahead

**Example multi-scene structure:**
```typescript
// Scene 1: Introduction with intro phrase
// Scene 2: Current conditions with sunny background
// Scene 3: Week ahead with weekly forecast graphic
```

## Scene Limitations

- **Maximum scenes**: Up to 50 per video (HeyGen limit)
- **Minimum scenes**: At least 1 required
- **Scene length**: No strict limit, but 30-60 seconds per scene recommended
- **Total video**: Combined length of all scenes

## Implementation Notes

### Current Service

Our `heygenVideoService.ts` creates single-scene videos:

```typescript
video_inputs: [
  {
    character: { type: 'avatar', avatar_id, avatar_style: 'normal' },
    voice: { type: 'text', input_text: config.script, voice_id }
  }
]
```

This is **correct and appropriate** for our weather forecast use case.

### Future Enhancement (Optional)

If you want to support multi-scene videos in the future, you could:

1. **Break script into segments**:
   - Introduction (with greeting)
   - Current conditions
   - Week ahead

2. **Generate multiple scenes**:
   ```typescript
   video_inputs: [
     { character: {...}, voice: { input_text: introScript, ...} },
     { character: {...}, voice: { input_text: currentScript, ...} },
     { character: {...}, voice: { input_text: weekScript, ...} }
   ]
   ```

3. **Add backgrounds** (optional):
   - Sunny background for current
   - Weekly chart for forecast

## Technical Details

### API Endpoint
```
POST https://api.heygen.com/v2/video/generate
```

### Request Structure
```json
{
  "title": "string",
  "video_inputs": [  // Array of scenes
    {
      "character": {
        "type": "avatar",
        "avatar_id": "string",
        "avatar_style": "normal" | "closeup"
      },
      "voice": {
        "type": "text",
        "input_text": "string",  // Script for THIS scene
        "voice_id": "string"
      },
      "background": {  // Optional
        "type": "image" | "video",
        "url": "string"
      }
    }
  ],
  "dimension": {  // Optional
    "width": 1280,
    "height": 720
  }
}
```

## Summary

✅ **Our current single-scene implementation is correct**
- Appropriate for 15-30 second weather forecasts
- Simple, efficient, and effective
- Follows HeyGen best practices for short videos

📝 **Multiple scenes are available but not needed** 
- Useful for longer, more complex videos
- Adds complexity without clear benefit for weather forecasts
- Can be implemented in the future if requirements change

## References

- HeyGen API Docs: https://docs.heygen.com/reference/create-an-avatar-video-v2
- Video Generation: https://docs.heygen.com/docs/create-video
- Our Implementation: `services/heygenVideoService.ts`

