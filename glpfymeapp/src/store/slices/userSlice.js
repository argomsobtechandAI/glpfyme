import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  profile: null,
  eligibility: 'pending',
  dailySummary: {
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
    water: 0,
    weight: null,
    steps: 0,
    sleep: 0,
    targetCalories: 2200, 
    targetWater: 3.0,
    micronutrients: {},
  },
  loading: false,
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setProfile: (state, action) => {
      state.profile = action.payload;
    },
    setEligibility: (state, action) => {
      state.eligibility = action.payload;
    },
    setDailySummary: (state, action) => {
      state.dailySummary = { ...state.dailySummary, ...action.payload };
    },
    addWater: (state, action) => {
      state.dailySummary.water += action.payload;
    },
    updateWeight: (state, action) => {
      state.dailySummary.weight = action.payload;
    },
    updateSteps: (state, action) => {
      state.dailySummary.steps = action.payload;
    },
    addSleep: (state, action) => {
      state.dailySummary.sleep = (state.dailySummary.sleep || 0) + action.payload;
    },
    addNutrition: (state, action) => {
      state.dailySummary.calories += action.payload.calories || 0;
      state.dailySummary.protein += action.payload.protein || 0;
      state.dailySummary.carbs += action.payload.carbs || 0;
      state.dailySummary.fats += action.payload.fats || 0;
      
      if (action.payload.micronutrients) {
        Object.entries(action.payload.micronutrients).forEach(([key, val]) => {
          state.dailySummary.micronutrients[key] = (state.dailySummary.micronutrients[key] || 0) + val;
        });
      }
    },
    resetUser: () => initialState,
  },
});

export const { 
  setProfile, 
  setEligibility, 
  setDailySummary, 
  addWater, 
  updateWeight, 
  updateSteps,
  addSleep,
  addNutrition,
  resetUser 
} = userSlice.actions;

export default userSlice.reducer;
