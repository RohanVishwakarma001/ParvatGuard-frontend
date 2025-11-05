import React, { useEffect, useState } from "react";
import { Platform } from "react-native";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer } from "@react-navigation/native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PaperProvider } from "react-native-paper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { initializeDatabase } from "./src/config/database";
import { AuthProvider } from "./src/context/AuthContext";
import { AppNavigator } from "./src/navigation/AppNavigator";
import { initializeBackgroundFetch } from "./src/services/offlineQueue";
import logger from "./src/utils/logger";
import { AppLoadingScreen } from "./src/components/AppLoadingScreen";

// Create React Query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

function AppContent() {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function initialize() {
      try {
        logger.info("Starting app initialization...");
        
        // Only initialize native features on iOS and Android, not web
        if (Platform.OS !== "web") {
          // Initialize SQLite database (not available on web)
          logger.info("Initializing database...");
          await Promise.race([
            initializeDatabase(),
            new Promise((_, reject) => 
              setTimeout(() => reject(new Error("Database init timeout")), 10000)
            )
          ]);
          logger.info("Database initialized");

          // Initialize background fetch for offline queue retry (not available on web)
          // Note: This requires background fetch permission
          logger.info("Initializing background fetch...");
          try {
            await Promise.race([
              initializeBackgroundFetch(),
              new Promise((_, reject) => 
                setTimeout(() => reject(new Error("Background fetch timeout")), 5000)
              )
            ]);
            logger.info("Background fetch initialized");
          } catch (bgError: any) {
            logger.warn("Background fetch initialization failed (non-fatal):", bgError.message);
            // Continue anyway - background fetch is optional
          }
        } else {
          logger.info(
            "Running on web - skipping native features (SQLite, Background Fetch)"
          );
        }

        logger.info("App initialization complete");
        setIsReady(true);
      } catch (error: any) {
        logger.error("App initialization error:", error);
        setError(error?.message || "Initialization failed");
        setIsReady(true); // Continue anyway
      }
    }

    initialize();
  }, []);

  if (!isReady) {
    return <AppLoadingScreen error={error} />;
  }

  return (
    <SafeAreaProvider>
      <PaperProvider>
        <StatusBar style="auto" />
        <AppNavigator />
      </PaperProvider>
    </SafeAreaProvider>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <NavigationContainer>
          <AppContent />
        </NavigationContainer>
      </AuthProvider>
    </QueryClientProvider>
  );
}
