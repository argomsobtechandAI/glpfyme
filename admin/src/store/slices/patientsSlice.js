import { createSlice } from '@reduxjs/toolkit';

const patientsSlice = createSlice({
  name: 'patients',
  initialState: {
    list: [],
    activePatient: null,
    loading: false
  },
  reducers: {
    setPatients: (state, action) => {
      state.list = action.payload;
    },
    setActivePatient: (state, action) => {
      state.activePatient = action.payload;
    },
    setPatientsLoading: (state, action) => {
      state.loading = action.payload;
    },
    updateActiveClinicalPlan: (state, action) => {
      if (state.activePatient) {
        state.activePatient.profile.custom_health_targets = action.payload.targets;
        state.activePatient.profile.clinical_tags = action.payload.tags;
      }
    }
  }
});

export const { 
  setPatients, 
  setActivePatient, 
  setPatientsLoading, 
  updateActiveClinicalPlan 
} = patientsSlice.actions;

export default patientsSlice.reducer;
