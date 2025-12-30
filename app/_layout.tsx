import { AgentProvider } from "@/contexts/AgentContext";
import { WeatherProvider } from "@/contexts/WeatherContext";
import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <AgentProvider>
      <WeatherProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </WeatherProvider>
    </AgentProvider>
  );
}
