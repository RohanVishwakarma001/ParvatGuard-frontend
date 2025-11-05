import React, { useEffect, useRef, useState } from 'react';
import { View, Image, StyleSheet, Dimensions } from 'react-native';
import { Text, Button, useTheme } from 'react-native-paper';
import * as Location from 'expo-location';
import * as FileSystem from 'expo-file-system';

type Props = {
  route: any;
  navigation: any;
};

export default function OfflineNavigationScreen({ route }: Props) {
  const theme = useTheme();
  const { trekId } = route.params || {};
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const watchRef = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      watchRef.current = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, distanceInterval: 10 }, (loc) => {
        setPosition({ lat: loc.coords.latitude, lng: loc.coords.longitude });
      });
    })();
    return () => {
      watchRef.current?.remove();
    };
  }, []);

  // Placeholder: render info; stitching tiles to an image is non-trivial. This screen will be extended.
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text variant="titleMedium" style={styles.header}>Offline Navigation</Text>
      <Text>Pack: {trekId}</Text>
      <Text>Position: {position ? `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}` : 'Locating...'}</Text>
      <View style={styles.mapPlaceholder} />
      <Button mode="contained" style={{ marginTop: 12 }}>End Trek</Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  header: {
    marginBottom: 8,
  },
  mapPlaceholder: {
    backgroundColor: '#e6e6e6',
    borderRadius: 8,
    height: Dimensions.get('window').height * 0.6,
    marginTop: 12,
  },
});


