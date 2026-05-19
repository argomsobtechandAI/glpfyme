import AsyncStorage from '@react-native-async-storage/async-storage';
import { userService } from '../api/userService';
import { setDailySummary } from '../store/slices/userSlice';

class SleepSensorService {
  constructor() {
    this.dispatch = null;
    this.token = null;
    this.isTracking = false;
  }

  async startTracking(dispatch, token) {
    this.dispatch = dispatch;
    this.token = token;
    this.isTracking = true;

    // Record this foreground interaction as a real-time activity tick
    await this.recordActivityTick();
    
    // Check if we need to auto-detect and log last night's sleep
    await this.detectLastNightSleep();
  }

  // Records a timestamp of when the user was last active in the app
  async recordActivityTick() {
    try {
      const now = new Date();
      const timeStr = now.toISOString();
      const dateStr = now.toISOString().split('T')[0];

      // Save last active timestamp globally
      await AsyncStorage.setItem('@sleep_last_active_time', timeStr);
      await AsyncStorage.setItem('@sleep_last_active_date', dateStr);
      console.log('[SleepSensorService] Activity tick recorded:', timeStr);
    } catch (e) {
      console.error('[SleepSensorService] Error saving activity tick:', e);
    }
  }

  // Detects the sleep duration from last night based on inactivity gap
  async detectLastNightSleep() {
    try {
      const token = this.token;
      if (!token) return;

      const now = new Date();
      const todayStr = now.toISOString().split('T')[0];

      // Check if we already logged/detected sleep for today
      const lastLoggedDate = await AsyncStorage.getItem('@sleep_last_logged_date');
      if (lastLoggedDate === todayStr) {
        console.log('[SleepSensorService] Sleep already logged/detected for today');
        return;
      }

      // Retrieve the last recorded activity from yesterday
      const lastActiveTimeStr = await AsyncStorage.getItem('@sleep_last_active_time');
      if (!lastActiveTimeStr) {
        // First app run, initialize active time and return
        await this.recordActivityTick();
        return;
      }

      const lastActiveTime = new Date(lastActiveTimeStr);
      const diffMs = now.getTime() - lastActiveTime.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);

      console.log('[SleepSensorService] Hours since last evening active tick:', diffHours);

      // Check if:
      // 1. It is currently morning/day (after 5 AM)
      // 2. The inactivity gap is between 4 and 12 hours
      // 3. The last activity was on the previous day (or early night)
      if (now.getHours() >= 5 && diffHours >= 4 && diffHours <= 12) {
        const roundedSleep = Math.round(diffHours * 10) / 10; // Round to 1 decimal place

        console.log(`[SleepSensorService] Sleep detected: ${roundedSleep} hours!`);

        // Log to backend
        if (userService.updateDailySleep) {
          await userService.updateDailySleep(token, roundedSleep, 'Good');
        }

        // Save in Redux state
        if (this.dispatch) {
          this.dispatch(setDailySummary({ sleep: roundedSleep }));
        }

        // Mark today as logged to prevent double-triggering
        await AsyncStorage.setItem('@sleep_last_logged_date', todayStr);
      }
    } catch (e) {
      console.error('[SleepSensorService] Error detecting sleep:', e);
    }
  }
}

export const sleepSensorService = new SleepSensorService();
