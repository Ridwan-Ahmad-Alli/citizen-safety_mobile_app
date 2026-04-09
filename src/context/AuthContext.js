import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi } from '../api';

const useAuthStore = create((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  login: async (userData, token) => {
    try {
      await AsyncStorage.setItem('token', token);
      set({ user: userData, token, isAuthenticated: true });
    } catch (error) {
      console.error('Error storing token:', error);
    }
  },
  logout: async () => {
    try {
      await AsyncStorage.removeItem('token');
      set({ user: null, token: null, isAuthenticated: false });
    } catch (error) {
      console.error('Error removing token:', error);
    }
  },
  loadToken: async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        const response = await authApi.getMe();
        set({ user: response.data.data, token, isAuthenticated: true });
      }
    } catch (error) {
      console.error('Error loading token:', error);
    }
  },
}));

export default useAuthStore;