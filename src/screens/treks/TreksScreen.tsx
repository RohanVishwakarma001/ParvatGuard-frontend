import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { Card, Text, Button, useTheme, ActivityIndicator, FAB } from 'react-native-paper';
import { useQuery } from '@tanstack/react-query';
import { tripsAPI } from '../../services/api';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import MapView, { Marker, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import * as Location from 'expo-location';
import MapSearchHeader from '../../components/MapSearchHeader';

export function TreksScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const mapRef = useRef<MapView | null>(null);
  const [currentRegion, setCurrentRegion] = useState<Region | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [selected, setSelected] = useState<{ lat: number; lng: number; name?: string } | null>(null);
  const [nearbyRadiusKm] = useState<number>(20);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['trips-nearby', currentRegion?.latitude, currentRegion?.longitude, nearbyRadiusKm],
    queryFn: async () => {
      if (!currentRegion) return { trips: [] } as any;
      return tripsAPI.nearby(currentRegion.latitude, currentRegion.longitude, nearbyRadiusKm);
    },
    enabled: !!currentRegion,
  });

  const trips = data?.trips || [];

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const pos = await Location.getCurrentPositionAsync({});
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      setUserLocation({ lat, lng });
      const region: Region = {
        latitude: lat,
        longitude: lng,
        latitudeDelta: 0.2,
        longitudeDelta: 0.2,
      };
      setCurrentRegion(region);
    })();
  }, []);

  const handlePlaceSelected = useCallback((lat: number, lng: number, name?: string) => {
    setSelected({ lat, lng, name });
    const region: Region = {
      latitude: lat,
      longitude: lng,
      latitudeDelta: 0.1,
      longitudeDelta: 0.1,
    };
    setCurrentRegion(region);
    mapRef.current?.animateToRegion(region, 500);
  }, []);

  if (!currentRegion) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.errorText, { color: theme.colors.error }]}>Error loading treks.</Text>
        <Button mode="contained" onPress={() => refetch()} style={styles.retryButton}>Retry</Button>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <MapView
        ref={(r) => (mapRef.current = r)}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={currentRegion}
        onRegionChangeComplete={(region) => setCurrentRegion(region)}
      >
        {userLocation && (
          <Marker coordinate={{ latitude: userLocation.lat, longitude: userLocation.lng }} title="You" />
        )}
        {selected && (
          <Marker coordinate={{ latitude: selected.lat, longitude: selected.lng }} title={selected.name || 'Destination'} />
        )}
        {trips.map((t: any) => (
          <Marker
            key={t.id}
            coordinate={{ latitude: t.start_lat, longitude: t.start_lng }}
            title={t.name}
            description={t.region || ''}
            onCalloutPress={() => (navigation as any).navigate('TrekDetail', { tripId: t.id })}
          />
        ))}
      </MapView>

      <MapSearchHeader onPlaceSelected={handlePlaceSelected} />

      <View style={styles.listPanel}>
        <FlatList
          data={trips}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Card
              style={styles.card}
              onPress={() => (navigation as any).navigate('TrekDetail', { tripId: item.id })}
            >
              <Card.Content>
                <View style={styles.cardHeader}>
                  <Icon name="map" size={24} color={theme.colors.primary} />
                  <View style={styles.cardText}>
                    <Text style={[styles.cardTitle, { color: theme.colors.onSurface }]}>
                      {item.name}
                    </Text>
                    {item.region && (
                      <Text style={[styles.cardSubtitle, { color: theme.colors.onSurfaceVariant }]}>
                        {item.region}
                      </Text>
                    )}
                  </View>
                </View>

                {item.description && (
                  <Text
                    style={[styles.cardDescription, { color: theme.colors.onSurfaceVariant }]}
                    numberOfLines={2}
                  >
                    {item.description}
                  </Text>
                )}

                <View style={styles.cardFooter}>
                  {item.difficulty && (
                    <View style={styles.badge}>
                      <Text style={[styles.badgeText, { color: theme.colors.primary }]}>
                        {item.difficulty.toUpperCase()}
                      </Text>
                    </View>
                  )}
                  {item.estimated_duration_hours && (
                    <Text style={[styles.durationText, { color: theme.colors.onSurfaceVariant }]}>
                      ~{Math.round(item.estimated_duration_hours / 24)} days
                    </Text>
                  )}
                </View>

                <View style={{ flexDirection: 'row' }}>
                  <Button
                    mode="contained"
                    onPress={() => (navigation as any).navigate('TrekDetail', { tripId: item.id })}
                    style={[styles.viewButton, { flex: 1 }]}
                  >
                    View Details
                  </Button>
                  <Button
                    mode="outlined"
                    onPress={() => setSelected({ lat: item.start_lat, lng: item.start_lng, name: item.name })}
                    style={[styles.viewButton, { flex: 1, marginLeft: 8 }]}
                  >
                    Show on Map
                  </Button>
                </View>
              </Card.Content>
            </Card>
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={theme.colors.primary} />
          }
        />
      </View>

      <FAB
        icon="directions"
        style={[styles.fab, { bottom: 96 }]}
        label="Get Directions"
        onPress={() => {
          // Future: open live directions flow
        }}
      />
      <FAB
        icon="download"
        style={[styles.fab, { bottom: 32 }]}
        label="Save Offline Trek"
        onPress={() => {
          // Future: trigger offline download for visible region
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  listPanel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '45%',
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  listContent: {
    padding: 16,
  },
  card: {
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardText: {
    flex: 1,
    marginLeft: 12,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
  },
  cardDescription: {
    fontSize: 14,
    marginBottom: 12,
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  badge: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginRight: 8,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  durationText: {
    fontSize: 14,
  },
  viewButton: {
    marginTop: 8,
  },
  errorText: {
    fontSize: 16,
    marginBottom: 16,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 8,
  },
  fab: {
    position: 'absolute',
    right: 16,
  },
});

