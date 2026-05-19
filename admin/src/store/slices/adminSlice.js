import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api/api';
import dayjs from 'dayjs';

// Async thunk to fetch global stats based on date range
export const fetchStats = createAsyncThunk(
  'admin/fetchStats',
  async ({ startDate, endDate }, { rejectWithValue }) => {
    try {
      const response = await api.get('/admin/stats', {
        params: { startDate, endDate }
      });
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response.data);
    }
  }
);

const initialState = {
  dateRange: [
    dayjs().subtract(30, 'days').toISOString(),
    dayjs().toISOString()
  ],
  currentPathLabel: null,
  stats: {
    patients: 0,
    reports: 0,
    bookings: 0,
    predictions: 0,
    revenue: 0
  },
  loading: false,
  error: null
};

const adminSlice = createSlice({
  name: 'admin',
  initialState,
  reducers: {
    setDateRange: (state, action) => {
      state.dateRange = action.payload;
    },
    setCurrentPathLabel: (state, action) => {
      state.currentPathLabel = action.payload;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchStats.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchStats.fulfilled, (state, action) => {
        state.loading = false;
        state.stats = action.payload;
      })
      .addCase(fetchStats.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const { setDateRange, setCurrentPathLabel } = adminSlice.actions;
export default adminSlice.reducer;
