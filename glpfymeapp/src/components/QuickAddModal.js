import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { COLORS, SPACING } from '../theme';
import { X, Check, Droplets, Scale, Moon, Footprints } from 'lucide-react-native';
import axios from 'axios';
import { API_URL } from '../constants/config';
import { useSelector, useDispatch } from 'react-redux';
import { addWater, updateWeight, addSleep, updateSteps } from '../store/slices/userSlice';
import RadialDialPicker from './RadialDialPicker';
import { useAlert } from '../context/AlertContext';

const QuickAddModal = ({ visible, onClose, type, onSaveSuccess }) => {
  const { showAlert } = useAlert();
  const dispatch = useDispatch();
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);
  const { token } = useSelector((state) => state.auth);

  const config = {
    water: {
      title: 'Log Hydration',
      label: 'Drag to Select Amount (Liters)',
      placeholder: 'e.g. 0.5',
      icon: Droplets,
      color: '#3B82F6',
      endpoint: '/vitals/water',
      bodyKey: 'amount',
    },
    weight: {
      title: 'Log Weight',
      label: 'Drag to Select Weight (kg)',
      placeholder: 'e.g. 72.5',
      icon: Scale,
      color: '#10B981',
      endpoint: '/vitals/weight',
      bodyKey: 'weight',
    },
    sleep: {
      title: 'Log Sleep',
      label: 'Duration (Hours)',
      placeholder: 'e.g. 7.5',
      icon: Moon,
      color: '#8B5CF6',
      endpoint: '/vitals/sleep',
      bodyKey: 'hours',
    },
    steps: {
      title: 'Log Steps',
      label: 'Steps Count',
      placeholder: 'e.g. 5000',
      icon: Footprints,
      color: '#EC4899',
      endpoint: '/vitals/steps',
      bodyKey: 'steps',
    },
  };

  const current = config[type] || config.water;

  // Set sensible initial defaults for dials & input fields when the modal opens
  useEffect(() => {
    if (visible) {
      if (type === 'weight') {
        setValue(70);
      } else if (type === 'water') {
        setValue(0.5);
      } else if (type === 'sleep') {
        setValue('7.5');
      } else if (type === 'steps') {
        setValue('5000');
      } else {
        setValue('');
      }
    }
  }, [visible, type]);

  const handleSave = async () => {
    if (!value && value !== 0) return;
    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}${current.endpoint}`, {
        [current.bodyKey]: parseFloat(value),
        quality: type === 'sleep' ? 'Good' : undefined,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        // Update RTK state immediately
        if (type === 'water') dispatch(addWater(parseFloat(value)));
        if (type === 'weight') dispatch(updateWeight(parseFloat(value)));
        if (type === 'sleep') dispatch(addSleep(parseFloat(value)));
        if (type === 'steps') dispatch(updateSteps(parseInt(value, 10)));
        
        setValue('');
        onSaveSuccess();
        onClose();
      }
    } catch (error) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: `Failed to log ${type}. Please try again.`
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.container}
        >
          <View style={styles.content}>
            <View style={styles.header}>
              <View style={[styles.iconBox, { backgroundColor: `${current.color}15` }]}>
                <current.icon color={current.color} size={24} />
              </View>
              <Text style={styles.title}>{current.title}</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <X color={COLORS.textMuted} size={20} />
              </TouchableOpacity>
            </View>

            <View style={styles.body}>
              <Text style={styles.label}>{current.label}</Text>
              
              {type === 'weight' || type === 'water' ? (
                <RadialDialPicker
                  value={value}
                  onChange={setValue}
                  min={type === 'weight' ? 40 : 0.1}
                  max={type === 'weight' ? 200 : 15}
                  step={type === 'weight' ? 0.5 : 0.1}
                  unit={type === 'weight' ? 'kg' : 'Liters'}
                  color={current.color}
                />
              ) : (
                <TextInput
                  style={styles.input}
                  value={value.toString()}
                  onChangeText={setValue}
                  placeholder={current.placeholder}
                  keyboardType="decimal-pad"
                  autoFocus
                />
              )}
            </View>

            <TouchableOpacity 
              style={[styles.saveButton, (!value && value !== 0) && styles.buttonDisabled]}
              onPress={handleSave}
              disabled={loading || (!value && value !== 0)}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Text style={styles.saveText}>Save Entry</Text>
                  <Check color="#fff" size={20} />
                </>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: SPACING.xl,
    paddingBottom: Platform.OS === 'ios' ? 40 : SPACING.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  title: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  body: {
    marginBottom: SPACING.xl,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginBottom: 8,
    textAlign: 'center',
  },
  input: {
    backgroundColor: COLORS.background,
    height: 64,
    borderRadius: 16,
    paddingHorizontal: 20,
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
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
  buttonDisabled: {
    opacity: 0.6,
  },
  saveText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
});

export default QuickAddModal;
