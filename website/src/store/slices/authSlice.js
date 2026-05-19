import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  token: localStorage.getItem('glpfyme_patient_token') || null,
  user: JSON.parse(localStorage.getItem('glpfyme_patient_user')) || null,
  profile: JSON.parse(localStorage.getItem('glpfyme_patient_profile')) || {
    target_weight: 70,
    daily_calories_target: 2000,
    daily_water_target: 3000,
    daily_steps_target: 10000,
    daily_sleep_target: 8,
  },
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    loginSuccess: (state, action) => {
      state.loading = false;
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.profile = { ...state.profile, ...action.payload.profile };
      localStorage.setItem('glpfyme_patient_token', action.payload.token);
      localStorage.setItem('glpfyme_patient_user', JSON.stringify(action.payload.user));
      localStorage.setItem('glpfyme_patient_profile', JSON.stringify(state.profile));
    },
    loginFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    updateProfileTargets: (state, action) => {
      state.profile = { ...state.profile, ...action.payload };
      localStorage.setItem('glpfyme_patient_profile', JSON.stringify(state.profile));
    },
    logout: (state) => {
      state.token = null;
      state.user = null;
      state.profile = {
        target_weight: 70,
        daily_calories_target: 2000,
        daily_water_target: 3000,
        daily_steps_target: 10000,
        daily_sleep_target: 8,
      };
      localStorage.removeItem('glpfyme_patient_token');
      localStorage.removeItem('glpfyme_patient_user');
      localStorage.removeItem('glpfyme_patient_profile');
    },
  },
});

export const { loginStart, loginSuccess, loginFailure, updateProfileTargets, logout } = authSlice.actions;
export default authSlice.reducer;
