import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  meals: [
    {
      id: 'meal-1',
      name: 'Avocado Toast & Boiled Eggs',
      image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=500&auto=format&fit=crop&q=60',
      calories: 450,
      macros: { protein: 22, carbs: 32, fats: 25 },
      analysis: 'Highly nutritious profile. Avocado delivers high-quality monosaturated fats while eggs offer dense complete proteins. Clean metabolic profile.',
      grade: 'A',
      loggedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    },
    {
      id: 'meal-2',
      name: 'Grilled Salmon with Quinoa Bowl',
      image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=500&auto=format&fit=crop&q=60',
      calories: 620,
      macros: { protein: 42, carbs: 48, fats: 28 },
      analysis: 'Exceptional clinical quality. Omega-3 heavy fatty fish helps lower metabolic inflammatory indicators. Complex carbohydrates from quinoa ensure stable insulin response.',
      grade: 'A+',
      loggedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    }
  ],
  water: [
    { id: 'w-1', amount: 500, time: new Date(Date.now() - 3600000 * 4).toISOString() },
    { id: 'w-2', amount: 250, time: new Date(Date.now() - 3600000 * 2).toISOString() },
    { id: 'w-3', amount: 500, time: new Date(Date.now() - 3600000 * 0.5).toISOString() }
  ],
  steps: [
    { date: 'Mon', count: 8430 },
    { date: 'Tue', count: 9650 },
    { date: 'Wed', count: 11200 },
    { date: 'Thu', count: 7200 },
    { date: 'Fri', count: 8800 },
    { date: 'Sat', count: 12400 },
    { date: 'Sun', count: 6540 }
  ],
  sleep: [
    { date: 'Mon', duration: 7.2 },
    { date: 'Tue', duration: 8.0 },
    { date: 'Wed', duration: 8.5 },
    { date: 'Thu', duration: 6.8 },
    { date: 'Fri', duration: 7.5 },
    { date: 'Sat', duration: 9.0 },
    { date: 'Sun', duration: 8.2 }
  ],
  weightHistory: [
    { date: 'May 01', weight: 75.8, target: 70.0 },
    { date: 'May 05', weight: 75.2, target: 70.0 },
    { date: 'May 10', weight: 74.9, target: 70.0 },
    { date: 'May 14', weight: 74.3, target: 70.0 },
    { date: 'May 19', weight: 73.8, target: 70.0 }
  ],
  currentSteps: 6540,
  currentSleep: 8.2,
};

const vitalsSlice = createSlice({
  name: 'vitals',
  initialState,
  reducers: {
    addMeal: (state, action) => {
      state.meals.unshift({
        id: `meal-${Date.now()}`,
        ...action.payload,
        loggedAt: new Date().toISOString(),
      });
    },
    addWater: (state, action) => {
      state.water.unshift({
        id: `w-${Date.now()}`,
        amount: action.payload,
        time: new Date().toISOString(),
      });
    },
    addSteps: (state, action) => {
      state.currentSteps += action.payload;
      const today = state.steps[state.steps.length - 1];
      if (today) {
        today.count = state.currentSteps;
      }
    },
    addSleep: (state, action) => {
      state.currentSleep = action.payload;
      const today = state.sleep[state.sleep.length - 1];
      if (today) {
        today.duration = state.currentSleep;
      }
    },
    addWeightLog: (state, action) => {
      state.weightHistory.push({
        date: action.payload.date,
        weight: Number(action.payload.weight),
        target: Number(action.payload.target),
      });
    },
    setVitalsData: (state, action) => {
      const { waterTotal, stepsToday, sleepToday, weightHistory, weeklySteps, weeklySleep, meals } = action.payload;
      
      if (waterTotal !== undefined) {
        state.water = [{ id: 'w-today', amount: waterTotal, time: new Date().toISOString() }];
      }
      if (stepsToday !== undefined) {
        state.currentSteps = stepsToday;
      }
      if (sleepToday !== undefined) {
        state.currentSleep = sleepToday;
      }
      if (weightHistory !== undefined) {
        state.weightHistory = weightHistory;
      }
      if (weeklySteps !== undefined) {
        state.steps = weeklySteps;
      }
      if (weeklySleep !== undefined) {
        state.sleep = weeklySleep;
      }
      if (meals !== undefined) {
        state.meals = meals;
      }
    },
  },
});

export const { addMeal, addWater, addSteps, addSleep, addWeightLog, setVitalsData } = vitalsSlice.actions;
export default vitalsSlice.reducer;
