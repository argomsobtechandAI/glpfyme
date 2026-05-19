import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Dimensions,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING } from '../../theme';
import {
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Flame,
  Zap,
  Apple,
  Dna,
  Clock,
  Sparkles,
  Camera,
  Info,
  Calendar,
  Layers,
} from 'lucide-react-native';
import axios from 'axios';
import { API_URL } from '../../constants/config';
import { useSelector } from 'react-redux';
import { format } from 'date-fns';

const { width } = Dimensions.get('window');

// Enable LayoutAnimation for Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const MealHistoryScreen = ({ navigation }) => {
  const [logs, setLogs] = useState([]);
  const [groupedLogs, setGroupedLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedDays, setExpandedDays] = useState({});
  const [expandedMeals, setExpandedMeals] = useState({});
  const { token } = useSelector((state) => state.auth);
  const { profile } = useSelector((state) => state.user);

  useEffect(() => {
    fetchMealHistory();
  }, []);

  const isToday = (someDate) => {
    const today = new Date();
    return someDate.getDate() === today.getDate() &&
      someDate.getMonth() === today.getMonth() &&
      someDate.getFullYear() === today.getFullYear();
  };

  const isYesterday = (someDate) => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return someDate.getDate() === yesterday.getDate() &&
      someDate.getMonth() === yesterday.getMonth() &&
      someDate.getFullYear() === yesterday.getFullYear();
  };

  const groupLogsByDate = (mealsList) => {
    const groups = {};
    mealsList.forEach((log) => {
      const dateObj = new Date(log.logged_at);
      const dateStr = format(dateObj, 'yyyy-MM-dd');

      if (!groups[dateStr]) {
        let displayDate = format(dateObj, 'MMM dd, yyyy');
        if (isToday(dateObj)) displayDate = 'Today';
        else if (isYesterday(dateObj)) displayDate = 'Yesterday';

        groups[dateStr] = {
          date: dateStr,
          displayDate,
          formattedDate: format(dateObj, 'EEEE, MMMM dd, yyyy'),
          meals: [],
          totals: {
            calories: 0,
            protein: 0,
            carbs: 0,
            fats: 0,
            micronutrients: {}
          }
        };
      }

      groups[dateStr].meals.push(log);
      groups[dateStr].totals.calories += Number(log.total_calories || 0);

      const proteinVal = log.total_macros?.protein || log.total_protein || 0;
      const carbsVal = log.total_macros?.carbs || log.total_carbs || 0;
      const fatsVal = log.total_macros?.fats || log.total_fats || 0;

      groups[dateStr].totals.protein += Number(proteinVal);
      groups[dateStr].totals.carbs += Number(carbsVal);
      groups[dateStr].totals.fats += Number(fatsVal);

      if (log.total_micronutrients) {
        Object.entries(log.total_micronutrients).forEach(([key, val]) => {
          const microKey = key.toLowerCase();
          groups[dateStr].totals.micronutrients[microKey] =
            (groups[dateStr].totals.micronutrients[microKey] || 0) + Number(val || 0);
        });
      }
    });

    // Sort days descending
    const sorted = Object.values(groups).sort((a, b) => new Date(b.date) - new Date(a.date));

    // Automatically expand the first day
    if (sorted.length > 0) {
      setExpandedDays(prev => ({ ...prev, [sorted[0].date]: true }));
    }

    return sorted;
  };

  const fetchMealHistory = async () => {
    try {
      const response = await axios.get(`${API_URL}/food-logs`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        const sortedLogs = response.data.data || [];
        setLogs(sortedLogs);
        const grouped = groupLogsByDate(sortedLogs);
        setGroupedLogs(grouped);
      }
    } catch (error) {
      console.log('Error fetching meal logs history:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleDay = (dayStr) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedDays(prev => ({
      ...prev,
      [dayStr]: !prev[dayStr]
    }));
  };

  const toggleMealDetails = (mealId) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedMeals(prev => ({
      ...prev,
      [mealId]: !prev[mealId]
    }));
  };

  const getMicroLabel = (key) => {
    const mapping = {
      calcium: 'Calcium',
      iron: 'Iron',
      magnesium: 'Magnesium',
      potassium: 'Potassium',
      vitamin_c: 'Vitamin C'
    };
    return mapping[key.toLowerCase()] || key.replace(/_/g, ' ');
  };

  const MacroSplitMini = ({ label, value, unit, color }) => (
    <View style={styles.macroMiniBox}>
      <Text style={styles.macroMiniLabel}>{label}</Text>
      <Text style={[styles.macroMiniVal, { color }]}>{Math.round(value)}{unit}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Premium Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <ChevronLeft color={COLORS.text} size={24} />
        </TouchableOpacity>
        <Text style={styles.title}>Food Feed</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Structuring food timelines...</Text>
        </View>
      ) : groupedLogs.length === 0 ? (
        <View style={[styles.centered, { paddingHorizontal: 40 }]}>
          <View style={styles.emptyIconBox}>
            <Camera color={COLORS.primary} size={48} />
          </View>
          <Text style={styles.emptyTitle}>No Meals Logged Yet</Text>
          <Text style={styles.emptyDesc}>
            Take photos of your meals using the AI scan feature on the home dashboard to build your visual nutrition timeline.
          </Text>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => navigation.navigate('FoodLog')}
          >
            <Text style={styles.actionBtnText}>Log Meal Now</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          {/* Quick Stats Banner */}
          <View style={styles.statsBanner}>
            <View style={styles.statItem}>
              <Text style={styles.statNum}>{logs.length}</Text>
              <Text style={styles.statLabel}>Meals logged</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statItem}>
              <Text style={styles.statNum}>{groupedLogs.length}</Text>
              <Text style={styles.statLabel}>Active days</Text>
            </View>
          </View>

          {groupedLogs.map((group) => {
            const isDayExpanded = expandedDays[group.date];

            return (
              <View key={group.date} style={styles.dayGroup}>
                {/* Day Header Trigger */}
                <TouchableOpacity
                  style={[styles.dayHeader, isDayExpanded && styles.dayHeaderExpanded]}
                  onPress={() => toggleDay(group.date)}
                  activeOpacity={0.8}
                >
                  <View style={{ flex: 1 }}>
                    <View style={styles.dayHeaderRow}>
                      <Calendar size={18} color={COLORS.primary} style={{ marginRight: 8 }} />
                      <Text style={styles.dayDateTitle}>{group.displayDate}</Text>
                    </View>
                    <Text style={styles.dayDateSub}>{group.formattedDate}</Text>
                  </View>
                  <View style={styles.dayTotalsBox}>
                    <View style={styles.dayCalRow}>
                      <Flame size={14} color="#F59E0B" />
                      <Text style={styles.dayTotalCal}>
                        {Math.round(group.totals.calories)} <Text style={styles.dayCalUnit}>kcal</Text>
                      </Text>
                    </View>
                    <View style={styles.chevronIconBox}>
                      {isDayExpanded ? (
                        <ChevronUp size={20} color={COLORS.textMuted} />
                      ) : (
                        <ChevronDown size={20} color={COLORS.textMuted} />
                      )}
                    </View>
                  </View>
                </TouchableOpacity>

                {/* Day Content Area */}
                {isDayExpanded && (
                  <View style={styles.dayContent}>
                    {/* Day Daily Summary Bar */}
                    <View style={styles.daySummaryBar}>
                      <Text style={styles.summarySectionTitle}>Daily Intake Totals</Text>

                      <View style={styles.macroSplitRow}>
                        <MacroSplitMini label="PRO" value={group.totals.protein} unit="g" color="#EF4444" />
                        <MacroSplitMini label="CARB" value={group.totals.carbs} unit="g" color="#10B981" />
                        <MacroSplitMini label="FAT" value={group.totals.fats} unit="g" color="#3B82F6" />
                      </View>

                      {Object.keys(group.totals.micronutrients).length > 0 && (
                        <View style={styles.dayMicroRow}>
                          <Sparkles size={14} color={COLORS.primary} style={{ marginRight: 6 }} />
                          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.microScroll}>
                            {Object.entries(group.totals.micronutrients).map(([key, val]) => (
                              <View key={key} style={styles.microBadge}>
                                <Text style={styles.microBadgeText}>{getMicroLabel(key)}: {Math.round(val * 10) / 10}mg</Text>
                              </View>
                            ))}
                          </ScrollView>
                        </View>
                      )}
                    </View>

                    {/* Meal Posts Feed */}
                    {group.meals.map((meal) => {
                      const isMealExpanded = expandedMeals[meal.id];
                      const mealDate = new Date(meal.logged_at);
                      const protein = meal.total_macros?.protein || meal.total_protein || 0;
                      const carbs = meal.total_macros?.carbs || meal.total_carbs || 0;
                      const fats = meal.total_macros?.fats || meal.total_fats || 0;

                      return (
                        <View key={meal.id} style={styles.instagramPostCard}>
                          {/* Instagram Post Header */}
                          <View style={styles.postHeader}>
                            <View style={styles.postHeaderUserIcon}>
                              <Text style={styles.postHeaderInitials}>
                                {profile?.first_name ? profile.first_name[0] : 'U'}
                              </Text>
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.postMealTitle}>{meal.meal_type || 'Logged Meal'}</Text>
                              <View style={styles.postTimeRow}>
                                <Clock size={12} color={COLORS.textMuted} style={{ marginRight: 4 }} />
                                <Text style={styles.postTimeText}>{format(mealDate, 'h:mm a')}</Text>
                              </View>
                            </View>
                          </View>

                          {/* Instagram Post Square Image */}
                          <View style={styles.imageContainer}>
                            {meal.image_url ? (
                              <Image source={{ uri: meal.image_url }} style={styles.postImage} />
                            ) : (
                              <View style={styles.placeholderImageGradient}>
                                <Layers size={40} color="rgba(255,255,255,0.4)" />
                                <Text style={styles.placeholderImageText}>No photo attached</Text>
                              </View>
                            )}

                            {/* Frosted Absolute Bottom Overlay */}
                            <View style={styles.imageBottomOverlay}>
                              <Text style={styles.overlayMealText}>{meal.meal_type || 'Meal'}</Text>
                              <View style={styles.overlayCalBadge}>
                                <Flame size={12} color="#fff" style={{ marginRight: 4 }} />
                                <Text style={styles.overlayCalText}>{meal.total_calories} kcal</Text>
                              </View>
                            </View>
                          </View>

                          {/* Instagram Actions & Caption */}
                          <View style={styles.postCaptionContainer}>
                            {/* Detected items pills */}
                            <View style={styles.detectedItemsRow}>
                              {Array.isArray(meal.items) && meal.items.map((item, idx) => (
                                <View key={idx} style={styles.itemPill}>
                                  <Text style={styles.itemPillText}>
                                    {item.name || item} {item.portion ? `(${item.portion})` : ''}
                                  </Text>
                                </View>
                              ))}
                            </View>

                            {/* Expand Details Trigger */}
                            <TouchableOpacity
                              style={styles.expandTrigger}
                              onPress={() => toggleMealDetails(meal.id)}
                            >
                              <Text style={styles.expandTriggerText}>
                                {isMealExpanded ? 'Collapse Nutrition Details' : 'View Nutrition Details & Micros'}
                              </Text>
                              {isMealExpanded ? (
                                <ChevronUp size={16} color={COLORS.primary} />
                              ) : (
                                <ChevronDown size={16} color={COLORS.primary} />
                              )}
                            </TouchableOpacity>

                            {/* Collapsible Details Drawer */}
                            {isMealExpanded && (
                              <View style={styles.nutritionDetailsDrawer}>
                                <Text style={styles.drawerSectionTitle}>Nutritional Breakdown</Text>

                                <View style={styles.drawerMacroGrid}>
                                  <View style={[styles.drawerMacroBadge, { backgroundColor: 'rgba(239, 68, 68, 0.05)' }]}>
                                    <Text style={styles.drawerMacroLabel}>Protein</Text>
                                    <Text style={[styles.drawerMacroValue, { color: '#EF4444' }]}>{Math.round(protein)}g</Text>
                                  </View>
                                  <View style={[styles.drawerMacroBadge, { backgroundColor: 'rgba(16, 185, 129, 0.05)' }]}>
                                    <Text style={styles.drawerMacroLabel}>Carbs</Text>
                                    <Text style={[styles.drawerMacroValue, { color: '#10B981' }]}>{Math.round(carbs)}g</Text>
                                  </View>
                                  <View style={[styles.drawerMacroBadge, { backgroundColor: 'rgba(59, 130, 246, 0.05)' }]}>
                                    <Text style={styles.drawerMacroLabel}>Fats</Text>
                                    <Text style={[styles.drawerMacroValue, { color: '#3B82F6' }]}>{Math.round(fats)}g</Text>
                                  </View>
                                </View>

                                {/* Micronutrients in meal */}
                                {meal.total_micronutrients && Object.keys(meal.total_micronutrients).length > 0 ? (
                                  <View style={{ marginTop: SPACING.md }}>
                                    <Text style={styles.drawerSectionTitle}>Micronutrients</Text>
                                    <View style={styles.drawerMicroGrid}>
                                      {Object.entries(meal.total_micronutrients).map(([key, val]) => (
                                        <View key={key} style={styles.drawerMicroItem}>
                                          <Text style={styles.drawerMicroName}>{getMicroLabel(key)}</Text>
                                          <Text style={styles.drawerMicroValue}>{Math.round(Number(val) * 10) / 10} mg</Text>
                                        </View>
                                      ))}
                                    </View>
                                  </View>
                                ) : (
                                  <View style={styles.drawerNoMicros}>
                                    <Info size={14} color={COLORS.textMuted} style={{ marginRight: 6 }} />
                                    <Text style={styles.drawerNoMicrosText}>No micro-nutrients identified in scan</Text>
                                  </View>
                                )}
                              </View>
                            )}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            );
          })}
          <View style={{ height: 60 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -0.5,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  scrollContainer: {
    flex: 1,
  },
  statsBanner: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNum: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.border,
  },
  dayGroup: {
    marginBottom: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    backgroundColor: COLORS.surface,
  },
  dayHeaderExpanded: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dayHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dayDateTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
  },
  dayDateSub: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '600',
    marginTop: 2,
  },
  dayTotalsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dayCalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  dayTotalCal: {
    fontSize: 15,
    fontWeight: '900',
    color: '#D97706',
  },
  dayCalUnit: {
    fontSize: 11,
    fontWeight: '700',
  },
  chevronIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dayContent: {
    backgroundColor: COLORS.background,
  },
  daySummaryBar: {
    backgroundColor: COLORS.surface,
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  summarySectionTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: SPACING.md,
  },
  macroSplitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  macroMiniBox: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  macroMiniLabel: {
    fontSize: 10,
    fontWeight: '850',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
  },
  macroMiniVal: {
    fontSize: 15,
    fontWeight: '900',
    marginTop: 2,
  },
  dayMicroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
  },
  microScroll: {
    gap: 8,
  },
  microBadge: {
    backgroundColor: 'rgba(225, 29, 72, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 72, 0.1)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  microBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },
  instagramPostCard: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    gap: 12,
  },
  postHeaderUserIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  postHeaderInitials: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '900',
  },
  postMealTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.text,
  },
  postTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  postTimeText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  imageContainer: {
    width: width,
    height: width, // Perfect 1:1 Instagram Square
    position: 'relative',
    backgroundColor: '#E2E8F0',
  },
  postImage: {
    width: '100%',
    height: '100%',
  },
  placeholderImageGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#CBD5E1',
    gap: 8,
  },
  placeholderImageText: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  imageBottomOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    paddingVertical: 14,
    paddingHorizontal: SPACING.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  overlayMealText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '900',
  },
  overlayCalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  overlayCalText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '900',
  },
  postCaptionContainer: {
    padding: SPACING.md,
  },
  detectedItemsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: SPACING.md,
  },
  itemPill: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  itemPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  expandTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  expandTriggerText: {
    fontSize: 13,
    fontWeight: '850',
    color: COLORS.primary,
  },
  nutritionDetailsDrawer: {
    backgroundColor: COLORS.background,
    borderRadius: 16,
    padding: SPACING.md,
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  drawerSectionTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  drawerMacroGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  drawerMacroBadge: {
    flex: 1,
    padding: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  drawerMacroLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textMuted,
  },
  drawerMacroValue: {
    fontSize: 15,
    fontWeight: '900',
    marginTop: 2,
  },
  drawerMicroGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  drawerMicroItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '48%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 8,
  },
  drawerMicroName: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.text,
  },
  drawerMicroValue: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.primary,
  },
  drawerNoMicros: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    marginTop: 4,
  },
  drawerNoMicrosText: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '700',
  },
  emptyIconBox: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(225, 29, 72, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: 8,
  },
  emptyDesc: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  actionBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 16,
  },
  actionBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '950',
  },
});

export default MealHistoryScreen;
