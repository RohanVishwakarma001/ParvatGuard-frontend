import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Image, Alert } from 'react-native';
import { Text, Button, useTheme, ActivityIndicator, Surface } from 'react-native-paper';
import { useQuery } from '@tanstack/react-query';
import { tripsAPI } from '../../services/api';
import { useRoute, useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import * as FileSystem from 'expo-file-system';
import { executeWrite, executeQuery } from '../../config/database';
import logger from '../../utils/logger';

export function TrekDetailScreen() {
  const theme = useTheme();
  const route = useRoute();
  const navigation = useNavigation();
  const tripId = (route.params as any)?.tripId;
  const [downloading, setDownloading] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['trip', tripId],
    queryFn: () => tripsAPI.detail(tripId),
    enabled: !!tripId,
  });

  const trip = data?.trip;

  const handleDownloadPack = async () => {
    if (!trip || !trip.pack) {
      Alert.alert('Error', 'Pack not available for this trek');
      return;
    }

    setDownloading(true);

    try {
      // Create packs directory
      const packsDir = `${FileSystem.documentDirectory}packs/`;
      const dirInfo = await FileSystem.getInfoAsync(packsDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(packsDir, { intermediates: true });
      }

      // Download map image if available
      let mapImagePath = null;
      if (trip.pack.map_image_url) {
        const imageUrl = trip.pack.map_image_url;
        const imageName = `${tripId}-map.jpg`;
        const imagePath = `${packsDir}${imageName}`;
        
        // In production, you'd download from S3/CDN
        // For now, we'll just store the URL
        mapImagePath = imagePath;
        logger.info('Map image would be downloaded to:', imagePath);
      }

      // Store pack metadata in SQLite
      await executeWrite(
        `INSERT OR REPLACE INTO offline_packs 
         (id, trip_id, name, version, map_image_path, start_lat, start_lng, end_lat, end_lng, 
          path_coordinates, tips, pack_size_bytes, downloaded_at, checksum)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          trip.pack.id || tripId,
          tripId,
          trip.name,
          '1.0.0',
          mapImagePath,
          trip.start_lat,
          trip.start_lng,
          trip.end_lat,
          trip.end_lng,
          JSON.stringify(trip.path_coordinates || []),
          JSON.stringify(trip.pack.tips || []),
          trip.pack.pack_size_bytes || 0,
          Date.now(),
          `checksum-${tripId}`,
        ]
      );

      Alert.alert('Success', 'Offline pack downloaded successfully!', [
        { text: 'OK', onPress: () => (navigation as any).navigate('MainTabs', { screen: 'OfflinePacks' }) },
      ]);
    } catch (error: any) {
      logger.error('Error downloading pack:', error);
      Alert.alert('Error', 'Failed to download offline pack: ' + error.message);
    } finally {
      setDownloading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (error || !trip) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.errorText, { color: theme.colors.error }]}>
          Error loading trek details
        </Text>
      </View>
    );
  }

  const packAvailable = !!trip.pack;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.onSurface }]}>{trip.name}</Text>
        {trip.region && (
          <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
            {trip.region}
          </Text>
        )}
      </View>

      {trip.description && (
        <Surface style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>Description</Text>
          <Text style={[styles.sectionText, { color: theme.colors.onSurfaceVariant }]}>
            {trip.description}
          </Text>
        </Surface>
      )}

      <Surface style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>Details</Text>
        <View style={styles.detailRow}>
          <Icon name="flag" size={20} color={theme.colors.primary} />
          <Text style={[styles.detailText, { color: theme.colors.onSurfaceVariant }]}>
            Start: {trip.start_lat.toFixed(6)}, {trip.start_lng.toFixed(6)}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Icon name="flag-checkered" size={20} color={theme.colors.primary} />
          <Text style={[styles.detailText, { color: theme.colors.onSurfaceVariant }]}>
            End: {trip.end_lat.toFixed(6)}, {trip.end_lng.toFixed(6)}
          </Text>
        </View>
        {trip.difficulty && (
          <View style={styles.detailRow}>
            <Icon name="terrain" size={20} color={theme.colors.primary} />
            <Text style={[styles.detailText, { color: theme.colors.onSurfaceVariant }]}>
              Difficulty: {trip.difficulty.toUpperCase()}
            </Text>
          </View>
        )}
        {trip.estimated_duration_hours && (
          <View style={styles.detailRow}>
            <Icon name="clock" size={20} color={theme.colors.primary} />
            <Text style={[styles.detailText, { color: theme.colors.onSurfaceVariant }]}>
              Duration: ~{Math.round(trip.estimated_duration_hours / 24)} days
            </Text>
          </View>
        )}
      </Surface>

      {trip.pack && trip.pack.tips && trip.pack.tips.length > 0 && (
        <Surface style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>Tips</Text>
          {trip.pack.tips.map((tip: any, index: number) => (
            <View key={index} style={styles.tip}>
              <Text style={[styles.tipTitle, { color: theme.colors.primary }]}>
                {tip.title}
              </Text>
              <Text style={[styles.tipContent, { color: theme.colors.onSurfaceVariant }]}>
                {tip.content}
              </Text>
            </View>
          ))}
        </Surface>
      )}

      {packAvailable ? (
        <Button
          mode="contained"
          onPress={handleDownloadPack}
          loading={downloading}
          disabled={downloading}
          style={styles.downloadButton}
          icon="download"
        >
          Download Offline Pack
        </Button>
      ) : (
        <Surface style={styles.noPackSection}>
          <Text style={[styles.noPackText, { color: theme.colors.onSurfaceVariant }]}>
            Offline pack not available for this trek
          </Text>
        </Surface>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: 16,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
  },
  section: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  sectionText: {
    fontSize: 14,
    lineHeight: 22,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailText: {
    fontSize: 14,
    marginLeft: 12,
  },
  tip: {
    marginBottom: 16,
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  tipContent: {
    fontSize: 14,
    lineHeight: 20,
  },
  downloadButton: {
    marginTop: 8,
    paddingVertical: 4,
  },
  noPackSection: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  noPackText: {
    fontSize: 14,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
  },
});

