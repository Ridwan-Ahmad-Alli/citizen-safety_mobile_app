import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Replace '192.168.x.x' with your computer's local network IP address
export const BASE_URL = 'https://citizen-safety-backend.onrender.com/api/'; // Update for production

const api = axios.create({
  baseURL: BASE_URL,
});

console.log('[API BASE URL]', BASE_URL);

// Request interceptor: Attach token from AsyncStorage
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    console.log('[API REQUEST] Token attached:', config.headers.Authorization);
  } else {
    console.log('[API REQUEST] No token found');
  }
  console.log('[API REQUEST]', config.method?.toUpperCase(), config.url, config.data || config.params || '');
  return config;
}, (error) => {
  console.log('[API REQUEST ERROR]', error);
  return Promise.reject(error);
});

// Response interceptor: Save token if present in login/register response
api.interceptors.response.use(
  async (response) => {
    console.log('[API RESPONSE]', response.config.url, response.status, response.data);
    // Check if this is a login or register response with a token
    if (
      response.config.url &&
      (response.config.url.endsWith('/auth/login') || response.config.url.endsWith('/auth/register')) &&
      response.data &&
      response.data.token
    ) {
      await AsyncStorage.setItem('token', response.data.token);
      console.log('[API RESPONSE] Token saved:', response.data.token);
    }
    return response;
  },
  (error) => {
    if (error.response) {
      console.log('[API RESPONSE ERROR]', error.config?.url, error.response.status, error.response.data);
    } else {
      console.log('[API RESPONSE ERROR]', error.message);
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (data) => {
    console.log('[authApi.register] data:', data);
    return api.post('/auth/register', data);
  },
  login: (data) => {
    console.log('[authApi.login] data:', data);
    return api.post('/auth/login', data);
  },
  getMe: () => {
    console.log('[authApi.getMe]');
    return api.get('/auth/me');
  },
  forgotPassword: (data) => {
    console.log('[authApi.forgotPassword] data:', data);
    return api.post('/auth/forgot-password', data);
  },
  resetPassword: (data) => {
    console.log('[authApi.resetPassword] data:', data);
    return api.post('/auth/reset-password', data);
  },
};

export const incidentApi = {
  submit: (data) => {
    console.log('[incidentApi.submit] data:', data);
    const isFormData = data && typeof data.append === 'function' && data.constructor && data.constructor.name === 'FormData';
    if (isFormData) {
      return api.post('/incidents/submit', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
    return api.post('/incidents/submit', data);
  },
  getAll: (params) => {
    console.log('[incidentApi.getAll] params:', params);
    return api.get('/incidents', { params });
  },
};

export const alertApi = {
  trigger: (data) => {
    console.log('[alertApi.trigger] data:', data);
    return api.post('/alerts/trigger', data);
  },
  getAll: () => {
    console.log('[alertApi.getAll]');
    return api.get('/alerts');
  },
};

export const emergencyApi = {
  submit: (payload) => {
    console.log('[emergencyApi.submit] data:', payload);
    const isFormData = payload && typeof payload.append === 'function' && payload.constructor && payload.constructor.name === 'FormData';
    if (isFormData) {
      return api.post('/emergency/submit', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
    return api.post('/emergency/submit', payload);
  },
};


export const mapDataApi = {
  getMapData: () => {
    return api.get('/map');
  }
}
