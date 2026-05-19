import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  TouchableOpacity,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LineChart } from 'react-native-chart-kit';
import { COLORS, SPACING } from '../../theme';
import { 
  ArrowLeft, ArrowUp, ArrowDown, Activity, Upload, Trash2,
  Heart, Shield, Droplets, Droplet, FlaskConical, Percent,
  TrendingUp, TrendingDown, Zap, Layers, ShieldAlert, ShieldCheck,
  Eye, FileText, Sun, Sparkles, Thermometer
} from 'lucide-react-native';

const CategoryIcon = ({ id, color, size = 18 }) => {
  switch (id) {
    case 'Metabolic': return <Activity color={color} size={size} />;
    case 'Lipid': return <Heart color={color} size={size} />;
    case 'Liver': return <Shield color={color} size={size} />;
    case 'Kidney': return <Droplets color={color} size={size} />;
    case 'Nutrients': return <FlaskConical color={color} size={size} />;
    default: return <Activity color={color} size={size} />;
  }
};

const MetricIcon = ({ id, color, size = 15 }) => {
  switch (id) {
    case 'glucose': return <Activity color={color} size={size} />;
    case 'hba1c': return <Percent color={color} size={size} />;
    case 'cholesterol': return <Heart color={color} size={size} />;
    case 'hdl': return <TrendingUp color={color} size={size} />;
    case 'ldl': return <TrendingDown color={color} size={size} />;
    case 'triglycerides': return <Zap color={color} size={size} />;
    case 'vldl': return <Layers color={color} size={size} />;
    case 'sgot': return <ShieldAlert color={color} size={size} />;
    case 'sgpt': return <ShieldCheck color={color} size={size} />;
    case 'ggt': return <Shield color={color} size={size} />;
    case 'bilirubin': return <Eye color={color} size={size} />;
    case 'creatinine': return <Droplet color={color} size={size} />;
    case 'urea': return <Droplets color={color} size={size} />;
    case 'uric_acid': return <FileText color={color} size={size} />;
    case 'calcium': return <Sparkles color={color} size={size} />;
    case 'vitamin_d': return <Sun color={color} size={size} />;
    case 'vitamin_b12': return <Sparkles color={color} size={size} />;
    case 'tsh': return <Thermometer color={color} size={size} />;
    default: return <Activity color={color} size={size} />;
  }
};

import { useSelector } from 'react-redux';
import { userService } from '../../api/userService';
import { useFocusEffect } from '@react-navigation/native';

const { width } = Dimensions.get('window');

const METRICS_LIST = [
  { id: 'glucose', name: 'Glucose', category: 'Metabolic' },
  { id: 'hba1c', name: 'HbA1c', category: 'Metabolic' },
  { id: 'cholesterol', name: 'Cholesterol', category: 'Lipid' },
  { id: 'hdl', name: 'HDL', category: 'Lipid' },
  { id: 'ldl', name: 'LDL', category: 'Lipid' },
  { id: 'triglycerides', name: 'Triglycerides', category: 'Lipid' },
  { id: 'vldl', name: 'VLDL', category: 'Lipid' },
  { id: 'sgot', name: 'SGOT', category: 'Liver' },
  { id: 'sgpt', name: 'SGPT', category: 'Liver' },
  { id: 'ggt', name: 'GGT', category: 'Liver' },
  { id: 'bilirubin', name: 'Bilirubin', category: 'Liver' },
  { id: 'creatinine', name: 'Creatinine', category: 'Kidney' },
  { id: 'urea', name: 'Urea', category: 'Kidney' },
  { id: 'uric_acid', name: 'Uric Acid', category: 'Kidney' },
  { id: 'calcium', name: 'Calcium', category: 'Nutrients' },
  { id: 'vitamin_d', name: 'Vitamin D', category: 'Nutrients' },
  { id: 'vitamin_b12', name: 'Vitamin B12', category: 'Nutrients' },
  { id: 'tsh', name: 'TSH (Thyroid)', category: 'Nutrients' },
];

