import { Stack } from "expo-router";
import { Platform } from "react-native";

const ios = Platform.OS === "ios";

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: ios ? "slide_from_right" : "fade_from_bottom",
        animationDuration: 280,
      }}
    >
      <Stack.Screen name="index" options={{ animation: "fade" }} />
      <Stack.Screen
        name="arrival-verification"
        options={{ animation: ios ? "slide_from_bottom" : "fade_from_bottom" }}
      />
      <Stack.Screen
        name="outcome-report"
        options={{ animation: ios ? "slide_from_bottom" : "fade_from_bottom" }}
      />
      <Stack.Screen
        name="submitted-report/[id]"
        options={{ animation: ios ? "slide_from_bottom" : "fade_from_bottom" }}
      />
      <Stack.Screen
        name="active-visit"
        options={{ animation: ios ? "slide_from_right" : "fade_from_bottom" }}
      />
    </Stack>
  );
}
