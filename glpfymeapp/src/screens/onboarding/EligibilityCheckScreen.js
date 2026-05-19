import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { COLORS, SPACING } from '../../theme';
import { CheckCircle2, XCircle, ChevronRight, Activity } from 'lucide-react-native';
import { setEligibility } from '../../store/slices/userSlice';

const EligibilityCheckScreen = ({ navigation }) => {
  const { eligibility } = useSelector((state) => state.user);
  const dispatch = useDispatch();

  const isEligible = eligibility === 'eligible';

  const handleFinish = () => {
    // If eligible, move to dashboard (Main Stack)
    // The RootNavigator will automatically switch to Main because eligibility is no longer 'pending'
    dispatch(setEligibility('completed'));
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.iconContainer}>
          {isEligible ? (
            <CheckCircle2 color={COLORS.success} size={100} />
          ) : (
            <XCircle color={COLORS.error} size={100} />
          )}
        </View>

        <View style={styles.textContainer}>
          <Text style={styles.title}>
            {isEligible ? 'You are Eligible!' : 'Action Required'}
          </Text>
          <Text style={styles.subtitle}>
            {isEligible 
              ? 'Our AI has analyzed your vitals. You are a perfect candidate for the GLPFYME program.' 
              : 'Based on your blood report, we need a consultation before proceeding with the full program.'}
          </Text>
        </View>

        <View style={styles.statsContainer}>
          <Text style={styles.sectionTitle}>Key Findings</Text>
          <View style={styles.statRow}>
            <Activity color={COLORS.primary} size={20} />
            <Text style={styles.statLabel}>Metabolic Health</Text>
            <Text style={styles.statValue}>Optimal</Text>
          </View>
          <View style={styles.statRow}>
            <Activity color={COLORS.primary} size={20} />
            <Text style={styles.statLabel}>Lipid Profile</Text>
            <Text style={styles.statValue}>Healthy</Text>
          </View>
          <View style={styles.statRow}>
            <Activity color={COLORS.primary} size={20} />
            <Text style={styles.statLabel}>Nutrient Levels</Text>
            <Text style={styles.statValue}>Trace Deficit</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.button} onPress={handleFinish}>
          <Text style={styles.buttonText}>
            {isEligible ? 'Enter Dashboard' : 'Schedule Consultation'}
          </Text>
          <ChevronRight color="#fff" size={20} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingTop: 80,
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: SPACING.xl,
  },
  textContainer: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 24,
  },
  statsContainer: {
    width: '100%',
    backgroundColor: COLORS.surface,
    padding: SPACING.lg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: SPACING.md,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  statLabel: {
    flex: 1,
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: SPACING.sm,
  },
  statValue: {
    color: COLORS.success,
    fontWeight: '700',
  },
  footer: {
    padding: SPACING.lg,
    paddingBottom: 40,
  },
  button: {
    backgroundColor: COLORS.primary,
    padding: SPACING.md,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginRight: 8,
  },
});

export default EligibilityCheckScreen;
