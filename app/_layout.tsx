// IMPORTANT: This must be first - polyfill for crypto.getRandomValues()
import 'react-native-get-random-values';

// Set up global Buffer for AWS SDK (it expects Buffer to be global)
import { Buffer } from 'buffer';
global.Buffer = global.Buffer || Buffer;

import { WeatherProvider } from "@/contexts/WeatherContext";
import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <WeatherProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </WeatherProvider>
  );
}
