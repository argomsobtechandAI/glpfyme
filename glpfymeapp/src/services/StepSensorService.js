import { Platform, PermissionsAndroid } from 'react-native';
import {
  isStepCountingSupported,
  startStepCounterUpdate,
  stopStepCounterUpdate,
} from '@dongminyu/react-native-step-counter';
import { updateSteps } from '../store/slices/userSlice';
import { userService } from '../api/userService';

class StepSensorService {
  constructor() {
    this.isTracking = false;
    this.currentSteps = 0;
    this.lastSavedSteps = 0;
    this.dispatch = null;
    this.token = null;
    this.syncTimer = null;
    this.simulatedTimer = null;
    this.currentDate = this.getTodayDateString();
    // steps at the moment we started today's session (hardware counter is cumulative)
    this.sessionBaseSteps = null;
  }

  getTodayDateString() {
    const today = new Date();
    return today.toISOString().split('T')[0];
  }

  async checkPermissions() {
    if (Platform.OS === 'android' && Platform.Version >= 29) {
      const granted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION,
      );
      return granted;
    }
    return true; // iOS handled by OS, Android < 29 no permission needed
  }

  async requestPermissions() {
    try {
      if (Platform.OS === 'android' && Platform.Version >= 29) {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION,
          {
            title: 'Physical Activity Permission',
            message:
              'GLPFYME requires access to your physical activity sensors to count your steps.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      }
      return true;
    } catch (err) {
      console.warn('Permission error:', err);
      return false;
    }
  }

  async startTracking(dispatch, token, initialSteps = 0) {
    if (this.isTracking) return;
    this.dispatch = dispatch;
    this.token = token;
    this.currentSteps = initialSteps;
    this.lastSavedSteps = initialSteps;
    this.isTracking = true;
    this.currentDate = this.getTodayDateString();
    this.sessionBaseSteps = null;

    // Request permission first (Android 10+)
    const hasPermission = await this.requestPermissions();
    if (!hasPermission) {
      console.warn('[StepSensorService] Activity recognition permission denied');
      return;
    }

    const { supported } = await isStepCountingSupported();
    if (supported) {
      this.startRealPedometer();
    } else if (__DEV__) {
      console.warn('[StepSensorService] Hardware pedometer unavailable – using simulator (DEV only)');
      this.startSimulator();
    } else {
      console.error('[StepSensorService] Pedometer hardware not available on this device');
    }
  }

  startRealPedometer() {
    // startStepCounterUpdate fires a callback on every new step batch
    // It provides cumulative steps since the sensor was last reset (usually since boot).
    // We record the first value as our base so we get today's delta only.
    startStepCounterUpdate(new Date(), data => {
      const today = this.getTodayDateString();

      // Midnight reset
      if (today !== this.currentDate) {
        this.currentDate = today;
        this.sessionBaseSteps = null;
        this.lastSavedSteps = 0;
      }

      const raw = data.steps ?? 0;

      // First callback of this session → lock in the base
      if (this.sessionBaseSteps === null) {
        this.sessionBaseSteps = raw;
      }

      const stepsToday = raw - this.sessionBaseSteps;
      this.currentSteps = Math.max(0, stepsToday);

      if (this.dispatch) {
        this.dispatch(updateSteps(this.currentSteps));
      }
      this.scheduleSync();
    });
    console.log('[StepSensorService] Native step counter started');
  }

  startSimulator() {
    if (this.simulatedTimer) clearInterval(this.simulatedTimer);
    this.simulatedTimer = setInterval(() => {
      const today = this.getTodayDateString();
      if (today !== this.currentDate) {
        this.currentDate = today;
        this.currentSteps = 0;
        this.lastSavedSteps = 0;
        if (this.dispatch) this.dispatch(updateSteps(0));
        return;
      }
      const stepDelta = Math.floor(Math.random() * 8) + 2;
      this.currentSteps += stepDelta;
      if (this.dispatch) this.dispatch(updateSteps(this.currentSteps));
      this.scheduleSync();
    }, 8000);
  }

  stopTracking() {
    this.isTracking = false;
    try {
      stopStepCounterUpdate();
    } catch (_) {}
    if (this.simulatedTimer) {
      clearInterval(this.simulatedTimer);
      this.simulatedTimer = null;
    }
    if (this.syncTimer) {
      clearTimeout(this.syncTimer);
      this.syncTimer = null;
    }
    this.forceSync();
  }

  scheduleSync() {
    const delta = this.currentSteps - this.lastSavedSteps;
    if (delta >= 500) {
      this.forceSync();
      return;
    }
    if (this.syncTimer) return; // already scheduled
    this.syncTimer = setTimeout(() => this.forceSync(), 5 * 60 * 1000); // 5 min
  }

  async forceSync() {
    if (this.syncTimer) {
      clearTimeout(this.syncTimer);
      this.syncTimer = null;
    }
    if (this.currentSteps === this.lastSavedSteps || !this.token) return;
    try {
      const steps = this.currentSteps;
      console.log(`[StepSensorService] Syncing ${steps} steps to backend`);
      if (userService.updateDailySteps) {
        await userService.updateDailySteps(this.token, steps);
      }
      this.lastSavedSteps = steps;
    } catch (e) {
      console.error('[StepSensorService] Failed to sync steps:', e);
    }
  }
}

export const stepSensorService = new StepSensorService();
