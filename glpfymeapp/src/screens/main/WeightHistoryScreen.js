import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING } from '../../theme';
import { ChevronLeft, Scale, TrendingDown, TrendingUp, Minus } from 'lucide-react-native';
import axios from 'axios';
import { API_URL } from '../../constants/config';
import { useSelector } from 'react-redux';
import { format } from 'date-fns';

const WeightHistoryScreen = ({ navigation }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const { token } = useSelector((state) => state.auth);

  useEffect(() => {
    fetchWeightHistory();
  }, []);

  const fetchWeightHistory = async () => {
    try {
      const response = await axios.get(`${API_URL}/vitals/weight-history`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        setHistory(response.data.data);
      }
    } catch (error) {
      console.log('Error fetching weight history:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTrend = (current, previous) => {
    if (!previous) return { icon: Minus, color: COLORS.textMuted, text: 'No change' };
    const diff = current - previous;
    if (diff < 0) return { icon: TrendingDown, color: '#10B981', text: `${Math.abs(diff).toFixed(1)}kg decrease` };
    if (diff > 0) return { icon: TrendingUp, color: '#EF4444', text: `${diff.toFixed(1)}kg increase` };
    return { icon: Minus, color: COLORS.textMuted, text: 'Stable' };
  };

  const renderItem = ({ item, index }) => {
    const previous = history[index + 1]?.weight_kg;
    const trend = getTrend(item.weight_kg, previous);

    return (
      <View style={styles.historyCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.weightValue}>{item.weight_kg}<Text style={styles.unit}> kg</Text></Text>
          <Text style={styles.dateText}>{format(new Date(item.logged_at), 'MMM dd, yyyy')}</Text>
        </View>
        <View style={styles.trendRow}>
          <trend.icon color={trend.color} size={16} />
          <Text style={[styles.trendText, { color: trend.color }]}>{trend.text}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <ChevronLeft color={COLORS.text} size={24} />
        </TouchableOpacity>
        <Text style={styles.title}>Weight History</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={history}
          renderItem={renderItem}
          keyExtractor={(item) => item.logged_at}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Scale color={COLORS.textMuted} size={48} />
              <Text style={styles.emptyText}>No weight data logged yet.</Text>
            </View>
          }
        />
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
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 0,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  listContent: {
    padding: SPACING.lg,
  },
  historyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 0,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 8,
  },
  weightValue: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.text,
  },
  unit: {
    fontSize: 16,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  dateText: {
    fontSize: 14,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trendText: {
    fontSize: 13,
    fontWeight: '700',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 100,
  },
  emptyText: {
    marginTop: 16,
    color: COLORS.textMuted,
    fontSize: 16,
    fontWeight: '600',
  },
});

export default WeightHistoryScreen;
