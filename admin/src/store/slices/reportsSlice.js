import { createSlice } from '@reduxjs/toolkit';

const reportsSlice = createSlice({
  name: 'reports',
  initialState: {
    list: [],
    loading: false
  },
  reducers: {
    setReports: (state, action) => {
      state.list = action.payload;
    },
    setReportsLoading: (state, action) => {
      state.loading = action.payload;
    }
  }
});

export const { 
  setReports, 
  setReportsLoading 
} = reportsSlice.actions;

export default reportsSlice.reducer;
