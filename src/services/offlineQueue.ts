import { Platform } from 'react-native';
import { db, executeQuery, executeWrite } from '../config/database';
import { alertsAPI, getNetworkStatus } from './api';
import { storageHelpers } from '../config/storage';
import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';

/**
 * Store-and-forward queue implementation
 * 
 * When the app is offline, alerts are stored in SQLite and retried when network returns.
 * expo-background-fetch allows the app to retry pending alerts even when the app is closed.
 * 
 * Security note: Alert payloads contain location data. In production, consider encrypting
 * the payload column before storing, especially if the device is not encrypted.
 */

export interface QueuedAlert {
  id: string;
  type: 'SOS' | 'LOW_BATTERY' | 'MANUAL';
  payload: any;
  delivery_method?: string;
  retry_count: number;
  max_retries: number;
  status: 'pending' | 'processing' | 'failed' | 'sent';
  created_at: number;
  last_retry_at?: number;
  error_message?: string;
}

const QUEUE_TASK_NAME = 'alert-queue-retry';

/**
 * Add alert to offline queue
 * This is called when network is unavailable or API call fails
 */
export async function queueAlert(alert: {
  type: 'SOS' | 'LOW_BATTERY' | 'MANUAL';
  payload: any;
  delivery_method?: string;
}): Promise<string> {
  const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  await executeWrite(
    `INSERT INTO alert_queue (id, type, payload, delivery_method, retry_count, status, created_at)
     VALUES (?, ?, ?, ?, 0, 'pending', ?)`,
    [id, alert.type, JSON.stringify(alert.payload), alert.delivery_method || 'api', Date.now()]
  );

  return id;
}

/**
 * Get pending alerts from queue
 */
export async function getPendingAlerts(): Promise<QueuedAlert[]> {
  const results = await executeQuery<QueuedAlert>(
    `SELECT * FROM alert_queue 
     WHERE status = 'pending' OR (status = 'failed' AND retry_count < max_retries)
     ORDER BY created_at ASC`
  );
  
  return results.map((row) => ({
    ...row,
    payload: JSON.parse(row.payload as any),
  }));
}

/**
 * Update alert status in queue
 */
export async function updateAlertStatus(
  id: string,
  status: 'pending' | 'processing' | 'failed' | 'sent',
  errorMessage?: string
): Promise<void> {
  await executeWrite(
    `UPDATE alert_queue 
     SET status = ?, last_retry_at = ?, retry_count = retry_count + 1,
         error_message = ?
     WHERE id = ?`,
    [status, Date.now(), errorMessage || null, id]
  );
}

/**
 * Retry pending alerts
 * Called by background fetch task or manually when network returns
 */
export async function retryPendingAlerts(): Promise<{ success: number; failed: number }> {
  const token = await storageHelpers.getAccessToken();
  if (!token) {
    console.warn('No auth token available, skipping alert retry');
    return { success: 0, failed: 0 };
  }

  if (!getNetworkStatus()) {
    console.log('Network offline, skipping alert retry');
    return { success: 0, failed: 0 };
  }

  const pending = await getPendingAlerts();
  let success = 0;
  let failed = 0;

  for (const alert of pending) {
    try {
      // Mark as processing
      await updateAlertStatus(alert.id, 'processing');

      // Attempt to send via API
      await alertsAPI.log({
        type: alert.type,
        payload: alert.payload,
        delivery_method: alert.delivery_method,
      });

      // Mark as sent and remove from queue
      await executeWrite(
        `UPDATE alert_queue SET status = 'sent' WHERE id = ?`,
        [alert.id]
      );
      success++;
    } catch (error: any) {
      console.error(`Failed to retry alert ${alert.id}:`, error);
      
      // Mark as failed if max retries reached
      const newRetryCount = (alert.retry_count || 0) + 1;
      if (newRetryCount >= alert.max_retries) {
        await updateAlertStatus(alert.id, 'failed', error.message);
      } else {
        await updateAlertStatus(alert.id, 'pending', error.message);
      }
      failed++;
    }
  }

  return { success, failed };
}

/**
 * Clear sent alerts from queue (cleanup)
 */
export async function clearSentAlerts(): Promise<void> {
  await executeWrite(
    `DELETE FROM alert_queue WHERE status = 'sent' AND created_at < ?`,
    [Date.now() - 7 * 24 * 60 * 60 * 1000] // 7 days ago
  );
}

/**
 * Register background fetch task for retrying alerts
 */
TaskManager.defineTask(QUEUE_TASK_NAME, async () => {
  try {
    console.log('Background fetch: Retrying pending alerts');
    const result = await retryPendingAlerts();
    await clearSentAlerts();
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (error) {
    console.error('Background fetch error:', error);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

/**
 * Initialize background fetch
 * Should be called on app startup if user enabled background retry
 * Note: Background fetch is not available on web platform
 */
export async function initializeBackgroundFetch(): Promise<boolean> {
  // Background fetch is not available on web
  if (Platform.OS === 'web') {
    console.warn('Background fetch is not available on web platform');
    return false;
  }

  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(QUEUE_TASK_NAME);
    
    if (!isRegistered) {
      await BackgroundFetch.registerTaskAsync(QUEUE_TASK_NAME, {
        minimumInterval: 15 * 60, // 15 minutes minimum
        stopOnTerminate: false,
        startOnBoot: true,
      });
    }
    
    return true;
  } catch (error) {
    console.error('Failed to initialize background fetch:', error);
    return false;
  }
}

/**
 * Stop background fetch (if user disables it)
 */
export async function stopBackgroundFetch(): Promise<void> {
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(QUEUE_TASK_NAME);
    if (isRegistered) {
      await BackgroundFetch.unregisterTaskAsync(QUEUE_TASK_NAME);
    }
  } catch (error) {
    console.error('Failed to stop background fetch:', error);
  }
}

