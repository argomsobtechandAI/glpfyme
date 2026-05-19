import { createSlice } from '@reduxjs/toolkit';

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    token: null,
    loading: false,
    error: null,
    isAuthenticated: false,
    hasSeenIntro: false,
  },
  reducers: {
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setAuth: (state, action) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.isAuthenticated = true;
      state.loading = false;
      state.error = null;
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
    },
    clearError: (state) => {
      state.error = null;
    },
    completeOnboardingLocally: (state) => {
      if (state.user) {
        state.user.onboarding_completed = true;
      }
    },
    updateUserLocally: (state, action) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },
    setHasSeenIntro: (state, action) => {
      state.hasSeenIntro = action.payload;
    },
  },
});

export const { setLoading, setAuth, setError, logout, clearError, completeOnboardingLocally, updateUserLocally, setHasSeenIntro } = authSlice.actions;
export default authSlice.reducer;
