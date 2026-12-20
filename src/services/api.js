import axios from 'axios';

let tokenProvider = async () => null;
let unauthorizedHandler = () => {};

export function registerAuthHandlers({ getToken, onUnauthorized }) {
  if (typeof getToken === 'function') {
    tokenProvider = getToken;
  }
  if (typeof onUnauthorized === 'function') {
    unauthorizedHandler = onUnauthorized;
  }
}

export function normalizeApiError(error) {
  if (error?.response) {
    const { status, data } = error.response;
    return {
      status,
      code: data?.code || `HTTP_${status}`,
      message:
        data?.message ||
        data?.error ||
        'The service could not complete this request. Try again shortly.',
      details: data?.details || null,
    };
  }

  if (error?.request) {
    return {
      status: 0,
      code: 'NETWORK_ERROR',
      message:
        'We could not reach the ResQLink server. Check your connection and try again.',
      details: null,
    };
  }

  return {
    status: 0,
    code: 'CLIENT_ERROR',
    message: error?.message || 'An unexpected error occurred.',
    details: null,
  };
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  async (config) => {
    if (import.meta.env.VITE_USE_MOCKS === 'false' && !import.meta.env.VITE_API_URL) {
      return Promise.reject({
        status: 0,
        code: 'CONFIG_ERROR',
        message:
          'ResQLink API is not configured. Set VITE_API_URL before using live mode.',
        details: null,
      });
    }
    const token = await tokenProvider();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(normalizeApiError(error))
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      unauthorizedHandler();
    }
    return Promise.reject(normalizeApiError(error));
  }
);
