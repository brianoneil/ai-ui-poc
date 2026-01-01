# Node.js Polyfills for AWS SDK in React Native

## Overview

The AWS SDK (used for Cloudflare R2 uploads) requires several Node.js APIs that aren't available in React Native by default. We use a comprehensive polyfill solution to make these APIs available.

## Solution: node-libs-react-native

We use the `node-libs-react-native` package which provides complete Node.js core module polyfills for React Native. This includes:

- `buffer` - Binary data handling
- `stream` - Data streaming
- `crypto` - Cryptographic operations (via crypto-browserify)
- `process` - Process information
- `events` - Event emitter
- `util` - Utility functions
- `assert` - Assertions
- `http/https` - HTTP client
- `url` - URL parsing
- `path` - File path utilities
- And many more...

## Additional Polyfill

### **react-native-get-random-values**
- Provides `crypto.getRandomValues()` 
- **Critical:** Must be imported first before any other imports
- Used by AWS SDK for generating secure random values
- Not provided by node-libs-react-native

## Configuration Files

### `metro.config.js`
Configures Metro bundler to use node-libs-react-native for all Node.js module resolution:
```javascript
const nodeLibs = require('node-libs-react-native');

config.resolver.extraNodeModules = {
  ...nodeLibs,
  crypto: require.resolve('crypto-browserify'),
};
```

This tells Metro to resolve all Node.js core modules (like `stream`, `buffer`, `crypto`, etc.) to their React Native-compatible polyfills.

### `app/_layout.tsx`
Imports polyfills and sets up global Buffer:
```typescript
// MUST BE FIRST - provides crypto.getRandomValues()
import 'react-native-get-random-values';

// Set up global Buffer for AWS SDK (it expects Buffer to be global)
import { Buffer } from 'buffer';
global.Buffer = global.Buffer || Buffer;

// Rest of your app imports...
```

While `node-libs-react-native` handles module resolution, AWS SDK expects `Buffer` to be available globally, so we set it up explicitly.

### `global.d.ts`
TypeScript type declarations for globals:
```typescript
import { Buffer as BufferType } from 'buffer';

declare global {
  var Buffer: typeof BufferType;
}
```

## Why These Are Needed

The AWS SDK v3 is designed for Node.js and browsers. While it aims to be platform-agnostic, it relies on Node.js core modules that React Native doesn't provide:

1. **Buffer**: Binary data manipulation for file uploads
2. **crypto**: Secure operations (UUIDs, signing, hashing)  
3. **process**: Environment and runtime information
4. **stream**: Data streaming for uploads
5. **events**: Event emitter functionality
6. **util**: Utility functions for type checking
7. And many more...

The `node-libs-react-native` package provides React Native-compatible versions of all these modules.

## Important Notes

1. **Import Order Matters**: `react-native-get-random-values` MUST be imported first in `_layout.tsx`
2. **Restart Required**: After installing polyfills or modifying Metro config, restart with:
   ```bash
   npx expo start --clear
   ```
3. **Bundle Size**: Polyfills add ~200-300KB to bundle (minified), but only modules you actually use are included
4. **Performance**: Polyfills are slightly slower than native implementations but sufficient for our upload use case
5. **Automatic**: Once configured, all Node.js modules are automatically resolved by Metro

## Troubleshooting

### Error: "attempted to import the Node standard library module 'stream'"
- Ensure `node-libs-react-native` is installed: `npm install node-libs-react-native`
- Verify `metro.config.js` has the correct configuration
- **Clear cache and restart**: `npx expo start --clear`

### Error: "Property 'Buffer' doesn't exist" or "Property 'crypto' doesn't exist"
- Ensure `node-libs-react-native` is properly configured in Metro
- Ensure `react-native-get-random-values` is imported FIRST in `_layout.tsx`
- Clear Metro cache: `npx expo start --clear`

### Bundling errors with Node.js modules
- Check that ALL Node.js core modules are being resolved through `node-libs-react-native`
- Ensure no direct imports of Node.js modules without going through Metro's resolver
- Try removing `node_modules` and reinstalling: `rm -rf node_modules && npm install`
- Clear Metro cache: `npx expo start --clear`

## Alternative Approaches

If bundle size becomes a concern, consider:

1. **Server-side uploads**: Upload from a backend API instead of the client
2. **Presigned URLs**: Get presigned S3 URLs from your backend, upload directly
3. **Native modules**: Use platform-specific native code for S3 uploads

For our current needs, the polyfill approach is the simplest and most maintainable.

