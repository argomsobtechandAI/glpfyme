import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector, useDispatch } from 'react-redux';
import { COLORS, SPACING } from '../../theme';
import { stepSensorService } from '../../services/StepSensorService';
import { 
  Plus, 
  Utensils, 
  Waves, 
  Scale, 
  Moon, 
  ChevronRight,
  Camera,
  Droplets,
  Footprints
} from 'lucide-react-native';
import QuickAddModal from '../../components/QuickAddModal';
import { useAlert } from '../../context/AlertContext';

const TrackingScreen = ({ navigation }) => {
  const { showAlert } = useAlert();
  const dispatch = useDispatch();
  const { dailySummary } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);
  
  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState('water');
  const [stepsPermission, setStepsPermission] = useState(true);

  useEffect(() => {
    checkPermissionStatus();
  }, []);

  const checkPermissionStatus = async () => {
    const active = await stepSensorService.checkPermissions();
    setStepsPermission(active);
  };

  const handleStepsPress = async () => {
    const active = await stepSensorService.checkPermissions();
    if (!active) {
      const granted = await stepSensorService.requestPermissions();
      setStepsPermission(granted);
      if (granted) {
        stepSensorService.startTracking(dispatch, token, dailySummary.steps || 0);
      }
    } else {
      showAlert({
        type: 'success',
        title: 'Steps Sensor Status',
        message: 'Steps Sensor is currently active and counting steps automatically in the background.'
      });
    }
  };

  const openModal = (type) => {
    setModalType(type);
    setModalVisible(true);
  };

  const TrackItem = ({ icon: Icon, title, subtitle, color, onPress, rightElement }) => (
    <TouchableOpacity style={styles.trackCard} onPress={onPress}>
      <View style={[styles.iconBox, { backgroundColor: `${color}15` }]}>
        <Icon color={color} size={24} />
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardSubtitle}>{subtitle}</Text>
      </View>
      {rightElement || <Plus color={COLORS.textMuted} size={20} />}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Track Progress</Text>
        <Text style={styles.subtitle}>Keep your metabolic profile up to date</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionLabel}>Nutrition & Hydration</Text>
        
        <TrackItem 
          icon={Utensils} 
          title="Food Log" 
          subtitle="Add meals for macro breakdown" 
          color="#F59E0B"
          onPress={() => navigation.navigate('FoodLog')}
        />
        <TouchableOpacity 
          style={styles.historyLink}
          onPress={() => navigation.navigate('MealHistory')}
        >
          <Text style={styles.historyLinkText}>View meal history & trends</Text>
          <ChevronRight color={COLORS.primary} size={16} />
        </TouchableOpacity>

        <TrackItem 
          icon={Droplets} 
          title="Hydration" 
          subtitle="Track daily water intake" 
          color="#3B82F6"
          onPress={() => openModal('water')}
        />

        <Text style={[styles.sectionLabel, { marginTop: SPACING.xl }]}>Daily Vitals</Text>

        <TrackItem 
          icon={Scale} 
          title="Weight" 
          subtitle="Log your morning weight" 
          color="#10B981"
          onPress={() => openModal('weight')}
        />
        <TouchableOpacity 
          style={styles.historyLink}
          onPress={() => navigation.navigate('WeightHistory')}
        >
          <Text style={styles.historyLinkText}>View weight history & trends</Text>
          <ChevronRight color={COLORS.primary} size={16} />
        </TouchableOpacity>

        <TrackItem 
          icon={Moon} 
          title="Sleep" 
          subtitle={dailySummary.sleep > 0 ? `${dailySummary.sleep} hours detected today` : "Sleep sensor active • Tap to adjust manually"} 
          color="#8B5CF6"
          onPress={() => openModal('sleep')}
        />

        <View style={[styles.trackCard, { padding: 0, paddingRight: 16 }]}>
          <TouchableOpacity 
            style={[styles.cardMainArea, { padding: 16 }]} 
            onPress={handleStepsPress}
          >
            <View style={[styles.iconBox, { backgroundColor: '#EC489915' }]}>
              <Footprints color="#EC4899" size={24} />
            </View>
            <View style={styles.cardInfo}>
              <Text style={styles.cardTitle}>Steps</Text>
              <Text style={styles.cardSubtitle}>{`${dailySummary.steps || 0} steps counted today`}</Text>
            </View>
          </TouchableOpacity>
          
          <TouchableOpacity 
            onPress={handleStepsPress} 
            style={[
              styles.statusPill, 
              { backgroundColor: stepsPermission ? '#EF444415' : '#6B728015' }
            ]}
          >
            <Text style={[
              styles.statusText, 
              { color: stepsPermission ? '#EF4444' : '#6B7280' }
            ]}>
              {stepsPermission ? 'Active' : 'Enable'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.recentLogs}>
          <Text style={styles.recentTitle}>Recent Entries</Text>
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No entries for today yet.</Text>
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      <TouchableOpacity 
        style={styles.fab}
        onPress={() => navigation.navigate('FoodLog')}
      >
        <Camera color="#fff" size={28} />
      </TouchableOpacity>

      <QuickAddModal 
        visible={modalVisible} 
        onClose={() => setModalVisible(false)}
        type={modalType}
        onSaveSuccess={() => {
          // Refresh logic if needed
          showAlert({
            type: 'success',
            title: 'Success',
            message: `${modalType.charAt(0).toUpperCase() + modalType.slice(1)} logged successfully!`
          });
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  title: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '900',
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 16,
    marginTop: 4,
  },
  content: {
    paddingHorizontal: SPACING.lg,
  },
  sectionLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: SPACING.md,
  },
  trackCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    padding: SPACING.lg,
    borderRadius: 0,
    alignItems: 'center',
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardMainArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 0,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.lg,
  },
  cardInfo: {
    flex: 1,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  cardSubtitle: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  historyLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
    marginTop: -4,
    gap: 4,
  },
  historyLinkText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  recentLogs: {
    marginTop: SPACING.xl,
  },
  recentTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: SPACING.md,
  },
  emptyState: {
    backgroundColor: COLORS.surface,
    padding: SPACING.xl,
    borderRadius: 0,
    alignItems: 'center',
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 14,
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
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
});

export default TrackingScreen;
