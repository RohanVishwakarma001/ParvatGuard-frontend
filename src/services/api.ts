import { API_ENDPOINTS } from '../config/api';
import { storageHelpers } from '../config/storage';

// Network status helper
let isOnline = true;

// Use NetInfo for React Native (will need expo-network if available)
// For now, default to online and update via setNetworkStatus
export function getNetworkStatus(): boolean {
  return isOnline;
}

export function setNetworkStatus(status: boolean): void {
  isOnline = status;
}

// API client with error handling and token management
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await storageHelpers.getAccessToken();
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  if (!response.ok) {
    if (response.status === 401) {
      // Token expired - try refresh
      const refreshed = await refreshAccessToken();
      if (refreshed) {
        // Retry with new token
        const newToken = await storageHelpers.getAccessToken();
        return apiRequest<T>(endpoint, {
          ...options,
          headers: {
            ...headers,
            Authorization: `Bearer ${newToken}`,
          },
        });
      }
      // Refresh failed - user needs to re-login
      await storageHelpers.clearTokens();
      throw new Error('Authentication failed. Please login again.');
    }
    
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

async function refreshAccessToken(): Promise<boolean> {
  const refreshToken = await storageHelpers.getRefreshToken();
  if (!refreshToken) return false;

  try {
    const response = await fetch(API_ENDPOINTS.auth.refresh, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (response.ok) {
      const { accessToken } = await response.json();
      await storageHelpers.setAccessToken(accessToken);
      return true;
    }
  } catch (error) {
    console.error('Token refresh failed:', error);
  }

  return false;
}

// Auth API
export const authAPI = {
  register: async (email: string, password: string, name: string) => {
    return apiRequest<{
      user: { id: string; email: string; name: string };
      tokens: { accessToken: string; refreshToken: string };
    }>(API_ENDPOINTS.auth.register, {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });
  },

  login: async (email: string, password: string) => {
    return apiRequest<{
      user: { id: string; email: string; name: string; phone?: string };
      tokens: { accessToken: string; refreshToken: string };
    }>(API_ENDPOINTS.auth.login, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },
};

// Profile API
export const profileAPI = {
  get: async () => {
    return apiRequest<{
      id: string;
      email: string;
      name: string;
      phone?: string;
      default_sos_message?: string;
    }>(API_ENDPOINTS.profile.get);
  },

  update: async (data: { name?: string; phone?: string; default_sos_message?: string }) => {
    return apiRequest<{
      id: string;
      email: string;
      name: string;
      phone?: string;
      default_sos_message?: string;
    }>(API_ENDPOINTS.profile.update, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  getContacts: async () => {
    return apiRequest<{
      contacts: Array<{
        id: string;
        name: string;
        phone: string;
        relationship?: string;
        is_primary: boolean;
      }>;
    }>(API_ENDPOINTS.profile.contacts);
  },

  createContact: async (data: {
    name: string;
    phone: string;
    relationship?: string;
    is_primary?: boolean;
  }) => {
    return apiRequest<{ contact: any }>(API_ENDPOINTS.profile.contacts, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateContact: async (id: string, data: {
    name?: string;
    phone?: string;
    relationship?: string;
    is_primary?: boolean;
  }) => {
    return apiRequest<{ contact: any }>(API_ENDPOINTS.profile.contact(id), {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteContact: async (id: string) => {
    return apiRequest<void>(API_ENDPOINTS.profile.contact(id), {
      method: 'DELETE',
    });
  },
};

// Trips API
export const tripsAPI = {
  list: async () => {
    return apiRequest<{
      trips: Array<{
        id: string;
        name: string;
        description?: string;
        start_lat: number;
        start_lng: number;
        end_lat: number;
        end_lng: number;
        difficulty?: string;
        estimated_duration_hours?: number;
        region?: string;
      }>;
    }>(API_ENDPOINTS.trips.list);
  },

  detail: async (id: string) => {
    return apiRequest<{
      trip: {
        id: string;
        name: string;
        description?: string;
        start_lat: number;
        start_lng: number;
        end_lat: number;
        end_lng: number;
        path_coordinates?: Array<{ lat: number; lng: number }>;
        difficulty?: string;
        estimated_duration_hours?: number;
        region?: string;
        pack: {
          id: string;
          map_image_url?: string;
          tips?: Array<{ title: string; content: string }>;
          pack_size_bytes?: number;
        } | null;
      };
    }>(API_ENDPOINTS.trips.detail(id));
  },

  nearby: async (lat: number, lng: number, radiusKm?: number) => {
    return apiRequest<{
      trips: Array<{
        id: string;
        name: string;
        description?: string;
        start_lat: number;
        start_lng: number;
        end_lat: number;
        end_lng: number;
        difficulty?: string;
        estimated_duration_hours?: number;
        region?: string;
      }>;
    }>(API_ENDPOINTS.trips.near(lat, lng, radiusKm));
  },

  offlinePack: async (id: string) => {
    return apiRequest<{
      id: string;
      name: string;
      map_image_url?: string | null;
      checkpoints: Array<{ lat: number; lon?: number; lng?: number; label?: string }>;
      route_polyline: Array<{ lat: number; lng: number }>;
      gallery: Array<string>;
      offline_advisory: string;
    }>(API_ENDPOINTS.trips.offlinePack(id));
  },
};

// Alerts API
export const alertsAPI = {
  log: async (data: {
    type: 'SOS' | 'LOW_BATTERY' | 'MANUAL';
    payload: {
      lat: number;
      lng: number;
      message?: string;
      timestamp?: string;
      battery_level?: number;
    };
    delivery_method?: string;
  }) => {
    return apiRequest<{
      message: string;
      alert: { id: string; type: string; status: string; created_at: string };
    }>(API_ENDPOINTS.alerts.log, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  history: async () => {
    return apiRequest<{
      alerts: Array<{
        id: string;
        type: string;
        status: string;
        created_at: string;
        sent_at?: string;
      }>;
    }>(API_ENDPOINTS.alerts.history);
  },
};

