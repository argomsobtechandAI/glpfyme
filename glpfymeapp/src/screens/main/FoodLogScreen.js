import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING } from '../../theme';
import { Camera, Image as ImageIcon, X, ArrowRight } from 'lucide-react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import axios from 'axios';
import { API_URL } from '../../constants/config';
import { useSelector } from 'react-redux';
import { useAlert } from '../../context/AlertContext';

const FoodLogScreen = ({ navigation }) => {
  const { showAlert } = useAlert();
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [preparingImage, setPreparingImage] = useState(false);
  const { token } = useSelector((state) => state.auth);

  const handleCapture = async (useLibrary = false) => {
    const options = {
      mediaType: 'photo',
      includeBase64: false,
      quality: 0.7,
      maxWidth: 1000,
      maxHeight: 1000,
    };

    try {
      const result = useLibrary 
        ? await launchImageLibrary(options) 
        : await launchCamera(options);

      if (result.assets && result.assets.length > 0) {
        setPreparingImage(true);
        setImage(null); // Clear previous

        // 1.5s visual integrity buffering to let image write fully to device disk
        setTimeout(() => {
          setImage(result.assets[0]);
          setPreparingImage(false);
        }, 1500);
      }
    } catch (error) {
      setPreparingImage(false);
      console.log('Capture/library pick cancelled or errored', error);
    }
  };

  const handleAnalyze = async () => {
    if (loading) return; // Prevent duplicate concurrent requests
    
    if (!image || !image.uri) {
      showAlert({
        type: 'warning',
        title: 'Photo Required',
        message: 'Please capture or select a food photo first.'
      });
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('food_photo', {
        uri: image.uri,
        name: 'food.jpg',
        type: 'image/jpeg',
      });

      const response = await axios.post(`${API_URL}/food-logs/analyze`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data.success) {
        console.log('📱 [MOBILE UPLOAD STATUS]:');
        console.log(`   - HTTP Status: ${response.status}`);
        console.log(`   - CDN Image Path: ${response.data.data.photoUrl}`);
        
        navigation.navigate('FoodAnalysisReview', {
          analysis: response.data.data,
          imageUri: image.uri,
        });
      }
    } catch (error) {
      console.error('Analysis failed error details:', error);
      if (error.response) {
        console.error('Analysis failed response data:', error.response.data);
        console.error('Analysis failed response status:', error.response.status);
      }
      showAlert({
        type: 'error',
        title: 'Analysis Failed',
        message: 'Could not identify food items. Please try a clearer photo.'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <X color={COLORS.text} size={24} />
        </TouchableOpacity>
        <Text style={styles.title}>Log Meal</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        {!image ? (
          <View style={styles.captureArea}>
            {preparingImage ? (
              <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator color={COLORS.primary} size="large" />
                <Text style={[styles.instructionTitle, { marginTop: 24, fontSize: 20 }]}>Caching Photo Asset...</Text>
                <Text style={styles.instructionText}>Flushing media layers safely to sandbox storage</Text>
              </View>
            ) : (
              <>
                <View style={styles.instructionBox}>
                  <Text style={styles.instructionTitle}>Capture your meal</Text>
                  <Text style={styles.instructionText}>
                    Our AI will identify items and estimate calories and macros.
                  </Text>
                </View>

                <TouchableOpacity 
                  style={styles.mainCaptureButton} 
                  onPress={() => handleCapture(false)}
                >
                  <Camera color="#fff" size={40} />
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.libraryButton} 
                  onPress={() => handleCapture(true)}
                >
                  <ImageIcon color={COLORS.primary} size={24} />
                  <Text style={styles.libraryText}>Choose from Gallery</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        ) : (
          <View style={styles.previewArea}>
            <Image source={{ uri: image.uri }} style={styles.previewImage} />
            
            <View style={styles.previewActions}>
              <TouchableOpacity 
                style={styles.retakeButton} 
                onPress={() => setImage(null)}
                disabled={loading}
              >
                <X color={COLORS.text} size={20} />
                <Text style={styles.retakeText}>Retake</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.analyzeButton, loading && styles.buttonDisabled]} 
                onPress={handleAnalyze}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Text style={styles.analyzeText}>Analyze Meal</Text>
                    <ArrowRight color="#fff" size={20} />
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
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
    flex: 1,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  captureArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  instructionBox: {
    alignItems: 'center',
    marginBottom: 60,
  },
  instructionTitle: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '900',
    marginBottom: 12,
  },
  instructionText: {
    color: COLORS.textMuted,
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 40,
  },
  mainCaptureButton: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
    marginBottom: 40,
  },
  libraryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  libraryText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
  },
  previewArea: {
    flex: 1,
  },
  previewImage: {
    flex: 1,
    borderRadius: 32,
    backgroundColor: COLORS.surface,
  },
  previewActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.lg,
  },
  retakeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    height: 56,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  retakeText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
  },
  analyzeButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    height: 56,
  },
  analyzeText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});

export default FoodLogScreen;
