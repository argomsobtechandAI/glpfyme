import { createSlice } from '@reduxjs/toolkit';

const certificationsSlice = createSlice({
  name: 'certifications',
  initialState: {
    courses: [],
    quizResults: [],
    loading: false
  },
  reducers: {
    setCourses: (state, action) => {
      state.courses = action.payload;
    },
    setQuizResults: (state, action) => {
      state.quizResults = action.payload;
    },
    setCertificationsLoading: (state, action) => {
      state.loading = action.payload;
    }
  }
});

export const { 
  setCourses, 
  setQuizResults, 
  setCertificationsLoading 
} = certificationsSlice.actions;

export default certificationsSlice.reducer;
