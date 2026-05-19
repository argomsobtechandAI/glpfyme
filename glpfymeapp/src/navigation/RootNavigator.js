import React, { useEffect, useState } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector, useDispatch } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setHasSeenIntro, setAuth } from '../store/slices/authSlice';
import { setEligibility } from '../store/slices/userSlice';

// Stacks
import AuthNavigator from './AuthNavigator';
import OnboardingNavigator from './OnboardingNavigator';
import MainNavigator from './MainNavigator';
import SplashScreen from '../screens/intro/SplashScreen';
import IntroScreen from '../screens/intro/IntroScreen';

const Stack = createNativeStackNavigator();

const RootNavigator = () => {
  const { isAuthenticated, user, hasSeenIntro } = useSelector((state) => state.auth);
  const { eligibility } = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const [isAppReady, setIsAppReady] = useState(false);

  useEffect(() => {
    const bootstrapApp = async () => {
      try {
        const seen = await AsyncStorage.getItem('@has_seen_intro');
        if (seen === 'true') {
          dispatch(setHasSeenIntro(true));
        }

        const storedToken = await AsyncStorage.getItem('@auth_token');
        const storedUser = await AsyncStorage.getItem('@auth_user');
        const storedEligibility = await AsyncStorage.getItem('@user_eligibility');

        if (storedToken && storedUser) {
          dispatch(setAuth({
            user: JSON.parse(storedUser),
            token: storedToken
          }));

          if (storedEligibility) {
            dispatch(setEligibility(JSON.parse(storedEligibility)));
          }
        }
      } catch (e) {
        console.log('Error bootstrapping application state', e);
      } finally {
        setTimeout(() => {
          setIsAppReady(true);
        }, 3000);
      }
    };
    bootstrapApp();
  }, [dispatch]);

  const showOnboarding = !user?.onboarding_completed;

  if (!isAppReady) {
    return <SplashScreen />;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!hasSeenIntro ? (
        <Stack.Screen name="Intro" component={IntroScreen} />
      ) : !isAuthenticated ? (
        <Stack.Screen name="Auth" component={AuthNavigator} />
      ) : showOnboarding ? (
        <Stack.Screen name="Onboarding" component={OnboardingNavigator} />
      ) : (
        <Stack.Screen name="Main" component={MainNavigator} />
      )}
    </Stack.Navigator>
  );
};

export default RootNavigator;
