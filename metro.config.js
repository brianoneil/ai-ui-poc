// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const nodeLibs = require('node-libs-react-native');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Add comprehensive Node.js polyfills for AWS SDK
// node-libs-react-native provides all necessary Node.js core modules
config.resolver.extraNodeModules = {
  ...nodeLibs,
  // Override with specific versions if needed
  crypto: require.resolve('crypto-browserify'),
};

module.exports = config;

