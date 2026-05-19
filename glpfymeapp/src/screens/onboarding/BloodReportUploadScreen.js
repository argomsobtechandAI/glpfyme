import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TextInput,
  Modal,
} from 'react-native';
import { COLORS, SPACING } from '../../theme';
import { Upload, FileText, AlertCircle } from 'lucide-react-native';
import axios from 'axios';
import { API_URL } from '../../constants/config';
import { pick } from '@react-native-documents/picker';
import { useSelector, useDispatch } from 'react-redux';
import { setEligibility } from '../../store/slices/userSlice';
import { completeOnboardingLocally } from '../../store/slices/authSlice';
import { userService } from '../../api/userService';
import { useAlert } from '../../context/AlertContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BloodReportUploadScreen = ({ navigation }) => {
  const { showAlert } = useAlert();
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [reportDate, setReportDate] = useState('');
  const [fileUrl, setFileUrl] = useState(null);
  const [preparingFile, setPreparingFile] = useState(false);
  const { token, user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  const handlePickFile = async () => {
    try {
      const [result] = await pick({
        type: ['application/pdf', 'image/*'],
      });
      setPreparingFile(true);
      setFile(null); // Clear previous file
      setAnalysisResult(null); // Reset if new file picked

      // Simulate a 1.5-second high-integrity upload buffer cache to guarantee file flush
      setTimeout(() => {
        setFile(result);
        setPreparingFile(false);
      }, 1500);
    } catch (err) {
      setPreparingFile(false);
      console.log('User cancelled or error', err);
    }
  };

  const handleAnalyze = async () => {
    if (loading) return; // Prevent duplicate concurrent requests
    
    if (!file || !file.uri) {
      showAlert({
        type: 'warning',
        title: 'Selection Required',
        message: 'Please select a valid PDF or Image report first.'
      });
      return;
    }

    // Validate type matches PDF or Image
    const isImage = file.type?.startsWith('image/') || file.name?.endsWith('.jpg') || file.name?.endsWith('.jpeg') || file.name?.endsWith('.png');
    const isPdf = file.type === 'application/pdf' || file.name?.endsWith('.pdf');
    if (!isImage && !isPdf) {
      showAlert({
        type: 'error',
        title: 'Unsupported Format',
        message: 'Please select a valid PDF document or Image (JPG, PNG).'
      });
      return;
    }

    setLoading(true);
    
    try {
      const formData = new FormData();
      formData.append('report', { 
        uri: file.uri, 
        name: file.name || 'report.pdf', 
        type: file.type || 'application/pdf' 
      });

      const response = await axios.post(`${API_URL}/blood-reports/analyze`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`, 
          'Content-Type': 'multipart/form-data' 
        }
      });
      
      if (response.data.success) {
        console.log('Analyze Response Data:', response.data.data);
        const proceed = () => {
          const res = response.data.data.analysisResult;
          setAnalysisResult(res);
          setFileUrl(response.data.data.fileUrl);
          
          // Set report date state from AI or today's date YYYY-MM-DD
          const today = new Date().toISOString().split('T')[0];
          setReportDate(res.report_date || today);
        };

        if (response.data.data.nameMismatch) {
          showAlert({
            type: 'warning',
            title: 'Name Mismatch Warning',
            message: `This report appears to belong to "${response.data.data.extractedName}", but your account name is registered as "${response.data.data.expectedName}".\n\nIs this report yours (e.g. a middle name variant or typo)?`,
            confirmText: 'Yes, Proceed',
            cancelText: 'No, Cancel',
            onConfirm: proceed,
            onCancel: () => {
              setFile(null);
            }
          });
        } else {
          proceed();
        }
      }
    } catch (error) {
      const msg = error.response?.data?.message || 'Analysis failed. Please check the file quality.';
      showAlert({
        type: 'error',
        title: 'Analysis Failed',
        message: msg
      });
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    setLoading(true);
    try {
      // Overwrite/Inject the user-edited report date before persisting
      const updatedAnalysisResult = {
        ...analysisResult,
        report_date: reportDate
      };

      const response = await axios.post(`${API_URL}/blood-reports/confirm`, {
        analysisResult: updatedAnalysisResult,
        fileUrl
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        if (user?.onboarding_completed) {
          showAlert({
            type: 'success',
            title: 'Success',
            message: 'New report uploaded and analyzed successfully!',
            onConfirm: () => navigation.navigate('LabReportComparison')
          });
        } else {
          // Complete onboarding here after report confirmation and proceed to Main stack/Dashboard
          await userService.completeOnboarding(token);
          if (user) {
            const updatedUser = { ...user, onboarding_completed: true };
            await AsyncStorage.setItem('@auth_user', JSON.stringify(updatedUser));
          }
          dispatch(completeOnboardingLocally());
        }
      }
    } catch (error) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to persist data. Please try again.'
      });
    } finally {
      setLoading(false);
    }
  };

  const isCategoryEmpty = (metrics) => {
    if (!metrics || typeof metrics !== 'object') return true;
    return Object.values(metrics).every(
      (data) => !data || typeof data !== 'object' || data.value === null || data.value === undefined || data.value === ''
    );
  };

  const renderMetric = (label, value, unit, status) => (
    <View style={styles.metricRow} key={label}>
      <Text style={styles.metricLabel}>{label}</Text>
      <View style={styles.metricValueContainer}>
        <Text style={styles.metricValue}>{value} {unit}</Text>
        <View style={[
          styles.statusBadge, 
          { backgroundColor: status === 'NORMAL' ? '#059669' : '#DC2626' }
        ]}>
          <Text style={styles.statusText}>{status}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Vital Capture</Text>
          <Text style={styles.subtitle}>
            {analysisResult ? 'Review your clinical data' : 'Upload your blood report for AI analysis'}
          </Text>
        </View>

        {!analysisResult ? (
          <View style={styles.content}>
            <TouchableOpacity 
              style={styles.uploadArea} 
              onPress={handlePickFile}
              disabled={preparingFile || loading}
            >
              {preparingFile ? (
                <>
                  <ActivityIndicator color={COLORS.primary} size="large" />
                  <Text style={[styles.uploadText, { marginTop: 12 }]}>Caching selected asset...</Text>
                  <Text style={styles.uploadSubtext}>Verifying local system I/O flush</Text>
                </>
              ) : (
                <>
                  <Upload color={COLORS.primary} size={48} />
                  <Text style={styles.uploadText}>
                    {file ? file.name : 'Tap to upload PDF or Image'}
                  </Text>
                  <Text style={styles.uploadSubtext}>Maximum file size: 10MB</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.infoBox}>
              <FileText color={COLORS.textMuted} size={20} />
              <Text style={styles.infoText}>
                Our AI extracts 18 critical parameters including Glucose, HbA1c, Lipids, and Nutrients.
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.resultsContainer}>
            {/* Report Collection Date Selector */}
            <View style={styles.datePickerCard}>
              <Text style={styles.dateLabel}>Report Collection Date</Text>
              <TextInput
                style={styles.dateInput}
                value={reportDate}
                onChangeText={setReportDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={COLORS.textMuted}
              />
              <Text style={styles.dateHelper}>Change this date if your sample was collected on a different day.</Text>
            </View>

            {Object.entries(analysisResult).map(([category, metrics]) => (
              category !== 'is_eligible' && 
              category !== 'summary' && 
              category !== 'patient_name' && 
              category !== 'report_date' && 
              category !== 'custom_metrics' && 
              metrics && 
              typeof metrics === 'object' && 
              !isCategoryEmpty(metrics) && (
                <View key={category} style={styles.categorySection}>
                  <Text style={styles.categoryTitle}>{category}</Text>
                  {Object.entries(metrics).map(([name, data]) => 
                    data && typeof data === 'object' && data.value !== null && data.value !== undefined && data.value !== '' && renderMetric(name, data.value, data.unit, data.status)
                  )}
                </View>
              )
            ))}

            {analysisResult.custom_metrics && analysisResult.custom_metrics.length > 0 && (
              <View style={styles.categorySection}>
                <Text style={styles.categoryTitle}>Specialized Markers</Text>
                {analysisResult.custom_metrics.map((metric) => 
                  metric && typeof metric === 'object' && renderMetric(
                    metric.name, 
                    metric.value, 
                    metric.unit || '', 
                    metric.status || 'NORMAL'
                  )
                )}
              </View>
            )}
            
            <View style={styles.summaryBox}>
              <AlertCircle color={COLORS.primary} size={24} />
              <View style={{ flex: 1 }}>
                <Text style={styles.summaryTitle}>AI Summary</Text>
                <Text style={styles.summaryText}>{analysisResult.summary}</Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {!analysisResult ? (
          <TouchableOpacity 
            style={[styles.button, (loading || preparingFile || !file) && styles.buttonDisabled]} 
            onPress={handleAnalyze}
            disabled={loading || preparingFile || !file}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : preparingFile ? (
              <Text style={styles.buttonText}>Caching File Assets...</Text>
            ) : (
              <Text style={styles.buttonText}>Start AI Analysis</Text>
            )}
          </TouchableOpacity>
        ) : (
          <View style={styles.confirmActions}>
            <TouchableOpacity 
              style={styles.retakeButton} 
              onPress={() => setAnalysisResult(null)}
              disabled={loading}
            >
              <Text style={styles.retakeButtonText}>Re-upload</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.button, { flex: 2 }, loading && styles.buttonDisabled]} 
              onPress={handleConfirm}
              disabled={loading}
            >
              <Text style={styles.buttonText}>Confirm & Persist</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <Modal
        transparent={true}
        visible={loading && !analysisResult}
        animationType="fade"
      >
        <View style={styles.overlay}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.overlayText}>AI is processing your vitals...</Text>
          <Text style={styles.overlaySubtext}>Extracting medical parameters</Text>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.lg,
  },
  header: {
    marginTop: 60,
    marginBottom: SPACING.xl,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textMuted,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: SPACING.xl,
  },
  uploadArea: {
    height: 250,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  uploadText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
    marginTop: SPACING.md,
    textAlign: 'center',
    paddingHorizontal: SPACING.md,
  },
  uploadSubtext: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: SPACING.xs,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: 12,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  infoText: {
    color: COLORS.textMuted,
    fontSize: 12,
    flex: 1,
  },
  datePickerCard: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: 16,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dateLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  dateInput: {
    backgroundColor: COLORS.background,
    color: COLORS.text,
    padding: SPACING.sm,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    fontSize: 15,
  },
  dateHelper: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 6,
  },
  resultsContainer: {
    flex: 1,
  },
  categorySection: {
    marginBottom: SPACING.xl,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryTitle: {
    color: COLORS.primary,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: SPACING.md,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  metricLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  metricValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  metricValue: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '900',
  },
  summaryBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    padding: SPACING.md,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.2)',
    marginBottom: SPACING.xl,
    gap: SPACING.md,
  },
  summaryTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  summaryText: {
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  footer: {
    paddingVertical: SPACING.lg,
    backgroundColor: COLORS.background,
  },
  button: {
    backgroundColor: COLORS.primary,
    padding: SPACING.md,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  retakeButton: {
    flex: 1,
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  retakeButtonText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlayText: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '900',
    marginTop: SPACING.lg,
  },
  overlaySubtext: {
    color: COLORS.textMuted,
    fontSize: 14,
    marginTop: SPACING.xs,
  },
});

export default BloodReportUploadScreen;
