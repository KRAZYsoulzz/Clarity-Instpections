/**
 * Navigation setup — React Navigation 7 with custom transitions
 */

import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import React from "react";

import { useAuthStore } from "../stores/useAuthStore";
import { colors } from "../theme";

// Screen imports (lazy load for perf)
import HomeScreen from "../screens/HomeScreen";
import InspectionScreen from "../screens/InspectionScreen";
import LoginScreen from "../screens/LoginScreen";
import ReviewScreen from "../screens/ReviewScreen";
import SettingsScreen from "../screens/SettingsScreen";

export type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  Inspection: { jobId: string };
  Review: { jobId: string };
  Settings: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function Navigation() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.black },
          animation: "fade_from_bottom",
          animationDuration: 250,
        }}
      >
        {!isAuthenticated ? (
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ animation: "fade" }}
          />
        ) : (
          <>
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen
              name="Inspection"
              component={InspectionScreen}
              options={{ gestureEnabled: false }}
            />
            <Stack.Screen name="Review" component={ReviewScreen} />
            <Stack.Screen
              name="Settings"
              component={SettingsScreen}
              options={{ animation: "slide_from_right" }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
