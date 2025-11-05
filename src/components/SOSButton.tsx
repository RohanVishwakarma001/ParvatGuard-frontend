import React, { useState } from 'react';
import { StyleSheet, View, Modal, TouchableOpacity, Text } from 'react-native';
import { FAB, useTheme } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import type { NavigationProp } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { getCurrentLocation } from '../services/location';
import { sendSOSViaSMS, openSMSComposer, buildSOSMessage } from '../services/sms';
import { alertsAPI, getNetworkStatus } from '../services/api';
import { queueAlert } from '../services/offlineQueue';
import * as Linking from 'expo-linking';
import { profileAPI } from '../services/api';
import logger from '../utils/logger';

/**
 * Global SOS Button Component
 * 
 * Floating action button visible on major screens.
 * Opens modal with three options: CALL 112, CALL CONTACT, SMS CONTACT
 * 
 * Security note: SMS opens device's SMS composer - user can review before sending.
 */
export function SOSButton() {
  const theme = useTheme();
  const navigation = useNavigation();
  const { user } = useAuth();
  const [modalVisible, setModalVisible] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSOSPress = () => {
    setModalVisible(true);
  };

  const handleCall112 = async () => {
    try {
      await Linking.openURL('tel:112');
      setModalVisible(false);
    } catch (error) {
      logger.error('Error calling 112:', error);
    }
  };

  const handleCallContact = async () => {
    try {
      const response = await profileAPI.getContacts();
      const primaryContact = response.contacts.find((c: any) => c.is_primary);
      const phone = primaryContact?.phone || response.contacts[0]?.phone;

      if (phone) {
        await Linking.openURL(`tel:${phone}`);
      }
      setModalVisible(false);
    } catch (error) {
      logger.error('Error calling contact:', error);
    }
  };

  const handleSMSContact = async () => {
    setIsProcessing(true);
    try {
      // Get current location
      const location = await getCurrentLocation();
      if (!location) {
        logger.error('Could not get location for SOS');
        setIsProcessing(false);
        setModalVisible(false);
        return;
      }

      // Build SOS message
      const message = await buildSOSMessage(
        location.latitude,
        location.longitude,
        user?.default_sos_message
      );

      // Get primary contact
      const response = await profileAPI.getContacts();
      const primaryContact = response.contacts.find((c: any) => c.is_primary);
      const phone = primaryContact?.phone || response.contacts[0]?.phone;

      // Open SMS composer
      await openSMSComposer({
        message,
        phoneNumber: phone || undefined,
      });

      // Queue alert for store-and-forward
      await queueAlert({
        type: 'SOS',
        payload: {
          lat: location.latitude,
          lng: location.longitude,
          message,
          timestamp: new Date().toISOString(),
        },
        delivery_method: 'sms',
      });

      // Try to send via API if online
      if (getNetworkStatus()) {
        try {
          await alertsAPI.log({
            type: 'SOS',
            payload: {
              lat: location.latitude,
              lng: location.longitude,
              message,
              timestamp: new Date().toISOString(),
            },
            delivery_method: 'sms',
          });
        } catch (error) {
          logger.debug('API call failed, alert is queued for retry');
        }
      }

      setModalVisible(false);
    } catch (error) {
      logger.error('Error sending SOS via SMS:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <FAB
        icon="alert"
        style={[styles.fab, { backgroundColor: theme.colors.error }]}
        onPress={handleSOSPress}
        label="SOS"
        color="#fff"
      />

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.error }]}>EMERGENCY SOS</Text>
            <Text style={[styles.modalSubtitle, { color: theme.colors.onSurface }]}>
              Choose an action:
            </Text>

            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.colors.error }]}
              onPress={handleCall112}
            >
              <Icon name="phone" size={24} color="#fff" style={styles.buttonIcon} />
              <Text style={styles.buttonText}>CALL 112</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleCallContact}
            >
              <Icon name="phone-in-talk" size={24} color="#fff" style={styles.buttonIcon} />
              <Text style={styles.buttonText}>CALL CONTACT</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.colors.secondary }]}
              onPress={handleSMSContact}
              disabled={isProcessing}
            >
              <Icon name="message-text" size={24} color="#fff" style={styles.buttonIcon} />
              <Text style={styles.buttonText}>
                {isProcessing ? 'SENDING...' : 'SMS CONTACT'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setModalVisible(false)}
            >
              <Text style={[styles.cancelText, { color: theme.colors.onSurface }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: 80,
    right: 20,
    borderRadius: 28,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 400,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 16,
    marginBottom: 24,
    textAlign: 'center',
  },
  modalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    width: '100%',
    marginBottom: 12,
  },
  buttonIcon: {
    marginRight: 12,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelButton: {
    marginTop: 12,
    padding: 12,
  },
  cancelText: {
    fontSize: 14,
  },
});

