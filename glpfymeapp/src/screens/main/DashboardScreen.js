import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Modal,
  Animated,
  Platform,
  AppState,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING } from '../../theme';
import { stepSensorService } from '../../services/StepSensorService';
import { sleepSensorService } from '../../services/SleepSensorService';
import {
  Activity,
  Flame,
  Droplets,
  Clock,
  ChevronRight,
  ChevronLeft,
  TrendingUp,
  Brain,
  AlertCircle,
  Menu,
  LogOut,
  User as UserIcon,
  Upload,
  Video,
  Heart,
  Plus,
  Info,
  Scale,
  Settings,
  Camera,
  Play,
  Sparkles,
  BookOpen,
  Dumbbell,
  Leaf,
  Sun,
  Shield,
  Zap,
  Layers
} from 'lucide-react-native';
import { useSelector, useDispatch } from 'react-redux';
import { setDailySummary } from '../../store/slices/userSlice';
import { logout } from '../../store/slices/authSlice';
import axios from 'axios';
import { API_URL } from '../../constants/config';
import { userService } from '../../api/userService';
import { LineChart } from 'react-native-chart-kit';

const { width } = Dimensions.get('window');

const getMicroDetails = (name) => {
  const key = name.toLowerCase().replace('_', '');

  if (key.includes('fiber')) {
    return { icon: Leaf, color: '#10B981', label: 'Fiber', unit: 'g' };
  }
  if (key.includes('vitamind') || key.includes('vitd')) {
    return { icon: Sun, color: '#F59E0B', label: 'Vitamin D', unit: 'mcg' };
  }
  if (key.includes('vitaminc') || key.includes('vitc') || key.includes('vitamin_c')) {
    return { icon: Sparkles, color: '#EC4899', label: 'Vitamin C', unit: 'mg' };
  }
  if (key.includes('calcium')) {
    return { icon: Shield, color: '#3B82F6', label: 'Calcium', unit: 'mg' };
  }
  if (key.includes('iron')) {
    return { icon: Zap, color: '#EF4444', label: 'Iron', unit: 'mg' };
  }
  if (key.includes('potassium')) {
    return { icon: Activity, color: '#8B5CF6', label: 'Potassium', unit: 'mg' };
  }
  if (key.includes('magnesium')) {
    return { icon: Brain, color: '#8B5CF6', label: 'Magnesium', unit: 'mg' };
  }
  if (key.includes('zinc')) {
    return { icon: Plus, color: '#06B6D4', label: 'Zinc', unit: 'mg' };
  }

  return { icon: BookOpen, color: '#E11D48', label: name.charAt(0).toUpperCase() + name.slice(1), unit: 'mg' };
};

