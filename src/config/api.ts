import "react-native-url-polyfill/auto";
import Constants from "expo-constants";

const API_URL =
  Constants.expoConfig?.extra?.apiUrl ||
  process.env.EXPO_PUBLIC_API_URL ||
  "http://localhost:3000";
const API_BASE = `${API_URL}/api`;

export const API_ENDPOINTS = {
  auth: {
    register: `${API_BASE}/auth/register`,
    login: `${API_BASE}/auth/login`,
    refresh: `${API_BASE}/auth/refresh`,
  },
  profile: {
    get: `${API_BASE}/profile`,
    update: `${API_BASE}/profile`,
    contacts: `${API_BASE}/profile/contact`,
    contact: (id: string) => `${API_BASE}/profile/contact/${id}`,
  },
  trips: {
    list: `${API_BASE}/trips`,
    detail: (id: string) => `${API_BASE}/trips/${id}`,
    near: (lat: number, lng: number, radiusKm?: number) =>
      `${API_BASE}/trips/near?near=${lat},${lng}${
        radiusKm ? `&radius=${radiusKm}` : ""
      }`,
    offlinePack: (id: string) => `${API_BASE}/trips/${id}/offline-pack`,
  },
  alerts: {
    log: `${API_BASE}/alert/log`,
    history: `${API_BASE}/alert/history`,
  },
  map: {
    search: (q: string, limit = 8) =>
      `${API_BASE}/map/search?q=${encodeURIComponent(q)}&limit=${limit}`,
    tile: (z: number, x: number, y: number) =>
      `${API_BASE}/map/tiles/${z}/${x}/${y}.png`,
  },
};

export default API_ENDPOINTS;
