import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import { profileAPI } from './api';
import { storageHelpers } from '../config/storage';
import logger from '../utils/logger';

/**
 * SMS service - opens device's SMS composer with pre-filled message
 * 
 * Security note: SMS contains location data. The app uses the device's SMS composer
 * so the user can review and edit the message before sending. No SMS is sent automatically.
 * 
 * Fallback: If SMS permission is denied or not available, show message in a modal
 * and allow user to copy to clipboard.
 */

export interface SMSData {
  message: string;
  phoneNumber?: string;
}

/**
 * Open SMS composer with pre-filled message
 * 
 * @param data Message and optional phone number
 * @returns true if SMS app was opened successfully
 */
export async function openSMSComposer(data: SMSData): Promise<boolean> {
  try {
    let url: string;

    if (Platform.OS === 'ios') {
      // iOS: sms: or sms:phoneNumber format
      if (data.phoneNumber) {
        url = `sms:${data.phoneNumber}&body=${encodeURIComponent(data.message)}`;
      } else {
        url = `sms:&body=${encodeURIComponent(data.message)}`;
      }
    } else {
      // Android: sms:phoneNumber?body=message format
      if (data.phoneNumber) {
        url = `sms:${data.phoneNumber}?body=${encodeURIComponent(data.message)}`;
      } else {
        url = `sms:?body=${encodeURIComponent(data.message)}`;
      }
    }

    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
      return true;
    } else {
      logger.warn('SMS URL not supported on this device');
      return false;
    }
  } catch (error) {
    logger.error('Error opening SMS composer:', error);
    return false;
  }
}

/**
 * Build SOS message with location
 */
export async function buildSOSMessage(
  lat: number,
  lng: number,
  customMessage?: string,
  batteryLevel?: number
): Promise<string> {
  const userProfile = await storageHelpers.getUserProfile();
  const defaultMessage =
    customMessage || userProfile?.default_sos_message || 'Emergency SOS: I need immediate help.';

  let message = `${defaultMessage}\n\n`;
  message += `Location: ${lat.toFixed(6)}, ${lng.toFixed(6)}\n`;
  message += `Time: ${new Date().toLocaleString()}\n`;

  if (batteryLevel !== undefined) {
    message += `Battery: ${batteryLevel}%\n`;
  }

  message += `\nPlease find me at the coordinates above.`;

  return message;
}

/**
 * Get primary emergency contact phone number
 */
export async function getPrimaryEmergencyContact(): Promise<string | null> {
  try {
    const response = await profileAPI.getContacts();
    const primaryContact = response.contacts.find((c: any) => c.is_primary);
    return primaryContact?.phone || response.contacts[0]?.phone || null;
  } catch (error) {
    logger.error('Error getting emergency contact:', error);
    return null;
  }
}

/**
 * Send SOS alert via SMS
 * Opens SMS composer with message and primary emergency contact
 */
export async function sendSOSViaSMS(lat: number, lng: number, batteryLevel?: number): Promise<boolean> {
  try {
    const message = await buildSOSMessage(lat, lng, undefined, batteryLevel);
    const phoneNumber = await getPrimaryEmergencyContact();

    const opened = await openSMSComposer({
      message,
      phoneNumber: phoneNumber || undefined,
    });

    if (!opened) {
      // Fallback: return message so UI can show it in a modal
      logger.warn('SMS composer could not be opened');
    }

    return opened;
  } catch (error) {
    logger.error('Error sending SOS via SMS:', error);
    return false;
  }
}

