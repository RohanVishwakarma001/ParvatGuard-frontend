import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { Text, Card, Button, useTheme, Surface } from 'react-native-paper';
import { getCurrentLocation } from '../../services/location';
import { executeQuery } from '../../config/database';
import { isOnPath } from '../../services/pathValidation';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

export function CheckLocationScreen() {
  const theme = useTheme();
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [packs, setPacks] = useState<any[]>([]);
  const [selectedPack, setSelectedPack] = useState<any>(null);
  const [onPath, setOnPath] = useState<boolean | null>(null);

  useEffect(() => {
    loadPacks();
  }, []);

  const loadPacks = async () => {
    try {
      const results = await executeQuery<{
        id: string;
        trip_id: string;
        name: string;
        start_lat: number;
        start_lng: number;
        end_lat: number;
        end_lng: number;
        path_coordinates: string;
      }>('SELECT * FROM offline_packs');
      setPacks(results.map((pack) => ({
        ...pack,
        path_coordinates: pack.path_coordinates ? JSON.parse(pack.path_coordinates) : null,
      })));
    } catch (error) {
      console.error('Error loading packs:', error);
    }
  };

  const handleCheckLocation = async () => {
    setLoading(true);
    try {
      const currentLocation = await getCurrentLocation();
      if (!currentLocation) {
        alert('Could not get current location. Please enable location services.');
        setLoading(false);
        return;
      }

      setLocation({
        lat: currentLocation.latitude,
        lng: currentLocation.longitude,
      });

      if (selectedPack) {
        const result = isOnPath(
          { lat: currentLocation.latitude, lng: currentLocation.longitude },
          { lat: selectedPack.start_lat, lng: selectedPack.start_lng },
          { lat: selectedPack.end_lat, lng: selectedPack.end_lng },
          selectedPack.path_coordinates,
          100 // 100 meter threshold
        );
        setOnPath(result);
      }
    } catch (error) {
      console.error('Error checking location:', error);
      alert('Error checking location');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Card style={styles.card}>
        <Card.Content>
          <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Select Trek Pack
          </Text>
          {packs.length === 0 ? (
            <Text style={[styles.noPacksText, { color: theme.colors.onSurfaceVariant }]}>
              No offline packs available. Download a pack from the Treks screen first.
            </Text>
          ) : (
            packs.map((pack) => (
              <Surface
                key={pack.id}
                style={[
                  styles.packOption,
                  selectedPack?.id === pack.id && { backgroundColor: theme.colors.primaryContainer },
                ]}
                onTouchEnd={() => setSelectedPack(pack)}
              >
                <Icon name="map" size={20} color={theme.colors.primary} />
                <Text style={[styles.packName, { color: theme.colors.onSurface }]}>
                  {pack.name}
                </Text>
              </Surface>
            ))
          )}
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Current Location
          </Text>
          <Button
            mode="contained"
            onPress={handleCheckLocation}
            loading={loading}
            disabled={loading || !selectedPack}
            style={styles.checkButton}
            icon="map-marker-check"
          >
            Check My Location
          </Button>

          {location && (
            <View style={styles.locationInfo}>
              <Text style={[styles.locationLabel, { color: theme.colors.onSurfaceVariant }]}>
                Latitude:
              </Text>
              <Text style={[styles.locationValue, { color: theme.colors.onSurface }]}>
                {location.lat.toFixed(6)}
              </Text>
              <Text style={[styles.locationLabel, { color: theme.colors.onSurfaceVariant }]}>
                Longitude:
              </Text>
              <Text style={[styles.locationValue, { color: theme.colors.onSurface }]}>
                {location.lng.toFixed(6)}
              </Text>
            </View>
          )}

          {onPath !== null && (
            <Surface
              style={[
                styles.resultContainer,
                {
                  backgroundColor: onPath
                    ? theme.colors.primaryContainer
                    : theme.colors.errorContainer,
                },
              ]}
            >
              <Icon
                name={onPath ? 'check-circle' : 'alert-circle'}
                size={32}
                color={onPath ? theme.colors.primary : theme.colors.error}
              />
              <Text
                style={[
                  styles.resultText,
                  {
                    color: onPath ? theme.colors.onPrimaryContainer : theme.colors.onErrorContainer,
                  },
                ]}
              >
                {onPath ? 'You are on the path!' : 'You are off the path'}
              </Text>
              <Text
                style={[
                  styles.resultSubtext,
                  {
                    color: onPath ? theme.colors.onPrimaryContainer : theme.colors.onErrorContainer,
                  },
                ]}
              >
                {onPath
                  ? 'Your location is within 100m of the trek path'
                  : 'Your location is more than 100m away from the trek path'}
              </Text>
            </Surface>
          )}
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  noPacksText: {
    fontSize: 14,
    textAlign: 'center',
    padding: 16,
  },
  packOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    gap: 12,
  },
  packName: {
    fontSize: 16,
    fontWeight: '600',
  },
  checkButton: {
    marginTop: 8,
    marginBottom: 16,
  },
  locationInfo: {
    marginTop: 16,
    padding: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  locationLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  locationValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  resultContainer: {
    marginTop: 16,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  resultText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 12,
    textAlign: 'center',
  },
  resultSubtext: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
});

