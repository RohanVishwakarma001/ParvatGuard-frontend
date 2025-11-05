import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import { Text, Card, useTheme, Button } from 'react-native-paper';
import { executeQuery, executeWrite } from '../../config/database';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import * as FileSystem from 'expo-file-system';

export function OfflinePacksScreen() {
  const theme = useTheme();
  const [packs, setPacks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPacks();
  }, []);

  const loadPacks = async () => {
    try {
      const results = await executeQuery<{
        id: string;
        trip_id: string;
        name: string;
        version: string;
        pack_size_bytes: number;
        downloaded_at: number;
      }>('SELECT * FROM offline_packs ORDER BY downloaded_at DESC');
      setPacks(results);
    } catch (error) {
      console.error('Error loading packs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (packId: string, tripId: string) => {
    Alert.alert('Delete Pack', 'Are you sure you want to delete this offline pack?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            // Delete from database
            await executeWrite('DELETE FROM offline_packs WHERE id = ?', [packId]);
            
            // Delete files if they exist
            const packsDir = `${FileSystem.documentDirectory}packs/`;
            const mapImagePath = `${packsDir}${tripId}-map.jpg`;
            const fileInfo = await FileSystem.getInfoAsync(mapImagePath);
            if (fileInfo.exists) {
              await FileSystem.deleteAsync(mapImagePath);
            }
            
            loadPacks();
          } catch (error) {
            console.error('Error deleting pack:', error);
            Alert.alert('Error', 'Failed to delete pack');
          }
        },
      },
    ]);
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString();
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.loadingText, { color: theme.colors.onSurfaceVariant }]}>
          Loading packs...
        </Text>
      </View>
    );
  }

  if (packs.length === 0) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.colors.background }]}>
        <Icon name="package-variant" size={64} color={theme.colors.onSurfaceVariant} />
        <Text style={[styles.emptyText, { color: theme.colors.onSurfaceVariant }]}>
          No offline packs downloaded yet
        </Text>
        <Text style={[styles.emptySubtext, { color: theme.colors.onSurfaceVariant }]}>
          Download packs from the Treks screen
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <FlatList
        data={packs}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.packHeader}>
                <Icon name="package-variant" size={32} color={theme.colors.primary} />
                <View style={styles.packInfo}>
                  <Text style={[styles.packName, { color: theme.colors.onSurface }]}>
                    {item.name}
                  </Text>
                  <Text style={[styles.packVersion, { color: theme.colors.onSurfaceVariant }]}>
                    Version {item.version}
                  </Text>
                  <Text style={[styles.packSize, { color: theme.colors.onSurfaceVariant }]}>
                    {formatSize(item.pack_size_bytes || 0)}
                  </Text>
                  <Text style={[styles.packDate, { color: theme.colors.onSurfaceVariant }]}>
                    Downloaded: {formatDate(item.downloaded_at)}
                  </Text>
                </View>
              </View>
              <Button
                mode="outlined"
                onPress={() => handleDelete(item.id, item.trip_id)}
                textColor={theme.colors.error}
                style={styles.deleteButton}
                icon="delete"
              >
                Delete Pack
              </Button>
            </Card.Content>
          </Card>
        )}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  listContent: {
    padding: 16,
  },
  card: {
    marginBottom: 16,
  },
  packHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  packInfo: {
    flex: 1,
    marginLeft: 16,
  },
  packName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  packVersion: {
    fontSize: 14,
    marginBottom: 4,
  },
  packSize: {
    fontSize: 14,
    marginBottom: 4,
  },
  packDate: {
    fontSize: 12,
  },
  deleteButton: {
    marginTop: 8,
  },
  loadingText: {
    fontSize: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
});

