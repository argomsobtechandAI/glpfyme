import { createSlice } from '@reduxjs/toolkit';

const productsSlice = createSlice({
  name: 'products',
  initialState: {
    list: [],
    categories: [],
    loading: false
  },
  reducers: {
    setProducts: (state, action) => {
      state.list = action.payload;
    },
    setCategories: (state, action) => {
      state.categories = action.payload;
    },
    setProductsLoading: (state, action) => {
      state.loading = action.payload;
    },
    removeProduct: (state, action) => {
      state.list = state.list.filter(p => p.id !== action.payload);
    }
  }
});

export const { 
  setProducts, 
  setCategories, 
  setProductsLoading, 
  removeProduct 
} = productsSlice.actions;

export default productsSlice.reducer;
