import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, DeviceEventEmitter } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { COLORS } from '../constants/theme';
import SplashScreen from '../components/SplashScreen';
import OnboardingScreen from '../components/OnboardingScreen';
import PhoneAuthScreen from '../components/PhoneAuthScreen';
import { DatabaseProvider } from '../context/DatabaseContext';
import { useAutoUpdates } from '../hooks/useAutoUpdates';
import { getShopProfile } from '../db';

const HAS_ONBOARDED_KEY = '@glegder_has_onboarded_v1';
const HAS_SEEN_SLIDES_KEY = '@glegder_has_seen_slides_v1';

export default function RootLayout() {
  useAutoUpdates();
  const [showSplash, setShowSplash] = useState(true);
  const [hasOnboarded, setHasOnboarded] = useState<boolean | null>(null);
  const [authStep, setAuthStep] = useState<'SLIDES' | 'PHONE_AUTH'>('SLIDES');
  const [isReturningUser, setIsReturningUser] = useState(false);

  useEffect(() => {
    checkOnboardingStatus();
    const sub = DeviceEventEmitter.addListener('glegder:signout', () => {
      setIsReturningUser(true);
      setAuthStep('PHONE_AUTH');
      setHasOnboarded(false);
    });
    return () => sub.remove();
  }, []);

  const checkOnboardingStatus = async () => {
    try {
      const [value, seenSlides, profile] = await Promise.all([
        AsyncStorage.getItem(HAS_ONBOARDED_KEY),
        AsyncStorage.getItem(HAS_SEEN_SLIDES_KEY),
        getShopProfile(),
      ]);
      if (seenSlides === 'true') {
        setIsReturningUser(true);
        setAuthStep('PHONE_AUTH');
      }
      // Only considered fully onboarded if flag is true AND shop profile exists
      setHasOnboarded(value === 'true' && profile !== null);
    } catch {
      setHasOnboarded(false);
    }
  };

  const handleFinishAuth = async () => {
    try {
      await AsyncStorage.setItem(HAS_ONBOARDED_KEY, 'true');
      setHasOnboarded(true);
    } catch {
      setHasOnboarded(true);
    }
  };

  // 1. Splash Screen
  if (showSplash) {
    return (
      <>
        <StatusBar style="light" />
        <SplashScreen onFinish={() => setShowSplash(false)} />
      </>
    );
  }

  // 2. Loading state check
  if (hasOnboarded === null) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  // 3. Onboarding & Phone Auth Flow
  if (!hasOnboarded) {
    if (authStep === 'SLIDES') {
      return (
        <>
          <StatusBar style="light" />
          <OnboardingScreen
            onComplete={async () => {
              await AsyncStorage.setItem(HAS_SEEN_SLIDES_KEY, 'true').catch(() => {});
              setAuthStep('PHONE_AUTH');
            }}
          />
        </>
      );
    }

    return (
      <>
        <StatusBar style="light" />
        <PhoneAuthScreen
          onSuccess={handleFinishAuth}
          onBack={() => setAuthStep('SLIDES')}
          isReturningUser={isReturningUser}
        />
      </>
    );
  }

  // 4. Main App Tabs Stack
  return (
    <DatabaseProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: COLORS.bgPrimary },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </DatabaseProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
