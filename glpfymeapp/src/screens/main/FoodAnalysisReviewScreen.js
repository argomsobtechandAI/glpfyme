import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING } from '../../theme';
import {
  ChevronLeft,
  Check,
  Flame,
  Dna,
  Apple,
  Zap,
  Info
} from 'lucide-react-native';
import axios from 'axios';
import { API_URL } from '../../constants/config';
import { useSelector, useDispatch } from 'react-redux';
import { addNutrition } from '../../store/slices/userSlice';
import { useAlert } from '../../context/AlertContext';

const FoodAnalysisReviewScreen = ({ route, navigation }) => {
  const { showAlert } = useAlert();
  const dispatch = useDispatch();
  const { analysis, imageUri } = route.params;
  const { token } = useSelector((state) => state.auth);
  const [saving, setSaving] = useState(false);
  const [portionFactor, setPortionFactor] = useState(1.0);
  const [displayFactor, setDisplayFactor] = useState(1.0);
  const sliderWidth = useRef(0);

  const getPortionLabel = (factor) => {
    const percent = Math.round(factor * 100);
    if (factor === 1.0) return '100% (1 Portion)';
    if (factor === 2.0) return '200% (2 Portions)';
    if (factor === 3.0) return '300% (3 Portions)';
    return `${percent}% (${factor}x Servings)`;
  };

  // AI standardized response handling
  const foodItems = analysis.food_items || [];

  // Calculate totals if not provided or to verify
  const calculatedMacros = foodItems.reduce((acc, item) => {
    acc.calories += Number(item.calories) || 0;
    acc.protein += Number(item.protein) || 0;
    acc.carbs += Number(item.carbs) || 0;
    acc.fats += Number(item.fats) || 0;
    return acc;
  }, { calories: 0, protein: 0, carbs: 0, fats: 0 });

  const totalMacros = analysis.total_macros || calculatedMacros;
  const totalMicronutrients = analysis.total_micronutrients || {};
  const healthInsight = analysis.health_insight || "Analyze your meal to get personalized health tips.";

  const getMealTypeByTime = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Breakfast';
    if (hour >= 12 && hour < 17) return 'Lunch';
    if (hour >= 17 && hour < 20) return 'Snack';
    return 'Dinner';
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await axios.post(`${API_URL}/food-logs`, {
        items: foodItems,
        totalCalories: totalMacros.calories,
        totalMacros: {
          protein: totalMacros.protein,
          carbs: totalMacros.carbs,
          fats: totalMacros.fats,
        },
        totalMicronutrients: totalMicronutrients,
        mealType: getMealTypeByTime(),
        date: new Date().toISOString(),
        portionFactor: portionFactor,
        imageUrl: analysis.photoUrl,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        // Calculate adjusted micronutrients
        const adjustedMicros = {};
        if (totalMicronutrients) {
          for (const [key, val] of Object.entries(totalMicronutrients)) {
            adjustedMicros[key] = Math.round(val * portionFactor * 10) / 10;
          }
        }

        // Update RTK state immediately
        dispatch(addNutrition({
          calories: Math.round(totalMacros.calories * portionFactor),
          protein: Math.round(totalMacros.protein * portionFactor),
          carbs: Math.round(totalMacros.carbs * portionFactor),
          fats: Math.round(totalMacros.fats * portionFactor),
          micronutrients: adjustedMicros,
        }));

        showAlert({
          type: 'success',
          title: 'Success',
          message: 'Meal logged successfully!',
          onConfirm: () => navigation.navigate('MainTabs')
        });
      }
    } catch (error) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to save food log. Please try again.'
      });
    } finally {
      setSaving(false);
    }
  };

  const MacroTag = ({ label, value, unit, icon: Icon, color }) => (
    <View style={styles.macroTag}>
      <View style={[styles.macroIcon, { backgroundColor: `${color}15` }]}>
        <Icon color={color} size={14} />
      </View>
      <View>
        <Text style={styles.macroLabel}>{label}</Text>
        <Text style={styles.macroValue}>{value}{unit}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ChevronLeft color={COLORS.text} size={24} />
        </TouchableOpacity>
        <Text style={styles.title}>Review Analysis</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.imageContainer}>
          <Image source={{ uri: imageUri }} style={styles.mealImage} />
          <View style={styles.qualityBadge}>
            <Check color="#fff" size={14} />
            <Text style={styles.qualityText}>AI Verified</Text>
          </View>
        </View>

        <View style={styles.sliderCard}>
          <View style={styles.sliderLabelRow}>
            <Text style={styles.sectionTitle}>Portion Consumed</Text>
            <Text style={styles.portionPercent}>{getPortionLabel(displayFactor)}</Text>
          </View>

          <View
            style={styles.sliderTrackContainer}
            onLayout={(e) => {
              sliderWidth.current = e.nativeEvent.layout.width;
            }}
          >
            <View
              style={styles.sliderHitTarget}
              onTouchStart={(e) => {
                const x = e.nativeEvent.locationX;
                if (sliderWidth.current) {
                  const pct = Math.max(0, Math.min(1, x / sliderWidth.current));
                  const val = 0.1 + pct * (3.0 - 0.1);
                  const roundedVal = Math.round(val * 20) / 20;
                  setDisplayFactor(roundedVal);
                  setPortionFactor(roundedVal);
                }
              }}
              onTouchMove={(e) => {
                const x = e.nativeEvent.locationX;
                if (sliderWidth.current) {
                  const pct = Math.max(0, Math.min(1, x / sliderWidth.current));
                  const val = 0.1 + pct * (3.0 - 0.1);
                  const roundedVal = Math.round(val * 20) / 20;
                  setDisplayFactor(roundedVal);
                }
              }}
              onTouchEnd={() => {
                setPortionFactor(displayFactor);
              }}
            >
              <View style={styles.sliderTrackBg} pointerEvents="none">
                <View
                  style={[
                    styles.sliderTrackFill,
                    { width: `${((displayFactor - 0.1) / (3.0 - 0.1)) * 100}%` }
                  ]}
                />
              </View>
              <View
                style={[
                  styles.sliderThumb,
                  { left: `${((displayFactor - 0.1) / (3.0 - 0.1)) * 100}%` }
                ]}
                pointerEvents="none"
              />
            </View>
          </View>

          <View style={styles.sliderScale}>
            <Text style={styles.scaleText}>10%</Text>
            <Text style={styles.scaleText}>100% (1x)</Text>
            <Text style={styles.scaleText}>200% (2x)</Text>
            <Text style={styles.scaleText}>300% (3x)</Text>
          </View>

          <View style={styles.sliderHelpContainer}>
            <Text style={styles.sliderHelpText}>
              💡 <Text style={{ fontWeight: '800' }}>1x</Text> represents 1 standard serving analyzed by the AI. Drag to <Text style={{ fontWeight: '800' }}>2x</Text> if you consumed double portions (e.g. 2 burgers), or to <Text style={{ fontWeight: '800' }}>50%</Text> for a half portion.
            </Text>
          </View>
        </View>

        <View style={styles.macroGrid}>
          <MacroTag label="Calories" value={Math.round(totalMacros.calories * portionFactor)} unit="kcal" icon={Flame} color="#F59E0B" />
          <MacroTag label="Protein" value={Math.round(totalMacros.protein * portionFactor)} unit="g" icon={Zap} color="#EF4444" />
          <MacroTag label="Carbs" value={Math.round(totalMacros.carbs * portionFactor)} unit="g" icon={Apple} color="#10B981" />
          <MacroTag label="Fats" value={Math.round(totalMacros.fats * portionFactor)} unit="g" icon={Dna} color="#3B82F6" />
        </View>

        <Text style={styles.sectionTitle}>Micronutrients</Text>
        <View style={styles.microGrid}>
          {['calcium', 'iron', 'magnesium', 'potassium', 'vitamin_c'].map((key) => {
            const val = totalMicronutrients[key] ||
              totalMicronutrients[key.toLowerCase()] ||
              totalMicronutrients[key.toUpperCase()] || 0;
            return (
              <View key={key} style={styles.microItem}>
                <Text style={styles.microName}>{key.replace('_', ' ')}</Text>
                <Text style={styles.microValue}>{Math.round(val * portionFactor * 10) / 10}mg</Text>
              </View>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>Detected Items</Text>
        {foodItems.map((item, index) => (
          <View key={index} style={styles.foodItemRow}>
            <View style={styles.itemBullet} />
            <View style={{ flex: 1 }}>
              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.itemPortion}>{item.portion || item.quantity || 'Standard serving'}</Text>
            </View>
            <Text style={styles.itemCals}>{Math.round(item.calories * portionFactor)} kcal</Text>
          </View>
        ))}

        <View style={styles.insightBox}>
          <Info color={COLORS.primary} size={20} />
          <Text style={styles.insightText}>
            {healthInsight}
          </Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveButton, saving && styles.buttonDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={styles.saveText}>Confirm & Log Meal</Text>
              <Check color="#fff" size={20} />
            </>
          )}
        </TouchableOpacity>
      </View>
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
    paddingTop: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  title: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  content: {
    paddingHorizontal: SPACING.lg,
  },
  imageContainer: {
    width: '100%',
    height: 240,
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: SPACING.xl,
    backgroundColor: COLORS.surface,
  },
  mealImage: {
    width: '100%',
    height: '100%',
  },
  qualityBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: COLORS.success,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    gap: 6,
  },
  qualityText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  sliderCard: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.xl,
  },
  sliderLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  portionPercent: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primary,
  },
  sliderTrackContainer: {
    height: 40,
    justifyContent: 'center',
    position: 'relative',
  },
  sliderHitTarget: {
    height: '100%',
    width: '100%',
    justifyContent: 'center',
    position: 'relative',
  },
  sliderTrackBg: {
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    width: '100%',
    overflow: 'hidden',
  },
  sliderTrackFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
  },
  sliderThumb: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 4,
    borderColor: COLORS.primary,
    marginLeft: -12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  sliderScale: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  scaleText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  sliderHelpContainer: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  sliderHelpText: {
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
  },
  macroGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
    marginBottom: SPACING.xl,
  },
  macroTag: {
    width: (Dimensions.get('window').width - SPACING.lg * 2 - SPACING.md) / 2,
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  macroIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  macroLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  macroValue: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: SPACING.md,
  },
  foodItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: 16,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itemBullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    marginRight: 12,
  },
  itemName: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },
  itemPortion: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  itemCals: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  microGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: SPACING.xl,
  },
  microItem: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  microName: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  microValue: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  insightBox: {
    backgroundColor: 'rgba(225, 29, 72, 0.05)',
    padding: SPACING.lg,
    borderRadius: 20,
    flexDirection: 'row',
    gap: 12,
    marginTop: SPACING.xl,
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 72, 0.1)',
  },
  insightText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    padding: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    height: 56,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  saveText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});

import { Dimensions } from 'react-native';

export default FoodAnalysisReviewScreen;
