import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setLoading, setAuth, setError, clearError } from '../../store/slices/authSlice';
import { setEligibility } from '../../store/slices/userSlice';
import { authService } from '../../api/authService';
import { userService } from '../../api/userService';
import { COLORS, SPACING } from '../../theme';
import { LogIn } from 'lucide-react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const dispatch = useDispatch();
  const { loading, error } = useSelector((state) => state.auth);

  useFocusEffect(
    useCallback(() => {
      dispatch(clearError());
    }, [dispatch])
  );

  const handleLogin = async () => {
    if (!email || !password) return;

    dispatch(setLoading(true));
    try {
      const result = await authService.login(email, password);
      if (result.success) {
        const token = result.data.session.access_token;
        
        // Fetch eligibility for the user
        let eligibilityData = null;
        try {
          const eligResult = await authService.getEligibility(token);
          if (eligResult.success) {
            eligibilityData = eligResult.eligibility;
            dispatch(setEligibility(eligResult.eligibility));
          }
        } catch (e) {
          console.log('Eligibility check failed, defaulting to pending');
        }
        // Fetch profile to get onboarding_completed status
        let profileData = {};
        try {
          const profileResult = await userService.getProfile(token);
          if (profileResult.success) {
            profileData = profileResult.data;
          }
        } catch (e) {
          console.log('Failed to fetch profile during login');
        }

        const fullUser = { ...result.data.user, ...profileData };

        // Save to storage
        try {
          await AsyncStorage.setItem('@auth_token', token);
          await AsyncStorage.setItem('@auth_user', JSON.stringify(fullUser));
          if (eligibilityData) {
            await AsyncStorage.setItem('@user_eligibility', JSON.stringify(eligibilityData));
          }
        } catch (e) {
          console.log('Failed to write credentials to AsyncStorage', e);
        }

        dispatch(setAuth({ 
          user: fullUser, 
          token: token
        }));
      } else {
        dispatch(setError(result.message || 'Login failed'));
      }
    } catch (err) {
      dispatch(setError(err.response?.data?.message || 'Connection error'));
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.inner}>
        <View style={styles.header}>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Sign in to continue your health journey</Text>
        </View>

        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Email Address"
            placeholderTextColor={COLORS.textMuted}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor={COLORS.textMuted}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          {error && <Text style={styles.errorText}>{error}</Text>}

          <TouchableOpacity
            style={styles.button}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.buttonText}>Sign In</Text>
                <LogIn color="#fff" size={20} style={{ marginLeft: 8 }} />
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
            <Text style={styles.linkText}>Sign Up</Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  inner: {
    flex: 1,
    padding: SPACING.lg,
    justifyContent: 'center',
  },
  header: {
    marginBottom: SPACING.xl,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textMuted,
  },
  form: {
    marginBottom: SPACING.lg,
  },
  input: {
    backgroundColor: COLORS.surface,
    color: COLORS.text,
    padding: SPACING.md,
    borderRadius: 12,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  button: {
    backgroundColor: COLORS.primary,
    padding: SPACING.md,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.md,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  errorText: {
    color: COLORS.error,
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: SPACING.xl,
  },
  footerText: {
    color: COLORS.textMuted,
  },
  linkText: {
    color: COLORS.primary,
    fontWeight: '700',
  },
});

export default LoginScreen;
