import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { UpdateStatusBanner } from '../src/components';
import { startUsageTracking } from '../src/features/insights/usageTracker';
import { useAppStore } from '../src/stores/useAppStore';
import { useUpdaterStore } from '../src/stores/useUpdaterStore';
import { Colors } from '../src/theme';

export default function RootLayout() {
  const initialize = useAppStore((s) => s.initialize);
  const initUpdater = useUpdaterStore((s) => s.initUpdater);

  useEffect(() => {
    void initialize();
    initUpdater();
    startUsageTracking();
  }, [initialize, initUpdater]);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.background },
            animation: 'fade',
          }}
        />
        <UpdateStatusBanner />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
