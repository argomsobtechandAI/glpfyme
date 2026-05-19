import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { 
  CheckCircle2, 
  AlertOctagon, 
  AlertTriangle, 
  Info 
} from 'lucide-react-native';
import { COLORS, SPACING } from '../theme';

const { width } = Dimensions.get('window');

const CustomAlert = ({
  visible,
  type = 'info', // 'success', 'error', 'warning', 'info'
  title,
  message,
  onClose,
  confirmText = 'OK',
  cancelText,
  onConfirm,
}) => {
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 0.8,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  if (!visible) return null;

  const getAlertConfig = () => {
    switch (type) {
      case 'success':
        return {
          icon: CheckCircle2,
          color: '#10B981',
          bgLight: 'rgba(16, 185, 129, 0.1)',
        };
      case 'error':
        return {
          icon: AlertOctagon,
          color: '#EF4444',
          bgLight: 'rgba(239, 68, 68, 0.1)',
        };
      case 'warning':
        return {
          icon: AlertTriangle,
          color: '#F59E0B',
          bgLight: 'rgba(245, 158, 11, 0.1)',
        };
      case 'info':
      default:
        return {
          icon: Info,
          color: COLORS.primary,
          bgLight: 'rgba(225, 29, 72, 0.1)',
        };
    }
  };

  const config = getAlertConfig();
  const IconComponent = config.icon;

  const handleConfirm = () => {
    if (onConfirm) {
      onConfirm();
    } else if (onClose) {
      onClose();
    }
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]} />
        
        <Animated.View 
          style={[
            styles.alertBox, 
            { 
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }] 
            }
          ]}
        >
          {/* Top Status Border line */}
          <View style={[styles.statusBar, { backgroundColor: config.color }]} />

          <View style={styles.contentContainer}>
            {/* Status Icon */}
            <View style={[styles.iconBox, { backgroundColor: config.bgLight }]}>
              <IconComponent color={config.color} size={32} />
            </View>

            {/* Alert Title */}
            {title ? <Text style={styles.title}>{title}</Text> : null}

            {/* Alert Message */}
            {message ? <Text style={styles.message}>{message}</Text> : null}
          </View>

          {/* Action Buttons */}
          <View style={styles.btnRow}>
            {cancelText ? (
              <TouchableOpacity 
                style={[styles.btn, styles.cancelBtn]} 
                onPress={onClose}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelBtnText}>{cancelText}</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity 
              style={[styles.btn, styles.confirmBtn, { backgroundColor: config.color }]} 
              onPress={handleConfirm}
              activeOpacity={0.8}
            >
              <Text style={styles.confirmBtnText}>{confirmText}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
  },
  alertBox: {
    width: Math.min(width - 40, 340),
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  statusBar: {
    height: 4,
    width: '100%',
  },
  contentContainer: {
    alignItems: 'center',
    paddingTop: 32,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    color: COLORS.textMuted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    textAlign: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: 16,
    gap: 12,
  },
  btn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelBtnText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
  confirmBtn: {
    // Background color is handled inline based on the alert type
  },
  confirmBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default CustomAlert;
