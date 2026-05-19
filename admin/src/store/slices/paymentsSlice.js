import { createSlice } from '@reduxjs/toolkit';

const paymentsSlice = createSlice({
  name: 'payments',
  initialState: {
    financials: {
      totalRevenue: 0,
      successRate: 100,
      transactions: []
    },
    loading: false
  },
  reducers: {
    setFinancials: (state, action) => {
      state.financials = action.payload;
    },
    setPaymentsLoading: (state, action) => {
      state.loading = action.payload;
    }
  }
});

export const { 
  setFinancials, 
  setPaymentsLoading 
} = paymentsSlice.actions;

export default paymentsSlice.reducer;
