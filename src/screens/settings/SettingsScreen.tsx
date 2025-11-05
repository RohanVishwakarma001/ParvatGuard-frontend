import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Switch } from 'react-native';
import { Text, Card, useTheme, Divider, Button } from 'react-native-paper';
import { storageHelpers } from '../../config/storage';
import {
  setLowBatteryThreshold,
  getLowBatteryThreshold,
  startBatteryMonitoring,
  stopBatteryMonitoring,
  isMonitoringBattery,
} from '../../services/battery';
import {
  initializeBackgroundFetch,
  stopBackgroundFetch,
} from '../../services/offlineQueue';
import { requestBackgroundLocationPermission } from '../../services/location';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

export function SettingsScreen() {
  const theme = useTheme();
  const [batteryThreshold, setBatteryThresholdState] = useState(20);
  const [backgroundRetry, setBackgroundRetry] = useState(false);
  const [batteryMonitoring, setBatteryMonitoring] = useState(false);
  const [backgroundLocation, setBackgroundLocation] = useState(false);

  useEffect(() => {
    // Load settings
    const threshold = getLowBatteryThreshold();
    setBatteryThresholdState(threshold);

    const monitoring = isMonitoringBattery();
    setBatteryMonitoring(monitoring);

    // Load from storage if available
    const loadSettings = async () => {
      const settings = await storageHelpers.getUserProfile();
      // You can store settings in MMKV if needed
    };
    loadSettings();
  }, []);

  const handleBatteryThresholdChange = (value: number) => {
    setBatteryThresholdState(value);
    setLowBatteryThreshold(value);
  };

  const handleBatteryMonitoringToggle = async (value: boolean) => {
    setBatteryMonitoring(value);
    if (value) {
      await startBatteryMonitoring();
    } else {
      stopBatteryMonitoring();
    }
  };

  const handleBackgroundRetryToggle = async (value: boolean) => {
    setBackgroundRetry(value);
    if (value) {
      await initializeBackgroundFetch();
    } else {
      await stopBackgroundFetch();
    }
  };

  const handleBackgroundLocationToggle = async (value: boolean) => {
    if (value) {
      const granted = await requestBackgroundLocationPermission();
      if (granted) {
        setBackgroundLocation(true);
      } else {
        // Permission denied - show alert
        alert('Background location permission is required for continuous monitoring. Please enable it in app settings.');
      }
    } else {
      setBackgroundLocation(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.sectionHeader}>
            <Icon name="battery" size={24} color={theme.colors.primary} />
            <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
              Battery Alerts
            </Text>
          </View>
          <Divider style={styles.divider} />

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: theme.colors.onSurface }]}>
                Enable Battery Monitoring
              </Text>
              <Text style={[styles.settingDescription, { color: theme.colors.onSurfaceVariant }]}>
                Automatically send alerts when battery drops below threshold
              </Text>
            </View>
            <Switch
              value={batteryMonitoring}
              onValueChange={handleBatteryMonitoringToggle}
              color={theme.colors.primary}
            />
          </View>

          {batteryMonitoring && (
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingLabel, { color: theme.colors.onSurface }]}>
                  Low Battery Threshold: {batteryThreshold}%
                </Text>
                <Text style={[styles.settingDescription, { color: theme.colors.onSurfaceVariant }]}>
                  Alert will be sent when battery reaches this level
                </Text>
              </View>
              <View style={styles.thresholdControls}>
                <Button
                  mode="outlined"
                  compact
                  onPress={() => handleBatteryThresholdChange(Math.max(5, batteryThreshold - 5))}
                >
                  -
                </Button>
                <Text style={[styles.thresholdValue, { color: theme.colors.onSurface }]}>
                  {batteryThreshold}%
                </Text>
                <Button
                  mode="outlined"
                  compact
                  onPress={() => handleBatteryThresholdChange(Math.min(50, batteryThreshold + 5))}
                >
                  +
                </Button>
              </View>
            </View>
          )}
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.sectionHeader}>
            <Icon name="sync" size={24} color={theme.colors.primary} />
            <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
              Offline Queue
            </Text>
          </View>
          <Divider style={styles.divider} />

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: theme.colors.onSurface }]}>
                Background Retry
              </Text>
              <Text style={[styles.settingDescription, { color: theme.colors.onSurfaceVariant }]}>
                Retry pending alerts in background when network returns
              </Text>
              <Text style={[styles.securityNote, { color: theme.colors.error }]}>
                Note: This requires background app refresh permission
              </Text>
            </View>
            <Switch
              value={backgroundRetry}
              onValueChange={handleBackgroundRetryToggle}
              color={theme.colors.primary}
            />
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.sectionHeader}>
            <Icon name="map-marker-radius" size={24} color={theme.colors.primary} />
            <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
              Location Services
            </Text>
          </View>
          <Divider style={styles.divider} />

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingLabel, { color: theme.colors.onSurface }]}>
                Background Location
              </Text>
              <Text style={[styles.settingDescription, { color: theme.colors.onSurfaceVariant }]}>
                Allow location tracking in background for continuous monitoring
              </Text>
              <Text style={[styles.securityNote, { color: theme.colors.error }]}>
                Security: Location data is only used for SOS and path validation
              </Text>
            </View>
            <Switch
              value={backgroundLocation}
              onValueChange={handleBackgroundLocationToggle}
              color={theme.colors.primary}
            />
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.sectionHeader}>
            <Icon name="information" size={24} color={theme.colors.primary} />
            <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
              About
            </Text>
          </View>
          <Divider style={styles.divider} />
          <Text style={[styles.aboutText, { color: theme.colors.onSurfaceVariant }]}>
            ParvatGuard v1.0.0
          </Text>
          <Text style={[styles.aboutText, { color: theme.colors.onSurfaceVariant }]}>
            Your Personal Safety Companion
          </Text>
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  card: {
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  divider: {
    marginVertical: 12,
  },
  settingRow: {
    marginBottom: 24,
  },
  settingInfo: {
    flex: 1,
    marginBottom: 12,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  securityNote: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 4,
  },
  thresholdControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thresholdValue: {
    fontSize: 16,
    fontWeight: 'bold',
    minWidth: 50,
    textAlign: 'center',
  },
  aboutText: {
    fontSize: 14,
    marginBottom: 8,
  },
});

