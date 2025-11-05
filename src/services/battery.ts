import * as Battery from 'expo-battery';
import { storageHelpers } from '../config/storage';
import { sendSOSViaSMS } from './sms';
import { getCurrentLocation } from './location';
import { queueAlert } from './offlineQueue';
import logger from '../utils/logger';

/**
 * Battery monitoring service
 * 
 * Monitors battery level and sends low battery alerts when threshold is reached.
 * Opens SMS composer and also enqueues alert to offline queue.
 * 
 * Note: Battery monitoring requires appropriate permissions (usually automatic).
 */

let batterySubscription: Battery.BatteryStateListener | null = null;
let currentBatteryLevel: number | null = null;
let lowBatteryThreshold: number = 20; // Default 20%
let isMonitoring: boolean = false;
let lastAlertTime: number = 0;
const ALERT_COOLDOWN = 60 * 60 * 1000; // 1 hour cooldown between alerts

/**
 * Get current battery level
 */
export async function getBatteryLevel(): Promise<number | null> {
  try {
    const level = await Battery.getBatteryLevelAsync();
    currentBatteryLevel = Math.round(level * 100);
    return currentBatteryLevel;
  } catch (error) {
    logger.error('Error getting battery level:', error);
    return null;
  }
}

/**
 * Set low battery threshold
 */
export function setLowBatteryThreshold(threshold: number): void {
  lowBatteryThreshold = Math.max(5, Math.min(50, threshold)); // Clamp between 5-50%
}

/**
 * Get low battery threshold
 */
export function getLowBatteryThreshold(): number {
  return lowBatteryThreshold;
}

/**
 * Handle low battery event
 */
async function handleLowBattery(): Promise<void> {
  const now = Date.now();
  
  // Cooldown check - avoid spamming alerts
  if (now - lastAlertTime < ALERT_COOLDOWN) {
    logger.debug('Low battery alert cooldown active, skipping');
    return;
  }

  lastAlertTime = now;

  try {
    // Get current location
    const location = await getCurrentLocation();
    if (!location) {
      logger.warn('Could not get location for low battery alert');
      return;
    }

    // Build message
    const message = `LOW BATTERY ALERT: My battery is at ${currentBatteryLevel}%. `;
    const sosMessage = `Emergency: Low battery (${currentBatteryLevel}%). ` +
      `Location: ${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}. ` +
      `Time: ${new Date().toLocaleString()}. ` +
      `Please check on me if you don't hear from me soon.`;

    // Open SMS composer
    await sendSOSViaSMS(location.latitude, location.longitude, currentBatteryLevel || undefined);

    // Queue alert to offline store-and-forward
    await queueAlert({
      type: 'LOW_BATTERY',
      payload: {
        lat: location.latitude,
        lng: location.longitude,
        battery_level: currentBatteryLevel,
        message: sosMessage,
        timestamp: new Date().toISOString(),
      },
      delivery_method: 'sms',
    });

    // Also try to send via API (if online)
    try {
      const { alertsAPI, getNetworkStatus } = await import('./api');
      if (getNetworkStatus()) {
        await alertsAPI.log({
          type: 'LOW_BATTERY',
          payload: {
            lat: location.latitude,
            lng: location.longitude,
            battery_level: currentBatteryLevel || undefined,
            message: sosMessage,
            timestamp: new Date().toISOString(),
          },
          delivery_method: 'sms',
        });
      }
    } catch (error) {
      logger.debug('API call failed, alert is queued for retry');
    }

    logger.info(`Low battery alert sent at ${currentBatteryLevel}%`);
  } catch (error) {
    logger.error('Error handling low battery alert:', error);
  }
}

/**
 * Start monitoring battery level
 */
export async function startBatteryMonitoring(): Promise<boolean> {
  if (isMonitoring) {
    logger.warn('Battery monitoring already started');
    return true;
  }

  try {
    // Get initial battery level
    await getBatteryLevel();

    // Subscribe to battery level changes
    batterySubscription = Battery.addBatteryLevelListener(({ batteryLevel }) => {
      const level = Math.round(batteryLevel * 100);
      currentBatteryLevel = level;

      logger.debug(`Battery level: ${level}%`);

      // Check if below threshold
      if (level <= lowBatteryThreshold && level > 0) {
        handleLowBattery();
      }
    });

    isMonitoring = true;
    logger.info('Battery monitoring started');
    return true;
  } catch (error) {
    logger.error('Error starting battery monitoring:', error);
    return false;
  }
}

/**
 * Stop monitoring battery level
 */
export function stopBatteryMonitoring(): void {
  if (batterySubscription) {
    batterySubscription.remove();
    batterySubscription = null;
    isMonitoring = false;
    logger.info('Battery monitoring stopped');
  }
}

/**
 * Check if currently monitoring
 */
export function isMonitoringBattery(): boolean {
  return isMonitoring;
}

