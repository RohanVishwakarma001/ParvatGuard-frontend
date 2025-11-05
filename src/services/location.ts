import * as Location from 'expo-location';
import { Platform } from 'react-native';
import logger from '../utils/logger';

/**
 * Location service with permission handling
 * 
 * Security note: Location data is sensitive. The app requests location only when needed.
 * Background location is optional and requires explicit user consent.
 */

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  timestamp: number;
}

let locationSubscription: Location.LocationSubscription | null = null;

/**
 * Request location permissions
 */
export async function requestLocationPermission(): Promise<boolean> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    logger.error('Error requesting location permission:', error);
    return false;
  }
}

/**
 * Request background location permission (optional)
 * Should only be requested if user explicitly enables it
 */
export async function requestBackgroundLocationPermission(): Promise<boolean> {
  try {
    const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
    if (foregroundStatus !== 'granted') {
      return false;
    }

    const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
    return backgroundStatus === 'granted';
  } catch (error) {
    logger.error('Error requesting background location permission:', error);
    return false;
  }
}

/**
 * Get current location
 */
export async function getCurrentLocation(): Promise<LocationData | null> {
  try {
    const hasPermission = await requestLocationPermission();
    if (!hasPermission) {
      logger.warn('Location permission not granted');
      return null;
    }

    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      accuracy: location.coords.accuracy || undefined,
      altitude: location.coords.altitude || undefined,
      timestamp: location.timestamp,
    };
  } catch (error) {
    logger.error('Error getting current location:', error);
    return null;
  }
}

/**
 * Watch location (for continuous updates)
 * Returns a function to stop watching
 */
export async function watchLocation(
  callback: (location: LocationData) => void,
  options?: {
    accuracy?: Location.Accuracy;
    distanceInterval?: number;
  }
): Promise<(() => void) | null> {
  try {
    const hasPermission = await requestLocationPermission();
    if (!hasPermission) {
      logger.warn('Location permission not granted');
      return null;
    }

    locationSubscription = await Location.watchPositionAsync(
      {
        accuracy: options?.accuracy || Location.Accuracy.Balanced,
        distanceInterval: options?.distanceInterval || 10, // 10 meters
      },
      (location) => {
        callback({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          accuracy: location.coords.accuracy || undefined,
          altitude: location.coords.altitude || undefined,
          timestamp: location.timestamp,
        });
      }
    );

    return () => {
      if (locationSubscription) {
        locationSubscription.remove();
        locationSubscription = null;
      }
    };
  } catch (error) {
    logger.error('Error watching location:', error);
    return null;
  }
}

/**
 * Stop watching location
 */
export function stopWatchingLocation(): void {
  if (locationSubscription) {
    locationSubscription.remove();
    locationSubscription = null;
  }
}

