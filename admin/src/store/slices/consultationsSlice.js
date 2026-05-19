import { createSlice } from '@reduxjs/toolkit';

const consultationsSlice = createSlice({
  name: 'consultations',
  initialState: {
    list: [],
    loading: false
  },
  reducers: {
    setConsultations: (state, action) => {
      state.list = action.payload;
    },
    setConsultationsLoading: (state, action) => {
      state.loading = action.payload;
    },
    addConsultationSlot: (state, action) => {
      state.list.push(action.payload);
    }
  }
});

export const { 
  setConsultations, 
  setConsultationsLoading, 
  addConsultationSlot 
} = consultationsSlice.actions;

export default consultationsSlice.reducer;
