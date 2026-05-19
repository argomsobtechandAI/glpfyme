import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Screens
import ProfileSetupScreen from '../screens/onboarding/ProfileSetupScreen';
import BloodReportUploadScreen from '../screens/onboarding/BloodReportUploadScreen';
import EligibilityCheckScreen from '../screens/onboarding/EligibilityCheckScreen';

const Stack = createNativeStackNavigator();

const OnboardingNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
      <Stack.Screen name="BloodReportUpload" component={BloodReportUploadScreen} />
      <Stack.Screen name="EligibilityCheck" component={EligibilityCheckScreen} />
    </Stack.Navigator>
  );
};

export default OnboardingNavigator;
