import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Card, Text, Button, useTheme, Surface } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { getPendingAlerts } from '../../services/offlineQueue';
import { useEffect, useState } from 'react';
import { getNetworkStatus } from '../../services/api';

export function HomeScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const { user } = useAuth();
  const [pendingAlerts, setPendingAlerts] = useState(0);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    // Check pending alerts
    const checkPending = async () => {
      try {
        const pending = await getPendingAlerts();
        setPendingAlerts(pending.length);
      } catch (error) {
        console.error('Error checking pending alerts:', error);
      }
    };

    checkPending();
    const interval = setInterval(checkPending, 5000); // Check every 5 seconds

    // Check network status
    setIsOnline(getNetworkStatus());

    return () => clearInterval(interval);
  }, []);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Network Status Indicator */}
      <Surface
        style={[
          styles.statusBar,
          { backgroundColor: isOnline ? theme.colors.primaryContainer : theme.colors.errorContainer },
        ]}
      >
        <Icon
          name={isOnline ? 'wifi' : 'wifi-off'}
          size={20}
          color={isOnline ? theme.colors.primary : theme.colors.error}
        />
        <Text
          style={[
            styles.statusText,
            { color: isOnline ? theme.colors.onPrimaryContainer : theme.colors.onErrorContainer },
          ]}
        >
          {isOnline ? 'Online' : 'Offline'}
        </Text>
        {pendingAlerts > 0 && (
          <Text
            style={[
              styles.pendingText,
              { color: theme.colors.error },
            ]}
          >
            {' '}
            • {pendingAlerts} pending alert{pendingAlerts !== 1 ? 's' : ''}
          </Text>
        )}
      </Surface>

      <View style={styles.header}>
        <Text style={[styles.greeting, { color: theme.colors.onSurface }]}>
          Welcome, {user?.name || 'User'}!
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
          Your safety is our priority
        </Text>
      </View>

      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.cardHeader}>
            <Icon name="alert-circle" size={32} color={theme.colors.error} />
            <View style={styles.cardText}>
              <Text style={[styles.cardTitle, { color: theme.colors.onSurface }]}>SOS Button</Text>
              <Text style={[styles.cardDescription, { color: theme.colors.onSurfaceVariant }]}>
                Tap the floating SOS button to send emergency alerts
              </Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.cardHeader}>
            <Icon name="map" size={32} color={theme.colors.primary} />
            <View style={styles.cardText}>
              <Text style={[styles.cardTitle, { color: theme.colors.onSurface }]}>Download Treks</Text>
              <Text style={[styles.cardDescription, { color: theme.colors.onSurfaceVariant }]}>
                Download offline packs for your trekking routes
              </Text>
            </View>
          </View>
              <Button
                mode="contained"
                onPress={() => (navigation as any).navigate('MainTabs', { screen: 'Treks' })}
                style={styles.cardButton}
              >
                View Treks
              </Button>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.cardHeader}>
            <Icon name="map-marker-check" size={32} color={theme.colors.secondary} />
            <View style={styles.cardText}>
              <Text style={[styles.cardTitle, { color: theme.colors.onSurface }]}>Check Location</Text>
              <Text style={[styles.cardDescription, { color: theme.colors.onSurfaceVariant }]}>
                Validate if you're on the correct path
              </Text>
            </View>
          </View>
              <Button
                mode="outlined"
                onPress={() => (navigation as any).navigate('CheckLocation')}
                style={styles.cardButton}
              >
                Check My Location
              </Button>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.cardHeader}>
            <Icon name="cog" size={32} color={theme.colors.onSurfaceVariant} />
            <View style={styles.cardText}>
              <Text style={[styles.cardTitle, { color: theme.colors.onSurface }]}>Settings</Text>
              <Text style={[styles.cardDescription, { color: theme.colors.onSurfaceVariant }]}>
                Configure battery alerts, offline packs, and preferences
              </Text>
            </View>
          </View>
              <Button
                mode="text"
                onPress={() => (navigation as any).navigate('Settings')}
                style={styles.cardButton}
              >
                Open Settings
              </Button>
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
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  statusText: {
    marginLeft: 8,
    fontWeight: '600',
  },
  pendingText: {
    marginLeft: 8,
    fontWeight: 'bold',
  },
  header: {
    marginBottom: 24,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
  },
  card: {
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  cardText: {
    flex: 1,
    marginLeft: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  cardButton: {
    marginTop: 8,
  },
});

