import { WeatherProvider } from "@/contexts/WeatherContext";
import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <WeatherProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </WeatherProvider>
  );
}
