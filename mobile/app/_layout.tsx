import React, { useEffect } from 'react';
import { View, Text, TextInput } from 'react-native';

// крупный системный шрифт не должен ломать вёрстку: ограничиваем увеличение
(Text as any).defaultProps = { ...((Text as any).defaultProps || {}), maxFontSizeMultiplier: 1.15 };
(TextInput as any).defaultProps = { ...((TextInput as any).defaultProps || {}), maxFontSizeMultiplier: 1.15 };
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, Unbounded_700Bold, Unbounded_800ExtraBold } from '@expo-google-fonts/unbounded';
import { Onest_400Regular, Onest_500Medium, Onest_600SemiBold, Onest_700Bold } from '@expo-google-fonts/onest';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider, useStore } from '../src/store';
import { Toasts } from '../src/ui';

SplashScreen.preventAutoHideAsync().catch(() => { });

function Root() {
  const { ready, theme } = useStore();
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => { }) }, [ready]);
  if (!ready) return <View style={{ flex: 1, backgroundColor: '#131313' }} />;
  const modal = { presentation: 'modal' as const, contentStyle: { backgroundColor: theme.panel } };
  return <View style={{ flex: 1, backgroundColor: theme.bg }}>
    <StatusBar style={theme.dark ? 'light' : 'dark'} />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="login" options={{ contentStyle: { backgroundColor: '#131313' }, animation: 'fade' }} />
      <Stack.Screen name="tx" options={modal} />
      <Stack.Screen name="email" options={modal} />
      <Stack.Screen name="plan" options={modal} />
      <Stack.Screen name="pay" options={modal} />
      <Stack.Screen name="wallet" options={modal} />
      <Stack.Screen name="wallets" />
      <Stack.Screen name="prefs" />
      <Stack.Screen name="auth" options={{ animation: 'fade' }} />
      <Stack.Screen name="choose" options={{ ...modal, gestureEnabled: false }} />
      <Stack.Screen name="cats" />
      <Stack.Screen name="goals" />
      <Stack.Screen name="debts" />
      <Stack.Screen name="reports" />
      <Stack.Screen name="cat" options={modal} />
      <Stack.Screen name="goal" options={modal} />
      <Stack.Screen name="goalmove" options={modal} />
      <Stack.Screen name="debt" options={modal} />
      <Stack.Screen name="debtpay" options={modal} />
    </Stack>
    <Toasts />
  </View>;
}

export default function Layout() {
  const [loaded] = useFonts({ Unbounded_700Bold, Unbounded_800ExtraBold, Onest_400Regular, Onest_500Medium, Onest_600SemiBold, Onest_700Bold });
  if (!loaded) return <View style={{ flex: 1, backgroundColor: '#131313' }} />;
  return <SafeAreaProvider><StoreProvider><Root /></StoreProvider></SafeAreaProvider>;
}
