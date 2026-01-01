/**
 * Global type declarations for Node.js polyfills
 * These are provided by node-libs-react-native
 */

import { Buffer as BufferType } from 'buffer';

declare global {
  var Buffer: typeof BufferType;
}

export {};

