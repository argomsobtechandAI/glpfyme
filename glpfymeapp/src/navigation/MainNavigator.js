import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StyleSheet, View, Platform, TouchableOpacity } from 'react-native';
import { COLORS } from '../theme';
import { 
  Home, 
  Activity, 
  Pill, 
  User,
  Video,
  Plus
} from 'lucide-react-native';

import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Screens
import DashboardScreen from '../screens/main/DashboardScreen';
import TrackingScreen from '../screens/main/TrackingScreen';
import FoodLogScreen from '../screens/main/FoodLogScreen';
import FoodAnalysisReviewScreen from '../screens/main/FoodAnalysisReviewScreen';
import WeightHistoryScreen from '../screens/main/WeightHistoryScreen';
import MealHistoryScreen from '../screens/main/MealHistoryScreen';
import ProfileScreen from '../screens/main/ProfileScreen';
import LabReportComparisonScreen from '../screens/main/LabReportComparisonScreen';
import BloodReportUploadScreen from '../screens/onboarding/BloodReportUploadScreen';
import ConsultationScreen from '../screens/main/ConsultationScreen';
import { useNavigation } from '@react-navigation/native';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Placeholder screens for tabs not yet created
const Placeholder = () => (
  <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' }}>
    <Activity color={COLORS.primary} size={48} />
    <View style={{ height: 20 }} />
    <Home color={COLORS.text} size={20} />
  </View>
);

const TabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
          marginTop: -4,
          marginBottom: Platform.OS === 'ios' ? 0 : 8,
        },
        tabBarIcon: ({ color, size, focused }) => {
          let icon;
          if (route.name === 'Home') icon = <Home color={color} size={focused ? 24 : 20} />;
          if (route.name === 'Tracking') icon = <Activity color={color} size={focused ? 24 : 20} />;
          if (route.name === 'Consult') icon = <Video color={color} size={focused ? 24 : 20} />;
          if (route.name === 'Nutraceuticals') icon = <Pill color={color} size={focused ? 24 : 20} />;
          if (route.name === 'Profile') icon = <User color={color} size={focused ? 24 : 20} />;
          
          return (
            <View style={[styles.iconWrapper, focused && styles.activeIconWrapper]}>
              {icon}
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="Home" component={DashboardScreen} />
      <Tab.Screen name="Tracking" component={TrackingScreen} />
      <Tab.Screen name="Consult" component={ConsultationScreen} />
      <Tab.Screen name="Nutraceuticals" component={Placeholder} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const MainNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={TabNavigator} />
      <Stack.Screen name="FoodLog" component={FoodLogScreen} />
      <Stack.Screen name="FoodAnalysisReview" component={FoodAnalysisReviewScreen} />
      <Stack.Screen name="WeightHistory" component={WeightHistoryScreen} />
      <Stack.Screen name="MealHistory" component={MealHistoryScreen} />
      <Stack.Screen name="LabReportComparison" component={LabReportComparisonScreen} />
      <Stack.Screen name="BloodReportUpload" component={BloodReportUploadScreen} />
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: COLORS.surface,
    height: Platform.OS === 'ios' ? 88 : 68,
    borderTopWidth: 1.5,
    borderTopColor: COLORS.border,
    borderWidth: 0,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
    paddingTop: 8,
  },
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    top: Platform.OS === 'ios' ? 4 : 0,
  },
  activeIconWrapper: {
    // Optional: add a small dot under active icon
  }
});

export default MainNavigator;