const DailyMealCard = ({ dateStr, dayData, navigation }) => {
  const totalImages = dayData.meals.length;
  const firstMeal = dayData.meals[0];

  const formatDisplayDate = (dStr) => {
    const today = new Date().toLocaleDateString('en-CA');
    const yesterday = new Date(Date.now() - 86400000).toLocaleDateString('en-CA');

    if (dStr === today) return 'Today';
    if (dStr === yesterday) return 'Yesterday';

    const d = new Date(dStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      style={styles.feedPhotoCard}
      onPress={() => navigation.navigate('MealHistory')}
    >
      {firstMeal && firstMeal.image_url ? (
        <Image source={{ uri: firstMeal.image_url }} style={styles.feedPhoto} />
      ) : (
        <View style={styles.feedPhotoPlaceholder}>
          <Layers size={22} color={COLORS.textMuted} />
        </View>
      )}

      {/* Pagination Indicator Dots */}
      {totalImages > 1 && (
        <View style={styles.indicatorContainer}>
          {dayData.meals.map((_, index) => (
            <View
              key={index}
              style={[
                styles.indicatorDot,
                index === 0 && styles.indicatorDotActive
              ]}
            />
          ))}
        </View>
      )}

      {/* Date & Calories Overlay */}
      <View style={styles.feedPhotoOverlay}>
        <Text style={styles.feedPhotoMealText} numberOfLines={1}>
          {formatDisplayDate(dateStr)}
        </Text>
        <Text style={styles.feedPhotoCalText}>
          {dayData.totalCalories} kcal
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const DashboardScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const { user, token } = useSelector((state) => state.auth);
  const { dailySummary, profile } = useSelector((state) => state.user);
  const [loading, setLoading] = useState(true);
  const [healthScore, setHealthScore] = useState(82);
  const [weightLogs, setWeightLogs] = useState([]);
  const [vitalsHistory, setVitalsHistory] = useState([]);
  const [todayMeals, setTodayMeals] = useState([]);

  // Drawer state
  const [menuVisible, setMenuVisible] = useState(false);
  const slideAnim = useRef(new Animated.Value(-width * 0.75)).current;

  // Chart Portal state
  const [activeChartTab, setActiveChartTab] = useState('weight');

  // Video Library states
  const [activeVideo, setActiveVideo] = useState(null);
  const [videoPlaying, setVideoPlaying] = useState(false);

  const videos = [
    {
      id: 'v1',
      title: 'Autophagy & Metabolic Agility',
      duration: '5:42 mins',
      category: 'Biochemistry',
      color: '#3B82F6',
      desc: 'Understand how dynamic fasting cycles stimulate autophagy, reduce cellular stress, and build high insulin sensitivity.',
    },
    {
      id: 'v2',
      title: 'Managing Glucose Curves',
      duration: '4:15 mins',
      category: 'Nutrition',
      color: '#10B981',
      desc: 'Simple, clinical nutritional sequencing hacks to flatten your glucose spikes after heavy carbohydrate meals.',
    },
    {
      id: 'v3',
      title: 'Aerobic Zones & Mitochondria',
      duration: '6:30 mins',
      category: 'Fitness',
      color: '#8B5CF6',
      desc: 'Why exercising in Zone 2 heart rate maximizes mitochondrial density, cardiovascular efficiency, and lipid oxidation.',
    },
  ];

  useEffect(() => {
    fetchDashboardData();

    const unsubscribe = navigation.addListener('focus', () => {
      fetchDashboardData();
    });

    // Listen to AppState transitions to sync steps instantly when minimized
    const appStateSubscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        stepSensorService.forceSync();
      }
    });

    return () => {
      unsubscribe();
      appStateSubscription.remove();
      stepSensorService.stopTracking();
    };
  }, [navigation]);

  const fetchDashboardData = async () => {
    try {
      const localTodayDate = new Date();
      const year = localTodayDate.getFullYear();
      const month = String(localTodayDate.getMonth() + 1).padStart(2, '0');
      const day = String(localTodayDate.getDate()).padStart(2, '0');
      const todayDateStr = `${year}-${month}-${day}`;

      // Fetch both Nutrition, Vitals, weight logs, history, and today's actual food logs in parallel
      const [nutritionRes, vitalsRes, weightRes, historyRes, todayMealsRes] = await Promise.all([
        axios.get(`${API_URL}/food-logs/summary/today`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API_URL}/vitals/summary/today`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        userService.getWeightLogs(token).catch(() => ({ success: false, data: [] })),
        axios.get(`${API_URL}/vitals/history`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: { success: false, data: [] } })),
        axios.get(`${API_URL}/food-logs`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: { success: false, data: [] } }))
      ]);

      if (nutritionRes.data.success && vitalsRes.data.success) {
        const payload = {
          ...nutritionRes.data.data,
          ...vitalsRes.data.data
        };
        dispatch(setDailySummary(payload));

        // Start physical step sensor tracking using server step accumulation baseline
        const initialSteps = vitalsRes.data.data.steps || 0;
        stepSensorService.startTracking(dispatch, token, initialSteps);

        // Start smart sleep sensor tracking
        sleepSensorService.startTracking(dispatch, token);
      }

      if (weightRes.success && weightRes.data) {
        setWeightLogs(weightRes.data);
      }

      if (historyRes.data?.success && historyRes.data?.data) {
        setVitalsHistory(historyRes.data.data);
      }

      if (todayMealsRes.data?.success && todayMealsRes.data?.data) {
        setTodayMeals(todayMealsRes.data.data);
      } else {
        setTodayMeals([]);
      }
    } catch (error) {
      console.log('Error fetching dashboard summary:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleMenu = (visible) => {
    if (visible) {
      setMenuVisible(true);
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        friction: 8,
        tension: 40,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: -width * 0.75,
        duration: 250,
        useNativeDriver: true,
      }).start(() => setMenuVisible(false));
    }
  };

  const handleLogout = () => {
    toggleMenu(false);
    dispatch(logout());
  };

  const getChartData = () => {
    const today = new Date();
    const formatLabel = (daysAgo) => {
      const d = new Date();
      d.setDate(today.getDate() - daysAgo);
      return `${d.getDate()}/${d.getMonth() + 1}`;
    };

    // 7-day labels
    const defaultLabels = [6, 5, 4, 3, 2, 1, 0].map(formatLabel);

    // If we have real aggregated history from backend, use it!
    if (vitalsHistory && vitalsHistory.length > 0) {
      const labels = vitalsHistory.map(day => {
        const d = new Date(day.date);
        return `${d.getDate()}/${d.getMonth() + 1}`;
      });

      switch (activeChartTab) {
        case 'weight':
          return {
            labels,
            data: vitalsHistory.map(day => Number(day.weight || 0)),
            suffix: ' kg',
            color: '#EF4444'
          };
        case 'calories':
          return {
            labels,
            data: vitalsHistory.map(day => Number(day.calories || 0)),
            suffix: ' kcal',
            color: '#F59E0B'
          };
        case 'steps':
          return {
            labels,
            data: vitalsHistory.map(day => Number(day.steps || 0)),
            suffix: ' steps',
            color: '#10B981'
          };
        case 'water':
          return {
            labels,
            data: vitalsHistory.map(day => Number(day.water || 0)),
            suffix: ' L',
            color: '#3B82F6'
          };
        case 'sleep':
          return {
            labels,
            data: vitalsHistory.map(day => Number(day.sleep || 0)),
            suffix: ' hrs',
            color: '#8B5CF6'
          };
        case 'healthIndex':
          return {
            labels,
            data: vitalsHistory.map(day => {
              // Dynamic real health index score based on actual daily vitals
              const score = Math.round(Math.min(100, Math.max(50,
                (day.steps / 150) + (day.water * 10) + (day.sleep * 4)
              )));
              return score;
            }),
            suffix: ' pts',
            color: '#EF4444'
          };
        default:
          break;
      }
    }

    // Fallback/Loading state with only real dailySummary data for today, 0 for other days
    switch (activeChartTab) {
      case 'weight':
        if (weightLogs && weightLogs.length > 0) {
          return {
            labels: weightLogs.slice(-7).map(log => {
              const d = new Date(log.logged_at);
              return `${d.getDate()}/${d.getMonth() + 1}`;
            }),
            data: weightLogs.slice(-7).map(log => parseFloat(log.weight_kg || log.weight || 0)),
            suffix: ' kg',
            color: '#EF4444'
          };
        }
        return {
          labels: defaultLabels,
          data: [0, 0, 0, 0, 0, 0, dailySummary.weight || 0],
          suffix: ' kg',
          color: '#EF4444'
        };
      case 'calories':
        return {
          labels: defaultLabels,
          data: [0, 0, 0, 0, 0, 0, dailySummary.calories || 0],
          suffix: ' kcal',
          color: '#F59E0B'
        };
      case 'steps':
        return {
          labels: defaultLabels,
          data: [0, 0, 0, 0, 0, 0, dailySummary.steps || 0],
          suffix: ' steps',
          color: '#10B981'
        };
      case 'water':
        return {
          labels: defaultLabels,
          data: [0, 0, 0, 0, 0, 0, dailySummary.water || 0],
          suffix: ' L',
          color: '#3B82F6'
        };
      case 'sleep':
        return {
          labels: defaultLabels,
          data: [0, 0, 0, 0, 0, 0, dailySummary.sleep || 0],
          suffix: ' hrs',
          color: '#8B5CF6'
        };
      case 'healthIndex':
        return {
          labels: defaultLabels,
          data: [0, 0, 0, 0, 0, 0, healthScore || 0],
          suffix: ' pts',
          color: '#EF4444'
        };
      default:
        return {
          labels: defaultLabels,
          data: [0, 0, 0, 0, 0, 0, 0],
          suffix: '',
          color: COLORS.primary
        };
    }
  };

  const ProgressCard = ({ icon: Icon, label, value, target, color, unit }) => {
    const percentage = target > 0 ? Math.round((value / target) * 100) : 0;
    const remaining = Math.max(0, target - value);
    const isExceeded = value > target;
    const exceededBy = value - target;

    return (
      <View style={styles.progressCard}>
        <View style={[styles.iconContainer, { backgroundColor: `${color}15` }]}>
          <Icon color={color} size={20} />
        </View>
        <View style={styles.progressInfo}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>{label}</Text>
            <Text style={styles.progressValue}>{value}{unit} / {target}{unit}</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${Math.min(100, (value / target) * 100)}%`,
                  backgroundColor: color
                }
              ]}
            />
          </View>
          <View style={styles.progressSubInfo}>
            <Text style={styles.progressPctText}>{percentage}% achieved</Text>
            <Text style={styles.progressRemainingText}>
              {isExceeded
                ? `${exceededBy}${unit} over target`
                : `${remaining}${unit} remaining`
              }
            </Text>
          </View>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const activeChart = getChartData();
  const chartDataValues = activeChart.data || [];

  // Count actual logged data points (greater than 0)
  const nonZeroPoints = chartDataValues.filter(val => val > 0).length;
  const hasHistory = nonZeroPoints >= 1;

  // Determine if the trend values are identical (flat line)
  const activeNonZeroValues = chartDataValues.filter(val => val > 0);
  const minVal = activeNonZeroValues.length > 0 ? Math.min(...activeNonZeroValues) : 0;
  const maxVal = activeNonZeroValues.length > 0 ? Math.max(...activeNonZeroValues) : 0;
  const isFlat = minVal === maxVal;

  // Build the dataset configuration with dynamic bounds
  const chartDatasets = [{
    data: chartDataValues,
    color: (opacity = 1) => `rgba(225, 29, 72, ${opacity})`,
    strokeWidth: 3
  }];

  // Construct the dummy invisible dataset to force Y-axis range scaling
  if (chartDataValues.length > 0 && hasHistory) {
    // Determine bounds
    let boundsMin = isFlat ? Math.max(0, minVal - 5) : Math.max(0, minVal - 5);
    let boundsMax = isFlat ? maxVal + 5 : maxVal + 5;

    if (chartDataValues.includes(0)) {
      boundsMin = 0;
    }

    // For sleep: let's scale between 0 and 12
    if (activeChartTab === 'sleep') {
      boundsMin = 0;
      boundsMax = 12;
    }
    // For water: let's scale between 0 and 4 liters
    else if (activeChartTab === 'water') {
      boundsMin = 0;
      boundsMax = 4;
    }
    // For healthIndex: scale between 0 and 100
    else if (activeChartTab === 'healthIndex') {
      boundsMin = 0;
      boundsMax = 100;
    }

    // Create an invisible dataset with matching length to control bounds perfectly
    const dummyData = Array(chartDataValues.length).fill((boundsMin + boundsMax) / 2);
    if (dummyData.length > 0) {
      dummyData[0] = boundsMin;
      dummyData[dummyData.length - 1] = boundsMax;
    }

    chartDatasets.push({
      data: dummyData,
      withDots: false,
      color: () => 'rgba(0, 0, 0, 0)', // Transparent
      strokeWidth: 0,
    });
  }

  const renderEmptyState = () => {
    let title = "";
    let desc = "";
    let btnText = "";
    let targetScreen = "";

    switch (activeChartTab) {
      case 'weight':
        title = "Unlock Weight Trends";
        desc = "Log your weight to trace your metabolic progress and unlock dynamic weight trends.";
        btnText = "Log Weight Today";
        targetScreen = "Tracking";
        break;
      case 'calories':
        title = "Unlock Calorie Trends";
        desc = "Scan and log your meals using the AI food analyzer to trace your daily calorie and macronutrient trends.";
        btnText = "Log Meal / AI Scan";
        targetScreen = "FoodLog";
        break;
      case 'steps':
        title = "Track Activity Trends";
        desc = "Walk with your phone to automatically accumulate steps. Your 7-day physical activity trend will build dynamically.";
        btnText = "Sync Activity";
        targetScreen = "Tracking";
        break;
      case 'water':
        title = "Hydration Tracking";
        desc = "Log your daily water intake. Consistent tracking unlocks clean hydration maps and target analytics.";
        btnText = "Log Water Intake";
        targetScreen = "Tracking";
        break;
      case 'sleep':
        title = "Sleep Pattern Analysis";
        desc = "Log your sleep hours and quality to view sleep cycles and recovery metrics.";
        btnText = "Log Sleep Today";
        targetScreen = "Tracking";
        break;
      case 'healthIndex':
        title = "Calculate Health Index";
        desc = "Log multiple vitals (steps, water, sleep) to dynamically generate your daily metabolic Health Index score trends.";
        btnText = "Log Daily Vitals";
        targetScreen = "Tracking";
        break;
      default:
        break;
    }

    return (
      <View style={styles.emptyStateContainer}>
        <TrendingUp color={COLORS.primary} size={36} style={{ marginBottom: 12 }} />
        <Text style={styles.emptyStateTitle}>{title}</Text>
        <Text style={styles.emptyStateDesc}>{desc}</Text>
        {btnText ? (
          <TouchableOpacity
            style={styles.emptyStateBtn}
            onPress={() => navigation.navigate(targetScreen)}
          >
            <Text style={styles.emptyStateBtnText}>{btnText}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  const getGroupedMeals = () => {
    const groups = {};
    todayMeals.forEach((meal) => {
      if (!meal.logged_at) return;
      const datePart = meal.logged_at.split('T')[0];
      if (!groups[datePart]) {
        groups[datePart] = {
          meals: [],
          totalCalories: 0
        };
      }
      groups[datePart].meals.push(meal);
      groups[datePart].totalCalories += Number(meal.total_calories) || 0;
    });
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
  };

  const groupedMeals = getGroupedMeals();

  return (
    <SafeAreaView style={styles.container}>
      {/* Drawer Hamburger Sidebar Modal */}
      <Modal
        visible={menuVisible}
        transparent={true}
        animationType="none"
        onRequestClose={() => toggleMenu(false)}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => toggleMenu(false)}
          />
          <Animated.View style={[styles.modalSidebar, { transform: [{ translateX: slideAnim }] }]}>
            <View style={styles.drawerHeader}>
              <View style={styles.drawerHeaderHorizontal}>
                <View style={styles.drawerUserIcon}>
                  <Text style={styles.drawerUserInitials}>
                    {user?.full_name?.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'W'}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.drawerUserName} numberOfLines={1}>{user?.full_name || 'Warrior'}</Text>
                  <Text style={styles.drawerUserEmail} numberOfLines={1}>{user?.email || 'warrior@glpfyme.com'}</Text>
                </View>
              </View>
            </View>

            <ScrollView style={styles.drawerItems} showsVerticalScrollIndicator={false}>
              <TouchableOpacity
                style={[styles.drawerItem, styles.drawerItemActive]}
                onPress={() => { toggleMenu(false); }}
              >
                <View style={[styles.drawerIconBox, styles.drawerIconBoxActive]}>
                  <Activity color={COLORS.primary} size={18} />
                </View>
                <Text style={[styles.drawerItemText, styles.drawerItemTextActive]}>Dashboard</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.drawerItem}
                onPress={() => { toggleMenu(false); navigation.navigate('MainTabs', { screen: 'Consult' }); }}
              >
                <View style={styles.drawerIconBox}>
                  <Video color={COLORS.textMuted} size={18} />
                </View>
                <Text style={styles.drawerItemText}>Specialist Consult</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.drawerItem}
                onPress={() => { toggleMenu(false); navigation.navigate('BloodReportUpload'); }}
              >
                <View style={styles.drawerIconBox}>
                  <Upload color={COLORS.textMuted} size={18} />
                </View>
                <Text style={styles.drawerItemText}>AI Lab Scan</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.drawerItem}
                onPress={() => { toggleMenu(false); navigation.navigate('LabReportComparison'); }}
              >
                <View style={styles.drawerIconBox}>
                  <TrendingUp color={COLORS.textMuted} size={18} />
                </View>
                <Text style={styles.drawerItemText}>Biomarker Compare</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.drawerItem}
                onPress={() => { toggleMenu(false); navigation.navigate('MainTabs', { screen: 'Profile' }); }}
              >
                <View style={styles.drawerIconBox}>
                  <UserIcon color={COLORS.textMuted} size={18} />
                </View>
                <Text style={styles.drawerItemText}>My Profile</Text>
              </TouchableOpacity>
            </ScrollView>

            <TouchableOpacity style={styles.drawerFooter} onPress={handleLogout}>
              <LogOut color="#EF4444" size={22} />
              <Text style={styles.drawerLogoutText}>Sign Out</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Customized Header with Hamburger menu */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => toggleMenu(true)} style={styles.menuIconButton}>
            <Menu color={COLORS.text} size={24} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: SPACING.md }}>
            <Text style={styles.greeting}>Good morning,</Text>
            <Text style={styles.userName}>{user?.full_name?.split(' ')[0] || 'Warrior'}</Text>
          </View>
          <TouchableOpacity style={styles.healthScoreCircle} onPress={() => navigation.navigate('LabReportComparison')}>
            <Text style={styles.healthScoreValue}>{healthScore}</Text>
            <Text style={styles.healthScoreLabel}>Health Index</Text>
          </TouchableOpacity>
        </View>

        {/* 90% Peeking Horizontal Action Banners Carousel */}
        <View style={styles.carouselContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            pagingEnabled={false}
            snapToInterval={width * 0.88 + 12}
            decelerationRate="fast"
            contentContainerStyle={styles.carouselScroll}
          >
            {/* Banner 1: Log Meal */}
            <TouchableOpacity
              style={[styles.bannerCard, { backgroundColor: '#FF6B4A' }]}
              onPress={() => navigation.navigate('FoodLog')}
            >
              <View style={styles.bannerContent}>
                <View style={styles.bannerIconBox}>
                  <Plus color="#fff" size={24} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bannerTitle}>Log Meal & Macros</Text>
                  <Text style={styles.bannerSubtitle}>Snap your plate for instant AI nutrient analysis</Text>
                </View>
              </View>
            </TouchableOpacity>

            {/* Banner 2: Blood Report Scan */}
            <TouchableOpacity
              style={[styles.bannerCard, { backgroundColor: '#10B981' }]}
              onPress={() => navigation.navigate('BloodReportUpload')}
            >
              <View style={styles.bannerContent}>
                <View style={styles.bannerIconBox}>
                  <Upload color="#fff" size={24} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bannerTitle}>AI Blood Scan</Text>
                  <Text style={styles.bannerSubtitle}>Upload lab reports to trace 18 metabolic biomarkers</Text>
                </View>
              </View>
            </TouchableOpacity>

            {/* Banner 3: Historical Compare */}
            <TouchableOpacity
              style={[styles.bannerCard, { backgroundColor: '#3B82F6' }]}
              onPress={() => navigation.navigate('LabReportComparison')}
            >
              <View style={styles.bannerContent}>
                <View style={styles.bannerIconBox}>
                  <TrendingUp color="#fff" size={24} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bannerTitle}>Biomarker Deltas</Text>
                  <Text style={styles.bannerSubtitle}>Compare current reports vs baseline trends</Text>
                </View>
              </View>
            </TouchableOpacity>

            {/* Banner 4: Book Consultation */}
            <TouchableOpacity
              style={[styles.bannerCard, { backgroundColor: '#8B5CF6' }]}
              onPress={() => navigation.navigate('MainTabs', { screen: 'Consult' })}
            >
              <View style={styles.bannerContent}>
                <View style={styles.bannerIconBox}>
                  <Video color="#fff" size={24} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bannerTitle}>Consult Specialist</Text>
                  <Text style={styles.bannerSubtitle}>Video call with Dr. Chadha or your care specialist</Text>
                </View>
              </View>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* Today's Visual Food Feed (Instagram-style Stories/Posts widget) */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Today's Visual Food Log</Text>
            <TouchableOpacity onPress={() => navigation.navigate('MealHistory')}>
              <Text style={styles.seeAll}>View Feed</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalFeedScroll}
          >
            {/* Empty State placeholder / Camera trigger */}
            <TouchableOpacity
              style={styles.feedDashedCard}
              onPress={() => navigation.navigate('FoodLog')}
            >
              <View style={styles.feedDashedInner}>
                <Camera color={COLORS.primary} size={24} />
                <Text style={styles.feedDashedText}>Scan Meal</Text>
              </View>
            </TouchableOpacity>

            {groupedMeals && groupedMeals.length > 0 ? (
              groupedMeals.map(([dateStr, dayData]) => (
                <DailyMealCard
                  key={dateStr}
                  dateStr={dateStr}
                  dayData={dayData}
                  navigation={navigation}
                />
              ))
            ) : null}
          </ScrollView>
        </View>

        {/* Daily Vitals Tracker Progress Bars */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Daily Vitals</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Tracking')}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>

          <ProgressCard
            icon={Flame}
            label="Nutrition (Calories)"
            value={dailySummary.calories || 0}
            target={dailySummary.targetCalories || 2000}
            color="#F59E0B"
            unit=" kcal"
          />

          {/* Upgraded Macro split pills row */}
          <View style={styles.macroSplitRow}>
            <View style={[styles.macroPillCard, { backgroundColor: 'rgba(244, 63, 94, 0.04)', borderColor: 'rgba(244, 63, 94, 0.15)' }]}>
              <View style={styles.macroCardHeader}>
                <Dumbbell color="#F43F5E" size={13} style={{ marginRight: 4 }} />
                <Text style={[styles.macroPillLabel, { color: '#BE123C' }]}>Protein</Text>
              </View>
              <Text style={[styles.macroPillValue, { color: '#BE123C' }]}>{Math.round(dailySummary.protein || 0)}g / 120g</Text>
            </View>
            <View style={[styles.macroPillCard, { backgroundColor: 'rgba(234, 179, 8, 0.04)', borderColor: 'rgba(234, 179, 8, 0.15)' }]}>
              <View style={styles.macroCardHeader}>
                <Flame color="#EAB308" size={13} style={{ marginRight: 4 }} />
                <Text style={[styles.macroPillLabel, { color: '#A16207' }]}>Carbs</Text>
              </View>
              <Text style={[styles.macroPillValue, { color: '#A16207' }]}>{Math.round(dailySummary.carbs || 0)}g / 220g</Text>
            </View>
            <View style={[styles.macroPillCard, { backgroundColor: 'rgba(6, 182, 212, 0.04)', borderColor: 'rgba(6, 182, 212, 0.15)' }]}>
              <View style={styles.macroCardHeader}>
                <Droplets color="#06B6D4" size={13} style={{ marginRight: 4 }} />
                <Text style={[styles.macroPillLabel, { color: '#0E7490' }]}>Fats</Text>
              </View>
              <Text style={[styles.macroPillValue, { color: '#0E7490' }]}>{Math.round(dailySummary.fats || 0)}g / 70g</Text>
            </View>
          </View>

          {/* Micronutrient Card grid */}
          <View style={styles.micronutrientAuditContainer}>
            <View style={styles.microHeader}>
              <Sparkles color={COLORS.primary} size={14} style={{ marginRight: 6 }} />
              <Text style={styles.microTitle}>Daily Micronutrient Audits</Text>
            </View>
            {dailySummary.micronutrients ? (
              <View style={styles.microGrid}>
                {['calcium', 'iron', 'magnesium', 'potassium', 'vitamin_c'].map((name) => {
                  const val = dailySummary.micronutrients[name] ||
                    dailySummary.micronutrients[name.toLowerCase()] ||
                    dailySummary.micronutrients[name.toUpperCase()] || 0;
                  const details = getMicroDetails(name);

                  // Retrieve custom targets and upper limits from DB if they exist
                  const customTargets = profile?.custom_health_targets || {};
                  const getCustomVal = (keyBase, defaultVal) => {
                    if (customTargets[keyBase] !== undefined) return customTargets[keyBase];
                    const lower = customTargets[keyBase.toLowerCase()];
                    if (lower !== undefined) return lower;
                    const nameOnly = keyBase.replace('target_', '').replace('ul_', '');
                    if (customTargets[nameOnly] !== undefined) return customTargets[nameOnly];
                    return defaultVal;
                  };

                  let defaultTarget = 100;
                  let defaultUL = 200;

                  if (name.includes('calcium')) {
                    defaultTarget = 1000;
                    defaultUL = 2500;
                  } else if (name.includes('iron')) {
                    defaultTarget = 18;
                    defaultUL = 45;
                  } else if (name.includes('magnesium')) {
                    defaultTarget = 400;
                    defaultUL = 350;
                  } else if (name.includes('potassium')) {
                    defaultTarget = 3500;
                    defaultUL = 4700;
                  } else if (name.includes('vitamin_c')) {
                    defaultTarget = 90;
                    defaultUL = 2000;
                  }

                  const target = getCustomVal(`target_${name}`, defaultTarget);
                  const upperLimit = getCustomVal(`ul_${name}`, defaultUL);
                  const isOverLimit = val > upperLimit;

                  const MicroIcon = details.icon;
                  const isFullWidth = name === 'vitamin_c';

                  return (
                    <View
                      key={name}
                      style={[
                        styles.microCard,
                        {
                          borderColor: isOverLimit ? 'rgba(239, 68, 68, 0.35)' : `${details.color}25`,
                          backgroundColor: isOverLimit ? 'rgba(239, 68, 68, 0.02)' : COLORS.background,
                          width: isFullWidth ? '100%' : '48%'
                        }
                      ]}
                    >
                      <View style={styles.microCardHeader}>
                        <View style={[styles.microIconBox, { backgroundColor: isOverLimit ? 'rgba(239, 68, 68, 0.12)' : `${details.color}12` }]}>
                          <MicroIcon color={isOverLimit ? '#EF4444' : details.color} size={14} />
                        </View>
                        <Text style={[styles.microCardName, { color: isOverLimit ? '#EF4444' : details.color }]}>
                          {details.label}
                        </Text>
                      </View>
                      <View style={styles.microCardContent}>
                        <Text style={styles.microCardValue}>
                          {Math.round(val * 10) / 10} <Text style={styles.microCardUnit}>{details.unit}</Text>
                        </Text>
                        <Text style={[styles.microCardTarget, isOverLimit && { color: '#EF4444', fontWeight: '800' }]}>
                          {isOverLimit ? `Over limit! (UL: ${upperLimit})` : `RDA: ${target} | UL: ${upperLimit}`}
                        </Text>
                      </View>
                      <View style={styles.microCardProgressBg}>
                        <View
                          style={[
                            styles.microCardProgressBar,
                            {
                              width: `${Math.min(100, (val / target) * 100)}%`,
                              backgroundColor: isOverLimit ? '#EF4444' : details.color
                            }
                          ]}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text style={styles.microEmptyText}>
                No micronutrients logged today. Log meals to capture automatic AI trace scans!
              </Text>
            )}
          </View>

          <ProgressCard
            icon={Activity}
            label="Activity"
            value={dailySummary.steps || 0}
            target={10000}
            color="#10B981"
            unit=" steps"
          />
          <ProgressCard
            icon={Droplets}
            label="Hydration"
            value={dailySummary.water || 0}
            target={dailySummary.targetWater || 3}
            color="#3B82F6"
            unit=" L"
          />
        </View>

        {/* Interactive Multi-Metric Chart Center */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Interactive Metabolic Analytics</Text>

          {/* Horizontal Icon-Tab Selectors */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chartTabsScroll}
          >
            <TouchableOpacity
              style={[styles.chartTabBtn, activeChartTab === 'weight' && styles.chartTabBtnActive]}
              onPress={() => setActiveChartTab('weight')}
            >
              <Scale color={activeChartTab === 'weight' ? '#fff' : COLORS.textMuted} size={16} />
              <Text style={[styles.chartTabBtnText, activeChartTab === 'weight' && styles.chartTabBtnTextActive]}>Weight</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.chartTabBtn, activeChartTab === 'calories' && styles.chartTabBtnActive]}
              onPress={() => setActiveChartTab('calories')}
            >
              <Flame color={activeChartTab === 'calories' ? '#fff' : COLORS.textMuted} size={16} />
              <Text style={[styles.chartTabBtnText, activeChartTab === 'calories' && styles.chartTabBtnTextActive]}>Calories</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.chartTabBtn, activeChartTab === 'steps' && styles.chartTabBtnActive]}
              onPress={() => setActiveChartTab('steps')}
            >
              <Activity color={activeChartTab === 'steps' ? '#fff' : COLORS.textMuted} size={16} />
              <Text style={[styles.chartTabBtnText, activeChartTab === 'steps' && styles.chartTabBtnTextActive]}>Steps</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.chartTabBtn, activeChartTab === 'water' && styles.chartTabBtnActive]}
              onPress={() => setActiveChartTab('water')}
            >
              <Droplets color={activeChartTab === 'water' ? '#fff' : COLORS.textMuted} size={16} />
              <Text style={[styles.chartTabBtnText, activeChartTab === 'water' && styles.chartTabBtnTextActive]}>Water</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.chartTabBtn, activeChartTab === 'sleep' && styles.chartTabBtnActive]}
              onPress={() => setActiveChartTab('sleep')}
            >
              <Clock color={activeChartTab === 'sleep' ? '#fff' : COLORS.textMuted} size={16} />
              <Text style={[styles.chartTabBtnText, activeChartTab === 'sleep' && styles.chartTabBtnTextActive]}>Sleep</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.chartTabBtn, activeChartTab === 'healthIndex' && styles.chartTabBtnActive]}
              onPress={() => setActiveChartTab('healthIndex')}
            >
              <Heart color={activeChartTab === 'healthIndex' ? '#fff' : COLORS.textMuted} size={16} />
              <Text style={[styles.chartTabBtnText, activeChartTab === 'healthIndex' && styles.chartTabBtnTextActive]}>Health Index</Text>
            </TouchableOpacity>
          </ScrollView>

          {/* Line Chart Panel */}
          <View style={styles.chartContainer}>
            {hasHistory ? (
              <>
                <LineChart
                  data={{
                    labels: activeChart.labels,
                    datasets: chartDatasets
                  }}
                  width={width - SPACING.lg * 2}
                  height={220}
                  chartConfig={{
                    backgroundColor: COLORS.surface,
                    backgroundGradientFrom: COLORS.surface,
                    backgroundGradientTo: COLORS.surface,
                    decimalPlaces: activeChart.suffix.includes('L') ? 1 : 0,
                    color: (opacity = 1) => `rgba(225, 29, 72, ${opacity})`,
                    labelColor: (opacity = 1) => COLORS.textMuted,
                    style: { borderRadius: 16 },
                    propsForDots: {
                      r: '6',
                      strokeWidth: '2',
                      stroke: COLORS.surface
                    }
                  }}
                  withShadow={!isFlat}
                  bezier
                  style={{
                    marginVertical: 8,
                    borderRadius: 16
                  }}
                />
                <Text style={styles.chartUnitHelper}>
                  Showing 7-day trend values ({activeChart.suffix.trim()})
                </Text>
              </>
            ) : (
              renderEmptyState()
            )}
          </View>
        </View>

        {/* AI Insights Segment */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>AI Insights</Text>
          <TouchableOpacity style={styles.insightCard}>
            <View style={styles.insightIcon}>
              <TrendingUp color={COLORS.primary} size={24} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.insightTitle}>Glucose Stability</Text>
              <Text style={styles.insightText}>Your fiber intake is 15% higher today, helping stabilize your glucose levels.</Text>
            </View>
            <ChevronRight color={COLORS.textMuted} size={20} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.insightCard}>
            <View style={[styles.insightIcon, { backgroundColor: 'rgba(59, 130, 246, 0.1)' }]}>
              <Brain color="#3B82F6" size={24} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.insightTitle}>Recovery Focus</Text>
              <Text style={styles.insightText}>Deep sleep was 20 mins lower. Prioritize magnesium-rich food today.</Text>
            </View>
            <ChevronRight color={COLORS.textMuted} size={20} />
          </TouchableOpacity>
        </View>

        {/* Care Academy Informative Video Library */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Care Academy & Educational Videos</Text>
          <View style={styles.videoVerticalList}>
            {videos.map((vid) => (
              <TouchableOpacity
                key={vid.id}
                style={styles.videoCard}
                onPress={() => {
                  setActiveVideo(vid);
                  setVideoPlaying(true);
                }}
                activeOpacity={0.9}
              >
                {/* Simulated Gradient Thumbnail overlay with Play button */}
                <View style={[styles.videoThumbnail, { backgroundColor: vid.color }]}>
                  <View style={styles.videoPlayCircle}>
                    <Play color={vid.color} size={18} fill={vid.color} />
                  </View>
                  <View style={styles.durationBadge}>
                    <Text style={styles.durationText}>{vid.duration}</Text>
                  </View>
                </View>
                <View style={styles.videoMeta}>
                  <Text style={styles.videoCategory}>{vid.category}</Text>
                  <Text style={styles.videoTitle} numberOfLines={1}>{vid.title}</Text>
                  <Text style={styles.videoDesc} numberOfLines={2}>{vid.desc}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Dynamic Simulated Interactive Video Player Modal */}
      {activeVideo && (
        <Modal
          visible={true}
          transparent
          animationType="fade"
          onRequestClose={() => {
            setActiveVideo(null);
            setVideoPlaying(false);
          }}
        >
          <View style={styles.playerOverlay}>
            <View style={styles.playerContainer}>
              {/* Fake Video Screen with scrubbing animation */}
              <View style={[styles.playerScreen, { backgroundColor: '#0F172A' }]}>
                {videoPlaying ? (
                  <View style={styles.fakeVideoFrame}>
                    <Text style={styles.playingText}>Playing: {activeVideo.title}</Text>
                    {/* Pulsing scrubbing line */}
                    <View style={styles.fakeProgressBar}>
                      <View style={[styles.fakeProgressBarFill, { backgroundColor: activeVideo.color }]} />
                    </View>
                  </View>
                ) : (
                  <View style={styles.fakeVideoFrame}>
                    <Text style={styles.playingText}>Paused</Text>
                  </View>
                )}

                {/* Controller Button Panel */}
                <View style={styles.fakeControllerRow}>
                  <TouchableOpacity
                    style={styles.playerControlBtn}
                    onPress={() => setVideoPlaying(!videoPlaying)}
                  >
                    <Play color="#fff" size={20} fill={videoPlaying ? '#fff' : 'transparent'} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.playerMeta}>
                <Text style={[styles.playerMetaCategory, { color: activeVideo.color }]}>{activeVideo.category}</Text>
                <Text style={styles.playerMetaTitle}>{activeVideo.title}</Text>
                <Text style={styles.playerMetaDesc}>{activeVideo.desc}</Text>

                <TouchableOpacity
                  style={styles.closePlayerBtn}
                  onPress={() => {
                    setActiveVideo(null);
                    setVideoPlaying(false);
                  }}
                >
                  <Text style={styles.closePlayerBtnText}>Close Lecture</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('FoodLog')}
      >
        <Camera color="#fff" size={28} />
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: Platform.OS === 'ios' ? SPACING.xs : SPACING.md,
    paddingBottom: SPACING.md,
  },
  menuIconButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  greeting: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  userName: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '900',
  },
  healthScoreCircle: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: COLORS.surface,
    borderWidth: 3,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  healthScoreValue: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '900',
  },
  healthScoreLabel: {
    color: COLORS.textMuted,
    fontSize: 7,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  section: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: SPACING.sm,
  },
  seeAll: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  progressCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  progressInfo: {
    flex: 1,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  progressValue: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  progressBarBg: {
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressSubInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  progressPctText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  progressRemainingText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  insightCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: SPACING.sm,
    gap: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  insightIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(225, 29, 72, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  insightTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  insightText: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  chartContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    paddingVertical: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  calibrationBadge: {
    position: 'absolute',
    top: 10,
    right: 12,
    backgroundColor: 'rgba(245, 158, 11, 0.9)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    zIndex: 10,
  },
  calibrationText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
  },
  chartUnitHelper: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  // Banners Carousel styles
  carouselContainer: {
    marginBottom: SPACING.xl,
  },
  carouselScroll: {
    paddingLeft: SPACING.lg,
    paddingRight: SPACING.md, // allows offset peek to look elegant
  },
  bannerCard: {
    width: width * 0.88,
    height: 105,
    borderRadius: 20,
    marginRight: 12,
    padding: SPACING.md,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  bannerIconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '900',
  },
  bannerSubtitle: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
    marginTop: 2,
  },
  // Sidebar Drawer styles
  modalContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  modalBackdrop: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
  },
  modalSidebar: {
    width: width * 0.75,
    height: '100%',
    backgroundColor: COLORS.surface,
    paddingTop: Platform.OS === 'ios' ? 60 : 45,
    paddingHorizontal: SPACING.lg,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
    justifyContent: 'space-between',
  },
  drawerHeader: {
    paddingBottom: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: SPACING.xl,
  },
  drawerHeaderHorizontal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  drawerUserIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(225, 29, 72, 0.1)',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  drawerUserInitials: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '800',
  },
  drawerUserName: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  drawerUserEmail: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
  drawerItems: {
    flex: 1,
  },
  drawerIconBox: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.05)',
  },
  drawerIconBoxActive: {
    backgroundColor: 'rgba(225, 29, 72, 0.1)',
    borderColor: 'rgba(225, 29, 72, 0.15)',
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 0,
    marginBottom: SPACING.xs,
  },
  drawerItemActive: {
    backgroundColor: 'rgba(225, 29, 72, 0.06)',
  },
  drawerItemText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
  },
  drawerItemTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  drawerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginBottom: Platform.OS === 'ios' ? 40 : 20,
    paddingHorizontal: 8,
  },
  drawerLogoutText: {
    color: '#EF4444',
    fontSize: 16,
    fontWeight: '700',
  },
  // Chart Tabs styles
  chartTabsScroll: {
    paddingRight: SPACING.lg,
    marginBottom: SPACING.md,
    gap: 8,
  },
  chartTabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chartTabBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chartTabBtnText: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  chartTabBtnTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  // Empty State styles for chart
  emptyStateContainer: {
    backgroundColor: COLORS.surface,
    padding: SPACING.xl,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
    minHeight: 220,
  },
  emptyStateTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateDesc: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 16,
    paddingHorizontal: SPACING.md,
  },
  emptyStateBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  emptyStateBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  // Upgraded Macros Split styles
  macroSplitRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.md,
  },
  macroPillCard: {
    flex: 1,
    paddingVertical: SPACING.sm,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  macroCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  macroPillLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
  },
  macroPillValue: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 2,
  },
  // Micronutrient Audit styles
  micronutrientAuditContainer: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  microHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  microTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  microGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    paddingVertical: 4,
  },
  microCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  microCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  microIconBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  microCardName: {
    fontSize: 12,
    fontWeight: '700',
  },
  microCardContent: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 3,
    marginBottom: 8,
  },
  microCardValue: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  microCardUnit: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  microCardTarget: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  microCardProgressBg: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(0,0,0,0.05)',
    overflow: 'hidden',
  },
  microCardProgressBar: {
    height: '100%',
    borderRadius: 2,
  },
  microEmptyText: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
    fontStyle: 'italic',
    lineHeight: 16,
  },
  // Educational Video styles
  videoVerticalList: {
    gap: 12,
    marginTop: 8,
  },
  videoCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  videoThumbnail: {
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    opacity: 0.9,
  },
  videoPlayCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  durationBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  durationText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
  },
  videoMeta: {
    padding: SPACING.md,
  },
  videoCategory: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  videoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 2,
  },
  videoDesc: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '500',
    lineHeight: 15,
  },
  // Video Player Modal styles
  playerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  playerContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  playerScreen: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  fakeVideoFrame: {
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
    width: '100%',
  },
  playingText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  fakeProgressBar: {
    height: 4,
    width: '80%',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 2,
    marginTop: 16,
    overflow: 'hidden',
  },
  fakeProgressBarFill: {
    height: '100%',
    width: '40%',
    borderRadius: 2,
  },
  fakeControllerRow: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
  },
  playerControlBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playerMeta: {
    padding: SPACING.xl,
  },
  playerMetaCategory: {
    fontSize: 11,
    fontWeight: '950',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  playerMetaTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
  },
  playerMetaDesc: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 18,
    fontWeight: '500',
    marginBottom: SPACING.xl,
  },
  closePlayerBtn: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closePlayerBtnText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  horizontalFeedScroll: {
    paddingVertical: SPACING.xs,
    gap: 12,
  },
  feedDashedCard: {
    width: 110,
    height: 110,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    backgroundColor: 'rgba(225, 29, 72, 0.02)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 4,
  },
  feedDashedInner: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  feedDashedText: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.primary,
  },
  feedPhotoCard: {
    width: 140,
    height: 140,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#E2E8F0',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  feedPhoto: {
    width: 140,
    height: 140,
  },
  feedPhotoPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#CBD5E1',
  },
  feedPhotoOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    paddingVertical: 6,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  feedPhotoMealText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },
  feedPhotoCalText: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
  },
  indicatorContainer: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 4,
    alignItems: 'center',
  },
  indicatorDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  indicatorDotActive: {
    backgroundColor: '#fff',
  },
  leftFlipArea: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 32,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  rightFlipArea: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 32,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  flipArrowBg: {
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default DashboardScreen;