const CATEGORIES = [
  { id: 'Metabolic', name: 'Metabolic' },
  { id: 'Lipid', name: 'Lipid Profile' },
  { id: 'Liver', name: 'Liver Function' },
  { id: 'Kidney', name: 'Kidney Function' },
  { id: 'Nutrients', name: 'Nutrients & Thyroid' },
];

const LabReportComparisonScreen = ({ navigation }) => {
  const { token } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState([]);
  const [reports, setReports] = useState([]);
  const [deletingId, setDeletingId] = useState(null);
  const [selectedMetric, setSelectedMetric] = useState(METRICS_LIST[0]);
  const [selectedCategory, setSelectedCategory] = useState('Metabolic');
  const [activeRange, setActiveRange] = useState('All'); // 'All', '3M', '6M', '1Y'

  const handleCategoryChange = (categoryId) => {
    setSelectedCategory(categoryId);
    const firstMetricOfCat = METRICS_LIST.find(m => m.category === categoryId);
    if (firstMetricOfCat) {
      setSelectedMetric(firstMetricOfCat);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchHistory();
      fetchReports();
    }, [])
  );

  const fetchHistory = async () => {
    try {
      const res = await userService.getHealthMetricsHistory(token);
      if (res.success && res.data) {
        setHistory(res.data);
      }
    } catch (error) {
      console.log('Error fetching metrics history:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchReports = async () => {
    try {
      const res = await userService.getMyReports(token);
      if (res.success && res.data) {
        setReports(res.data);
      }
    } catch (error) {
      console.log('Error fetching reports:', error);
    }
  };

  const handleDeleteReport = async (reportId) => {
    Alert.alert(
      'Delete Report',
      'Are you sure you want to delete this blood report and all its extracted parameters? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            setDeletingId(reportId);
            try {
              const res = await userService.deleteReport(token, reportId);
              if (res.success) {
                Alert.alert('Deleted', 'Report and associated parameters deleted successfully.');
                fetchHistory(); // refresh trends
                fetchReports(); // refresh list
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete the report. Please try again.');
            } finally {
              setDeletingId(null);
            }
          }
        }
      ]
    );
  };

  const getFilteredHistory = () => {
    if (activeRange === 'All') return history;

    const limitDate = new Date();
    if (activeRange === '3M') limitDate.setMonth(limitDate.getMonth() - 3);
    else if (activeRange === '6M') limitDate.setMonth(limitDate.getMonth() - 6);
    else if (activeRange === '1Y') limitDate.setFullYear(limitDate.getFullYear() - 1);

    return history.filter(h => new Date(h.recorded_at) >= limitDate);
  };

  const getChartData = () => {
    const filteredHistory = getFilteredHistory();
    // Filter history to only records that have this metric
    const validRecords = filteredHistory.filter(h => h[selectedMetric.id] !== null && h[selectedMetric.id] !== undefined);
    
    if (validRecords.length === 0) return null;

    const labels = validRecords.map(r => {
      const d = new Date(r.recorded_at);
      return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear().toString().substr(-2)}`;
    });
    
    const data = validRecords.map(r => parseFloat(r[selectedMetric.id]));
    const unit = validRecords[0].units?.[selectedMetric.id] || '';

    return { labels, data, unit, validRecords };
  };

  const chartData = getChartData();

  const renderDelta = () => {
    if (!chartData || chartData.validRecords.length < 2) return null;

    const latest = chartData.data[chartData.data.length - 1];
    const previous = chartData.data[chartData.data.length - 2];
    const diff = latest - previous;
    const isImproved = diff <= 0; // Simplified logic: for most things, lower is better. Could customize based on metric.

    return (
      <View style={styles.deltaContainer}>
        <View style={styles.deltaBox}>
          <Text style={styles.deltaLabel}>Previous</Text>
          <Text style={styles.deltaValue}>{previous} {chartData.unit}</Text>
        </View>
        <View style={styles.deltaBox}>
          <Text style={styles.deltaLabel}>Latest</Text>
          <Text style={[styles.deltaValue, { color: COLORS.primary }]}>{latest} {chartData.unit}</Text>
        </View>
        <View style={[styles.deltaResult, { backgroundColor: isImproved ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)' }]}>
          {diff > 0 ? <ArrowUp color={COLORS.error} size={20} /> : <ArrowDown color={COLORS.success} size={20} />}
          <Text style={[styles.deltaDiffText, { color: isImproved ? COLORS.success : COLORS.error }]}>
            {Math.abs(diff).toFixed(1)} {chartData.unit}
          </Text>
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

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <ArrowLeft color={COLORS.text} size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Lab Comparisons</Text>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.navigate('BloodReportUpload')}
        >
          <Upload color={COLORS.primary} size={20} />
        </TouchableOpacity>
      </View>

      {history.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Activity color={COLORS.primary} size={48} />
          <Text style={styles.emptyTitle}>No Lab Data Found</Text>
          <Text style={styles.emptyText}>Upload your blood reports to track and compare your metrics over time.</Text>
        </View>
      ) : (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Clinical Categories Switcher */}
          <View style={styles.selectorContainer}>
            <Text style={styles.sectionTitle}>Clinical Panels</Text>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity 
                  key={cat.id}
                  style={[
                    styles.categoryTab,
                    selectedCategory === cat.id && styles.categoryTabActive
                  ]}
                  onPress={() => handleCategoryChange(cat.id)}
                >
                  <View style={styles.tabContentHorizontal}>
                    <CategoryIcon 
                      id={cat.id} 
                      color={selectedCategory === cat.id ? '#fff' : COLORS.textMuted} 
                      size={16} 
                    />
                    <Text style={[
                      styles.categoryTabText,
                      selectedCategory === cat.id && styles.categoryTabTextActive
                    ]}>
                      {cat.name}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            {/* Biomarker Sub-Tabs Grid */}
            <Text style={[styles.sectionTitle, { marginTop: SPACING.lg, marginBottom: SPACING.sm }]}>Biomarkers</Text>
            <View style={styles.biomarkerGrid}>
              {METRICS_LIST.filter(m => m.category === selectedCategory).map((metric) => (
                <TouchableOpacity 
                  key={metric.id}
                  style={[
                    styles.pill,
                    selectedMetric.id === metric.id && styles.pillActive
                  ]}
                  onPress={() => setSelectedMetric(metric)}
                >
                  <View style={styles.tabContentHorizontal}>
                    <MetricIcon 
                      id={metric.id} 
                      color={selectedMetric.id === metric.id ? '#fff' : COLORS.primary} 
                      size={13} 
                    />
                    <Text style={[
                      styles.pillText,
                      selectedMetric.id === metric.id && styles.pillTextActive
                    ]}>
                      {metric.name}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Chart Section */}
          <View style={styles.chartSection}>
            <Text style={styles.metricHeader}>{selectedMetric.name} Trend</Text>
            
            {/* Quick Date Range Filters */}
            <View style={styles.rangeContainer}>
              {[
                { id: 'All', label: 'All Time' },
                { id: '3M', label: '3 Months' },
                { id: '6M', label: '6 Months' },
                { id: '1Y', label: '1 Year' }
              ].map((range) => (
                <TouchableOpacity
                  key={range.id}
                  style={[
                    styles.rangePill,
                    activeRange === range.id && styles.rangePillActive
                  ]}
                  onPress={() => setActiveRange(range.id)}
                >
                  <Text style={[
                    styles.rangeText,
                    activeRange === range.id && styles.rangeTextActive
                  ]}>
                    {range.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {chartData ? (
              <>
                {renderDelta()}
                <View style={styles.chartWrapper}>
                  <LineChart
                    data={{
                      labels: chartData.labels,
                      datasets: [{ data: chartData.data }]
                    }}
                    width={width - SPACING.lg * 2}
                    height={250}
                    chartConfig={{
                      backgroundColor: COLORS.surface,
                      backgroundGradientFrom: COLORS.surface,
                      backgroundGradientTo: COLORS.surface,
                      decimalPlaces: 1,
                      color: (opacity = 1) => `rgba(225, 29, 72, ${opacity})`,
                      labelColor: (opacity = 1) => COLORS.textMuted,
                      style: { borderRadius: 16 },
                      propsForDots: { r: '6', strokeWidth: '2', stroke: COLORS.surface }
                    }}
                    bezier
                    style={styles.chart}
                  />
                </View>
              </>
            ) : (
              <View style={styles.noDataBox}>
                <Text style={styles.noDataText}>No historical data found for {selectedMetric.name}.</Text>
              </View>
            )}
          </View>

          {/* Uploaded Reports List Section */}
          <View style={styles.reportsSection}>
            <Text style={styles.reportsSectionTitle}>Uploaded Reports History</Text>
            {reports.length === 0 ? (
              <View style={styles.noReportsBox}>
                <Text style={styles.noReportsText}>No reports uploaded yet.</Text>
              </View>
            ) : (
              reports.map((report) => (
                <View key={report.id} style={styles.reportRow}>
                  <View style={styles.reportInfo}>
                    <Activity color={COLORS.primary} size={18} />
                    <View>
                      <Text style={styles.reportName}>
                        Report - {report.analysis_result?.report_date ? new Date(report.analysis_result.report_date).toLocaleDateString() : new Date(report.created_at).toLocaleDateString()}
                      </Text>
                      <Text style={styles.reportMeta}>
                        Status: {report.status || 'Processed'}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity 
                    style={styles.deleteButton}
                    onPress={() => handleDeleteReport(report.id)}
                    disabled={deletingId === report.id}
                  >
                    {deletingId === report.id ? (
                      <ActivityIndicator size="small" color={COLORS.error} />
                    ) : (
                      <Trash2 color={COLORS.error} size={18} />
                    )}
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>

          <View style={{ height: 100 }} />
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
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  emptyText: {
    fontSize: 15,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 22,
  },
  content: {
    flex: 1,
  },
  selectorContainer: {
    paddingVertical: SPACING.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textMuted,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  tabContentHorizontal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 0,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryTabActive: {
    backgroundColor: COLORS.text,
    borderColor: COLORS.text,
  },
  categoryTabText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  categoryTabTextActive: {
    color: '#fff',
    fontWeight: '800',
  },
  biomarkerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: SPACING.lg,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 0,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  pillTextActive: {
    color: '#fff',
  },
  chartSection: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.xl,
  },
  metricHeader: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: SPACING.lg,
  },
  deltaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    padding: SPACING.lg,
    borderRadius: 20,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  deltaBox: {
    alignItems: 'flex-start',
  },
  deltaLabel: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '600',
    marginBottom: 4,
  },
  deltaValue: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  deltaResult: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 4,
  },
  deltaDiffText: {
    fontSize: 16,
    fontWeight: '800',
  },
  chartWrapper: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    paddingVertical: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chart: {
    borderRadius: 16,
  },
  noDataBox: {
    backgroundColor: COLORS.surface,
    padding: SPACING.xl,
    borderRadius: 20,
    alignItems: 'center',
  },
  noDataText: {
    color: COLORS.textMuted,
    fontSize: 15,
  },
  reportsSection: {
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.xl,
    marginBottom: SPACING.xl,
  },
  reportsSectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  noReportsBox: {
    backgroundColor: COLORS.surface,
    padding: SPACING.lg,
    borderRadius: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  noReportsText: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  reportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: 0,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reportInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  reportName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  reportMeta: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rangeContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    padding: 4,
    borderRadius: 0,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'space-between',
  },
  rangePill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rangePillActive: {
    backgroundColor: COLORS.primary,
  },
  rangeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  rangeTextActive: {
    color: '#fff',
  },
});

export default LabReportComparisonScreen;
